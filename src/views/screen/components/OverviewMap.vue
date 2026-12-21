<template>
  <div class="overview-map-wrap">
    <div ref="mapEl" class="overview-map" />
    <div class="map-crumbs">
      <span
        v-for="(item, index) in breadcrumbs"
        :key="item"
        :class="['crumb', { on: index === breadcrumbs.length - 1 }]"
        @click="goLevel(index)"
      >{{ item }}</span>
    </div>
    <div class="map-scope">
      <b>{{ mapName }}</b>
      <span>{{ values.length }} 个地区 · 设备 {{ totalDevice }} 台</span>
      <span v-if="selectedCity"> · {{ selectedCity }} {{ selectedCount }} 台</span>
    </div>
  </div>
</template>

<script>
import echarts from 'echarts'
import '@/common/echart'
import { getProvinceByDevice } from '@/api/largeScreen/largeScreen'

/**
 * 平台总览：自绘中国省级设备分布，支持省 -> 市下钻。
 * 数据：getProvinceByDevice() 全国；getProvinceByDevice({provinceName}) 省内城市。
 */
export default {
  name: 'OverviewMap',
  props: {
    theme: { type: String, default: 'dark' }
  },
  data() {
    return {
      chart: null,
      level: 'country',
      mapName: '全国',
      breadcrumbs: ['全国'],
      countryValues: [],
      values: [],
      selectedCity: '',
      selectedCount: 0,
      spotlightTimer: null,
      destroyed: false
    }
  },
  computed: {
    totalDevice() {
      return this.values.reduce((sum, item) => sum + (Number(item.totalDevice) || 0), 0)
    }
  },
  watch: {
    theme() {
      this.render()
    }
  },
  mounted() {
    window.addEventListener('resize', this.resize)
    this.$nextTick(this.init)
  },
  beforeDestroy() {
    this.destroyed = true
    this.stopSpotlight()
    window.removeEventListener('resize', this.resize)
    if (this.chart) {
      this.chart.off('click')
      this.chart.dispose()
      this.chart = null
    }
  },
  methods: {
    async init() {
      const el = this.$refs.mapEl
      if (!el) return
      this.chart = echarts.init(el)
      this.chart.on('click', this.handleClick)
      await this.loadCountry()
      this.render()
    },
    async loadCountry() {
      const data = await this.fetchProvince()
      if (this.destroyed) return
      this.countryValues = data
      this.level = 'country'
      this.mapName = '全国'
      this.breadcrumbs = ['全国']
      this.values = data
      this.selectedCity = ''
      this.selectedCount = 0
    },
    async loadProvince(provinceName) {
      const data = await this.fetchProvince(provinceName)
      if (this.destroyed) return
      this.level = 'province'
      this.mapName = provinceName
      this.breadcrumbs = ['全国', provinceName]
      this.values = data
      this.selectedCity = ''
      this.selectedCount = 0
      this.render()
    },
    fetchProvince(provinceName) {
      const request = provinceName ? { provinceName } : {}
      return getProvinceByDevice(request)
        .then(res => (res && res.code === 200 ? res.data : null))
        .catch(() => null)
        .then(data => (Array.isArray(data) ? data : []))
    },
    handleClick(params) {
      if (!params || !params.name) return
      if (this.level === 'country') {
        const province = this.toProvinceFullName(params.name)
        if (!province || !echarts.getMap(province)) return
        this.stopSpotlight()
        this.loadProvince(province)
        return
      }
      // 省级：点击城市显示该市设备总数
      this.stopSpotlight()
      this.selectedCity = params.name
      this.selectedCount = Number(params.value) || 0
    },
    goLevel(index) {
      if (index !== 0 || this.level === 'country') return
      this.level = 'country'
      this.mapName = '全国'
      this.breadcrumbs = ['全国']
      this.values = this.countryValues
      this.selectedCity = ''
      this.selectedCount = 0
      this.render()
    },
    toProvinceFullName(name) {
      const value = String(name || '').trim()
      if (!value) return ''
      if (/(省|市|自治区|特别行政区)$/.test(value)) return value
      const special = {
        北京: '北京市', 天津: '天津市', 上海: '上海市', 重庆: '重庆市',
        内蒙古: '内蒙古自治区', 广西: '广西壮族自治区', 西藏: '西藏自治区',
        宁夏: '宁夏回族自治区', 新疆: '新疆维吾尔自治区',
        香港: '香港特别行政区', 澳门: '澳门特别行政区', 台湾: '台湾省'
      }
      return special[value] || `${value}省`
    },
    render() {
      if (!this.chart) return
      const dark = this.theme === 'dark'
      const provinceLevel = this.level === 'province'
      const max = Math.max(1, ...this.values.map(item => Number(item.totalDevice) || 0))
      const valueMap = {}
      this.values.forEach(item => {
        if (!item) return
        const name = provinceLevel ? item.networkCity : item.networkProvince
        if (name) valueMap[name] = Number(item.totalDevice) || 0
      })
      const map = echarts.getMap(this.mapName)
      const geoJson = map && (map.geoJson || map.geoJSON)
      const regionNames = (geoJson && geoJson.features || [])
        .map(feature => feature && feature.properties && feature.properties.name)
        .filter(Boolean)
      // 包含所有行政区域，轮播到没有设备的区域时 tooltip 也能显示 0 台
      const seriesData = regionNames.length
        ? regionNames.map(name => ({ name, value: valueMap[name] || 0 }))
        : Object.keys(valueMap).map(name => ({ name, value: valueMap[name] }))
      this.chart.setOption({
        animationDuration: 300,
        tooltip: {
          trigger: 'item',
          borderWidth: 1,
          borderColor: dark ? '#2c3540' : '#c8d4e1',
          backgroundColor: dark ? '#11151a' : '#ffffff',
          padding: [7, 10],
          textStyle: { color: dark ? '#e6ecf2' : '#1b2a3a', fontSize: 12 },
          formatter: params => `${params.name}<br/>设备 ${Number(params.value) || 0} 台`
        },
        visualMap: {
          show: false,
          min: 0,
          max,
          inRange: {
            color: dark
              ? ['#12251c', '#1c7a4a', '#2fcb77']
              : ['#e4f6ec', '#66c997', '#14965a']
          }
        },
        series: [{
          name: '设备数',
          type: 'map',
          map: this.mapName,
          roam: false,
          zoom: provinceLevel ? 1.02 : 1.12,
          layoutCenter: ['50%', '53%'],
          layoutSize: provinceLevel ? '100%' : '100%',
          label: { show: false },
          itemStyle: {
            areaColor: dark ? '#111a16' : '#f1f7f4',
            borderColor: dark ? '#2b4a3b' : '#c8d8d0',
            borderWidth: 0.8
          },
          emphasis: {
            label: {
              show: true,
              color: dark ? '#ffffff' : '#10251a',
              fontSize: 10,
              fontWeight: 500
            },
            itemStyle: {
              areaColor: dark ? '#2fcb77' : '#7bd7a8',
              borderColor: dark ? '#5be39b' : '#14965a',
              borderWidth: 1
            }
          },
          data: seriesData
        }]
      }, true)
      this.startSpotlight()
    },
    startSpotlight() {
      this.stopSpotlight()
      if (!this.chart) return
      const map = echarts.getMap(this.mapName)
      const geoJson = map && (map.geoJson || map.geoJSON)
      const features = geoJson && geoJson.features
      const names = (features || [])
        .map(feature => feature && feature.properties && feature.properties.name)
        .filter(Boolean)
      const valuedNames = this.values
        .map(item => item && (this.level === 'province' ? item.networkCity : item.networkProvince))
        .filter(Boolean)
      const pool = valuedNames.length ? valuedNames : names
      if (!pool.length) return
      this.spotlightTimer = setInterval(() => {
        if (document.hidden) return
        const name = pool[Math.floor(Math.random() * pool.length)]
        const series = this.chart.getOption().series || []
        const data = (series[0] && series[0].data) || []
        const dataIndex = data.findIndex(item => item && item.name === name)
        this.chart.dispatchAction({ type: 'downplay', seriesIndex: 0 })
        this.chart.dispatchAction({ type: 'highlight', seriesIndex: 0, name })
        if (dataIndex >= 0) {
          this.chart.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex })
        }
      }, 5000)
    },
    stopSpotlight() {
      if (this.spotlightTimer) clearInterval(this.spotlightTimer)
      this.spotlightTimer = null
    },
    resize() {
      if (this.chart) this.chart.resize()
    }
  }
}
</script>

<style lang="scss" scoped>
.overview-map-wrap {
  position: absolute;
  inset: 0;
}
.overview-map {
  position: absolute;
  inset: 0;
}
.map-crumbs {
  position: absolute;
  left: 14px;
  top: 10px;
  z-index: 2;
  display: flex;
  gap: 6px;
  font-size: 11px;
  color: var(--sc-text-mute);

  .crumb {
    cursor: pointer;

    &:not(:last-child)::after {
      content: ' / ';
      color: var(--sc-text-mute);
    }
    &.on {
      color: var(--sc-accent);
      cursor: default;
    }
  }
}
.map-scope {
  position: absolute;
  left: 14px;
  bottom: 10px;
  z-index: 2;
  display: flex;
  gap: 8px;
  align-items: baseline;
  font-size: 10px;
  color: var(--sc-text-dim);
  font-family: var(--sc-mono);

  b {
    color: var(--sc-text);
    font-weight: 500;
  }
}
</style>
