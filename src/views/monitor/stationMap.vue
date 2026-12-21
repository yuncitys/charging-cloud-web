<template>
  <div class="app-container station-map-page">
    <div id="station-map" class="station-map-canvas" />

    <div class="station-map-filter">
      <el-select
        v-model="query.city"
        class="station-map-filter__item"
        clearable
        filterable
        placeholder="请选择城市"
        :loading="cityLoading"
        @change="loadPoints"
        @clear="loadPoints"
      >
        <el-option
          v-for="city in cityOptions"
          :key="city.code"
          :label="city.name"
          :value="city.code"
        />
      </el-select>
      <el-input
        v-model="query.networkName"
        class="station-map-filter__item"
        clearable
        placeholder="请输入站点名称"
        @keyup.enter.native="loadPoints"
        @clear="loadPoints"
      />
      <el-button type="primary" size="mini" icon="el-icon-search" :loading="pointLoading" @click="loadPoints">查询</el-button>
      <el-button size="mini" icon="el-icon-refresh" :loading="pointLoading" @click="refresh">刷新</el-button>
    </div>
  </div>
</template>

<script>
import loadMap from '@/utils/loadMap'
import { getStationMapCities, getStationMapPoints } from '@/api/monitor/stationMap'

const MAP_VERSION = '1.4.4'
const MAP_PLUGINS = ['AMap.Geolocation']
const MARKER_ICON = 'https://webapi.amap.com/theme/v1.3/markers/n/mark_b.png'
const FALLBACK_MAP_KEY = '87331a23c6a4e734969f8621bc166eff'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'stationMap',
  data() {
    return {
      query: {
        city: '',
        networkName: ''
      },
      cityOptions: [],
      cityLoading: false,
      pointLoading: false,
      AMap: null,
      map: null,
      infoWindow: null,
      markers: [],
      markerPoints: [],
      hasAutoLocated: false
    }
  },
  mounted() {
    document.addEventListener('click', this.onInfoWindowClick)
    const mapKey = (window.BaseConfig && window.BaseConfig.VUE_MAP_KEY) || FALLBACK_MAP_KEY
    if (!mapKey) {
      this.$message.error('未配置地图 Key（BaseConfig.VUE_MAP_KEY）')
      return
    }
    Promise.all([
      this.loadCities(),
      loadMap(mapKey, MAP_PLUGINS, MAP_VERSION)
    ]).then(([, AMap]) => {
      this.AMap = AMap
      this.$nextTick(() => {
        this.initMap()
        this.bootstrapByLocation()
      })
    }).catch(() => {
      this.$message.error('地图加载失败，请稍后重试')
    })
  },
  beforeDestroy() {
    document.removeEventListener('click', this.onInfoWindowClick)
    this.clearMarkers()
    if (this.infoWindow) {
      this.infoWindow.close()
    }
    if (this.map && this.map.destroy) {
      this.map.destroy()
    }
    this.map = null
  },
  methods: {
    initMap() {
      const container = document.getElementById('station-map')
      if (!container || !this.AMap) return
      this.map = new this.AMap.Map(container, {
        zoom: 11,
        resizeEnable: true
      })
      this.infoWindow = new this.AMap.InfoWindow({
        offset: new this.AMap.Pixel(0, -35)
      })
      // 布局完成后强制重算尺寸，避免容器初始为 0 导致白屏
      this.$nextTick(() => {
        if (this.map && typeof this.map.resize === 'function') {
          this.map.resize()
        }
      })
    },
    bootstrapByLocation() {
      if (this.hasAutoLocated) {
        return this.loadPoints()
      }
      this.hasAutoLocated = true
      return this.resolveCurrentLocation().then(location => {
        if (location && location.city) {
          const matchedCity = this.matchCityOption(location.city)
          if (matchedCity) {
            this.query.city = matchedCity
          }
        }
        return this.loadPoints().then(() => {
          if (location && location.position) {
            this.focusNearestStation(location.position)
          }
        })
      }).catch(() => this.loadPoints())
    },
    resolveCurrentLocation() {
      return this.ensureGeolocationPlugin().then(() => new Promise(resolve => {
        if (!this.AMap || typeof this.AMap.Geolocation !== 'function') {
          resolve(null)
          return
        }
        const geolocation = new this.AMap.Geolocation({
          enableHighAccuracy: true,
          timeout: 8000,
          maximumAge: 0,
          convert: true,
          showButton: false,
          showMarker: false,
          showCircle: false,
          panToLocation: false,
          zoomToAccuracy: false
        })
        geolocation.getCurrentPosition((status, result) => {
          if (status !== 'complete' || !result) {
            resolve(null)
            return
          }
          const address = result.addressComponent || {}
          const city = address.city || address.province || ''
          const position = result.position
            ? [result.position.getLng(), result.position.getLat()]
            : null
          resolve({
            city: String(city || '').trim(),
            position
          })
        })
      }))
    },
    ensureGeolocationPlugin() {
      return new Promise(resolve => {
        if (!this.AMap) {
          resolve()
          return
        }
        if (typeof this.AMap.Geolocation === 'function') {
          resolve()
          return
        }
        if (typeof this.AMap.plugin !== 'function') {
          resolve()
          return
        }
        this.AMap.plugin('AMap.Geolocation', () => resolve())
      })
    },
    matchCityOption(locatedCity) {
      const city = String(locatedCity || '').trim()
      if (!city || !this.cityOptions.length) return ''
      // cityOptions 为 { code, name }：定位得到的是城市名称，需匹配回库里的编码
      const exact = this.cityOptions.find(option => option.name === city || option.code === city)
      if (exact) return exact.code
      const normalize = value => String(value || '').replace(/(特别行政区|自治州|地区|盟|市)$/g, '')
      const locatedKey = normalize(city)
      const matched = this.cityOptions.find(option => {
        const optionKey = normalize(option.name)
        return optionKey === locatedKey || option.name.indexOf(locatedKey) >= 0 || city.indexOf(optionKey) >= 0
      })
      return matched ? matched.code : ''
    },
    focusNearestStation(userPosition) {
      if (!userPosition || !this.markerPoints.length || !this.markers.length) return
      let nearestIndex = -1
      let nearestDistance = Infinity
      this.markerPoints.forEach((point, index) => {
        const position = this.getPosition(point)
        if (!position) return
        const distance = this.distanceMeters(userPosition, position)
        if (distance < nearestDistance) {
          nearestDistance = distance
          nearestIndex = index
        }
      })
      if (nearestIndex < 0) return
      const point = this.markerPoints[nearestIndex]
      const marker = this.markers[nearestIndex]
      if (!point || !marker) return
      this.map.setZoomAndCenter(14, marker.getPosition())
      this.openInfoWindow(point, marker)
    },
    distanceMeters(from, to) {
      const toRad = deg => deg * Math.PI / 180
      const lng1 = from[0]
      const lat1 = from[1]
      const lng2 = to[0]
      const lat2 = to[1]
      const earthRadius = 6371000
      const dLat = toRad(lat2 - lat1)
      const dLng = toRad(lng2 - lng1)
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2)
      return 2 * earthRadius * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    },
    loadCities() {
      this.cityLoading = true
      return getStationMapCities(this.buildParams()).then(res => {
        this.cityOptions = this.normalizeList(res).map(item => this.normalizeCityOption(item)).filter(item => item.code)
      }).catch(() => {
        this.$message.error('城市列表加载失败')
      }).finally(() => {
        this.cityLoading = false
      })
    },
    // 后端返回 { code, name }：code 是库里存的城市编码，name 是展示名称
    normalizeCityOption(item) {
      if (item === null || item === undefined) return { code: '', name: '' }
      if (typeof item === 'string') {
        const code = item.trim()
        return { code, name: code }
      }
      const code = String(item.code != null ? item.code : '').trim()
      const name = String(item.name != null ? item.name : '').trim() || code
      return { code, name }
    },
    loadPoints() {
      if (!this.map || !this.AMap) return Promise.resolve()
      this.pointLoading = true
      return getStationMapPoints(this.buildParams()).then(res => {
        const points = this.normalizeList(res)
        this.renderMarkers(points)
      }).catch(() => {
        this.$message.error('站点地图加载失败')
      }).finally(() => {
        this.pointLoading = false
      })
    },
    refresh() {
      this.loadCities()
      this.loadPoints()
    },
    buildParams() {
      const params = {}
      if (this.query.city) {
        params.city = this.query.city
      }
      const name = (this.query.networkName || '').trim()
      if (name) {
        params.networkName = name
      }
      return params
    },
    normalizeList(res) {
      if (Array.isArray(res)) return res
      if (res && Array.isArray(res.data)) return res.data
      return []
    },
    renderMarkers(points) {
      this.clearMarkers()
      const validPoints = (points || []).filter(point => this.getPosition(point))
      this.markerPoints = validPoints
      this.markers = validPoints.map(point => {
        const marker = new this.AMap.Marker({
          icon: MARKER_ICON,
          position: this.getPosition(point)
        })
        marker.on('click', () => this.openInfoWindow(point, marker))
        this.map.add(marker)
        return marker
      })
      if (this.markers.length > 0) {
        this.map.setFitView(this.markers)
      }
    },
    clearMarkers() {
      if (this.map && this.markers.length) {
        this.map.remove(this.markers)
      }
      this.markers = []
      this.markerPoints = []
    },
    getPosition(point) {
      if (!point) return null
      const lngRaw = point.longitude
      const latRaw = point.latitude
      if (lngRaw == null || latRaw == null) return null
      const lngStr = String(lngRaw).trim()
      const latStr = String(latRaw).trim()
      if (!lngStr || !latStr) return null
      const lng = Number(lngStr)
      const lat = Number(latStr)
      if (isNaN(lng) || isNaN(lat)) return null
      if (lng < -180 || lng > 180 || lat < -90 || lat > 90) return null
      return [lng, lat]
    },
    openInfoWindow(point, marker) {
      this.infoWindow.setContent(this.buildInfoWindow(point))
      this.infoWindow.open(this.map, marker.getPosition())
    },
    buildInfoWindow(point) {
      const stationId = this.escapeHtml(point.stationId)
      return [
        '<div class="station-map-info">',
        this.buildLabeledRow('电站名称', point.networkName || '-'),
        this.buildLabeledRow('电站地址', point.networkAddress || '-'),
        this.buildCountBlock('直流设备', point.dc),
        this.buildCountBlock('交流设备', point.ac),
        '<div class="station-map-info__footer">',
        '<a href="javascript:;" class="station-map-info__link" data-station-id="' + stationId + '">进入站点监控<span class="station-map-info__link-arrow">›</span></a>',
        '</div>',
        '</div>'
      ].join('')
    },
    buildLabeledRow(label, value) {
      return [
        '<div class="station-map-info__row">',
        '<span class="station-map-info__label">' + this.escapeHtml(label) + '：</span>',
        '<span class="station-map-info__value">' + this.escapeHtml(value) + '</span>',
        '</div>'
      ].join('')
    },
    buildCountBlock(label, counts) {
      const data = counts || {}
      const items = [
        { name: '空闲', value: data.idle },
        { name: '充电', value: data.charging },
        { name: '故障', value: data.fault },
        { name: '离线', value: data.offline },
        { name: '其它', value: data.other }
      ]
      return [
        '<div class="station-map-info__block">',
        '<div class="station-map-info__row">',
        '<span class="station-map-info__label">' + this.escapeHtml(label) + '：</span>',
        '<span class="station-map-info__value">' + this.count(data.total) + '个</span>',
        '</div>',
        '<div class="station-map-info__stats">',
        items.map(item => [
          '<div class="station-map-info__stat">',
          '<div class="station-map-info__stat-num">' + this.count(item.value) + '</div>',
          '<div class="station-map-info__stat-name">' + item.name + '</div>',
          '</div>'
        ].join('')).join(''),
        '</div>',
        '</div>'
      ].join('')
    },
    count(value) {
      const n = Number(value)
      return isNaN(n) ? 0 : n
    },
    escapeHtml(value) {
      return String(value === null || value === undefined ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
    },
    onInfoWindowClick(event) {
      const target = event.target
      const link = target && target.closest ? target.closest('.station-map-info__link') : null
      if (!link) return
      const stationId = link.getAttribute('data-station-id')
      if (!stationId) return
      this.$router.push({
        path: '/device/stationMonitor',
        query: { stationId }
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.station-map-page {
  position: relative;
  height: calc(100vh - 130px);
  min-height: 560px;
  padding: 16px;
  box-sizing: border-box;
  overflow: hidden;
  background: #fff;
}

.station-map-canvas {
  width: 100%;
  height: 100%;
  min-height: 528px;
  overflow: hidden;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  box-shadow:
    inset 0 1px 2px rgba(0, 0, 0, 0.04),
    0 1px 4px rgba(0, 21, 41, 0.06);
  box-sizing: border-box;
}

::v-deep .station-map-canvas .amap-container {
  border-radius: 8px;
}

.station-map-filter {
  position: absolute;
  top: 28px;
  right: 28px;
  z-index: 10;
  display: flex;
  align-items: center;
  padding: 12px;
  background: rgba(255, 255, 255, 0.96);
  border-radius: 4px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.12);

  &__item {
    width: 180px;
    margin-right: 10px;
  }
}

::v-deep .station-map-info {
  min-width: 280px;
  max-width: 360px;
  padding: 2px 4px 4px;
  font-size: 13px;
  line-height: 1.6;
  color: #606266;

  &__row {
    margin-bottom: 6px;
    word-break: break-all;
  }

  &__label {
    font-weight: 700;
    color: #303133;
  }

  &__value {
    font-weight: 400;
    color: #606266;
  }

  &__block {
    margin-top: 10px;
  }

  &__stats {
    display: flex;
    align-items: stretch;
    justify-content: space-between;
    margin-top: 6px;
    padding: 4px 0;
  }

  &__stat {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    min-width: 0;
  }

  &__stat-num {
    font-size: 14px;
    line-height: 1.2;
    font-weight: 500;
    color: #606266;
  }

  &__stat-name {
    margin-top: 4px;
    font-size: 12px;
    line-height: 1.2;
    color: #909399;
  }

  &__footer {
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid #ebeef5;
    text-align: center;
  }

  &__link {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 140px;
    height: 30px;
    padding: 0 14px;
    color: #07b161;
    font-size: 13px;
    font-weight: 500;
    line-height: 30px;
    text-decoration: none;
    border: 1px solid rgba(7, 177, 97, 0.35);
    border-radius: 4px;
    background: rgba(7, 177, 97, 0.06);
    box-sizing: border-box;
    transition: background 0.15s ease, border-color 0.15s ease;

    &:hover {
      background: rgba(7, 177, 97, 0.12);
      border-color: #07b161;
      color: #07b161;
    }
  }

  &__link-arrow {
    margin-left: 4px;
    font-size: 16px;
    line-height: 1;
  }
}

::v-deep .amap-info-close {
  color: #07b161 !important;
  font-weight: 700;
  opacity: 1 !important;
}
</style>
