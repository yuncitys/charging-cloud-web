<template>
  <div class="map-wrap">
    <!-- 只给瓦片层加反色滤镜，站点标记走上面的 DOM 覆盖层，不会被一起反色 -->
    <div ref="tileEl" class="map-tiles" />
    <div class="map-overlay">
      <div
        v-for="p in projected"
        :key="p.id"
        :class="['site', p.level, { active: String(p.id) === String(selectedId) }]"
        :style="{ left: p.x + 'px', top: p.y + 'px', width: p.size + 'px', height: p.size + 'px' }"
        :title="p.name"
        @click="$emit('select', p.id)"
      />
      <div v-if="showCard && selected && cardPos" class="map-card" :style="{ left: cardPos.x + 'px', top: cardPos.y + 'px' }">
        <div class="t">{{ selected.name }}</div>
        <div v-for="row in cardRows" :key="row.label" class="r">
          <span>{{ row.label }}</span>
          <b :style="row.tone ? { color: `var(--sc-${row.tone})` } : null">{{ row.value }}</b>
        </div>
      </div>
    </div>

    <div v-if="error" class="map-fallback">
      <span>地图加载失败</span>
      <small>{{ error }}</small>
    </div>

    <div v-if="showStats && stats && stats.length" class="map-stats">
      <div v-for="s in stats" :key="s.label">
        <span>{{ s.label }}</span>
        <b :style="s.tone ? { color: `var(--sc-${s.tone})` } : null">{{ s.value }}</b>
      </div>
    </div>

    <div v-if="showLegend" class="map-legend">
      <span><i class="ok" />正常</span>
      <span><i class="warn" />预警 · 零收入/掉量</span>
      <span><i class="fault" />故障</span>
    </div>
  </div>
</template>

<script>
import loadMap from '@/utils/loadMap'

const MAP_VERSION = '1.4.14'
const FALLBACK_KEY = '87331a23c6a4e734969f8621bc166eff'

export default {
  name: 'ScreenMap',
  props: {
    /**
     * { id, name, lng, lat, level: 'ok'|'warn'|'fault', guns,
     *   card: [{ label, value, tone }] }
     */
    points: { type: Array, default: () => [] },
    selectedId: { type: [String, Number], default: '' },
    /** 右上角统计 [{ label, value, tone }] */
    stats: { type: Array, default: () => [] },
    /** 点选站点时是否在标记旁显示小卡片（大屏改用弹窗时关掉，避免两份信息重叠） */
    showCard: { type: Boolean, default: true },
    /** 统计/图例是否由组件自己画（大屏要把它们挪到悬浮卡片之外时关掉，交给页面渲染） */
    showStats: { type: Boolean, default: true },
    showLegend: { type: Boolean, default: true },
    zoom: { type: Number, default: 11 },
    center: { type: Array, default: () => [113.95, 22.62] }
  },
  data() {
    return {
      map: null,
      AMap: null,
      projected: [],
      cardPos: null,
      error: '',
      fitted: false,
      destroyed: false,
      framePending: false
    }
  },
  computed: {
    selected() {
      return this.points.find(p => String(p.id) === String(this.selectedId)) || null
    },
    cardRows() {
      if (!this.selected) return []
      if (this.selected.card && this.selected.card.length) return this.selected.card
      const levelText = { ok: '正常', warn: '预警', fault: '故障' }
      const levelTone = { ok: 'accent', warn: 'warn', fault: 'danger' }
      return [
        { label: '枪数', value: String(this.selected.guns || 0) },
        { label: '状态', value: levelText[this.selected.level] || '正常', tone: levelTone[this.selected.level] || 'accent' }
      ]
    }
  },
  watch: {
    points() {
      this.project()
      this.fitOnce()
    },
    selectedId() {
      this.project()
    }
  },
  mounted() {
    this.init()
  },
  beforeDestroy() {
    // init() 是异步的：销毁标记用于 await 之后判断，避免在地图实例建在已卸载节点上
    this.destroyed = true
    if (this.map && this.map.destroy) this.map.destroy()
    this.map = null
  },
  methods: {
    async init() {
      const el = this.$refs.tileEl
      if (!el) return
      const key = (window.BaseConfig && window.BaseConfig.VUE_MAP_KEY) || FALLBACK_KEY
      try {
        // eslint-disable-next-line no-undef
        const AMap = await loadMap(key, 'AMap.Scale', MAP_VERSION)
        // 组件在等脚本期间被切走：不要再建实例（建了也没人能 destroy）
        if (this.destroyed) return
        this.AMap = AMap
        this.map = new AMap.Map(el, {
          zoom: this.zoom,
          zoomEnable: true,
          resizeEnable: true,
          dragEnable: true,
          center: this.center,
          features: ['bg', 'road', 'point'],
          showLabel: true
        })
        // 首屏 project() 可能在瓦片/投影就绪前跑，拿不到容器坐标（标记会全部缺失或飞到极远位置）；
        // complete 是地图首帧完成的信号，这里再定位 + 适配一次视图
        this.map.on('complete', this.onMapReady)
        // 拖拽/缩放过程中也要跟着重新投影，否则 DOM 覆盖层的站点标记会停在原地
        this.map.on('mapmove', this.onMapMove)
        this.map.on('zoomchange', this.onMapMove)
        this.map.on('moveend', this.project)
        this.map.on('zoomend', this.project)
        this.map.on('resize', this.project)
        if (this.destroyed) {
          this.map.destroy()
          this.map = null
          return
        }
        this.project()
        this.fitOnce()
        // 面板在路由切换后才拿到真实尺寸，容器初始为 0 会导致瓦片不绘制
        this.$nextTick(() => {
          if (this.map && this.map.resize) this.map.resize()
          this.project()
        })
      } catch (e) {
        this.error = (e && e.message) || '网络异常'
      }
    },
    onMapReady() {
      if (this.destroyed) return
      this.project()
      this.fitOnce()
      // fitView 之后地图还会再动一帧，补一次定位，保证标记落在站点上
      this.$nextTick(() => {
        if (!this.destroyed) this.project()
      })
    },
    /** 拖拽/连续缩放时按帧节流，避免每个事件都触发一次全量投影 */
    onMapMove() {
      if (this.destroyed || this.framePending) return
      this.framePending = true
      const raf = window.requestAnimationFrame
        ? window.requestAnimationFrame.bind(window)
        : cb => setTimeout(cb, 16)
      raf(() => {
        this.framePending = false
        if (!this.destroyed && this.map) {
          this.project()
        }
      })
    },
    fitOnce() {
      if (!this.map || this.fitted || !this.points.length) return
      this.fitted = true
      this.map.setFitView(null, false, [46, 46, 46, 46], this.zoom + 1)
    },
    project() {
      if (!this.map || !this.AMap) return
      const list = []
      this.points.forEach(p => {
        const lng = Number(p.lng)
        const lat = Number(p.lat)
        // 脏数据（经纬度缺失/0）会算出极端像素值，把标记甩到屏幕外
        if (!isFinite(lng) || !isFinite(lat) || (lng === 0 && lat === 0)) return
        const px = this.map.lngLatToContainer(new this.AMap.LngLat(lng, lat))
        if (!px || !isFinite(px.x) || !isFinite(px.y)) return
        list.push({
          ...p,
          x: px.x,
          y: px.y,
          size: 8 + Math.min(Number(p.weight != null ? p.weight : p.guns || 0), 24) / 3
        })
      })
      this.projected = list
      this.updateCardPos()
    },
    updateCardPos() {
      const hit = this.projected.find(p => String(p.id) === String(this.selectedId))
      const el = this.$refs.tileEl
      if (!hit || !el) {
        this.cardPos = null
        return
      }
      const w = el.clientWidth
      const h = el.clientHeight
      const cardW = 214
      const cardH = 34 + this.cardRows.length * 20
      let x = hit.x + 18
      let y = hit.y + 10
      if (x + cardW > w - 8) x = Math.max(8, hit.x - cardW - 18)
      if (y + cardH > h - 8) y = Math.max(8, hit.y - cardH - 10)
      this.cardPos = { x, y }
    }
  }
}
</script>

<style lang="scss" scoped>
.map-wrap {
  position: absolute;
  inset: 0;
  background: var(--sc-map-bg);
  overflow: hidden;
}
.map-tiles {
  position: absolute;
  inset: 0;
  /* 默认底图 → 深色：反色 + 色相旋转把蓝色水域转回蓝色 */
  filter: var(--sc-map-filter);
}
.map-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.site {
  position: absolute;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  pointer-events: auto;
  cursor: pointer;
  transition: box-shadow 0.15s;

  &.ok {
    background: var(--sc-accent);
    box-shadow: 0 0 0 6px rgba(47, 203, 119, 0.1);
  }
  &.warn {
    background: var(--sc-warn-map);
    box-shadow: 0 0 0 7px rgba(255, 159, 28, 0.18);
  }
  &.fault {
    background: var(--sc-danger);
    box-shadow: 0 0 0 8px rgba(255, 92, 61, 0.14);
  }
  &.active {
    outline: 1px solid rgba(47, 203, 119, 0.65);
    outline-offset: 5px;
  }
  &:hover {
    transform: translate(-50%, -50%) scale(1.25);
  }
}
.map-fallback {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  background: var(--sc-map-bg);
  color: var(--sc-text-dim);
  font-size: 12px;

  small {
    color: var(--sc-text-mute);
    font-family: var(--sc-mono);
    font-size: 10px;
  }
}
.map-card {
  position: absolute;
  width: 214px;
  background: var(--sc-panel);
  border: 1px solid var(--sc-accent-line);
  border-radius: 3px;
  padding: 10px 12px;
  pointer-events: none;

  .t {
    font-size: 12px;
    margin-bottom: 6px;
  }
  .r {
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    color: var(--sc-text-dim);
    margin-top: 4px;

    b {
      font-family: var(--sc-mono);
      color: var(--sc-text);
      font-weight: 500;
    }
  }
}
.map-stats {
  position: absolute;
  right: 12px;
  top: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 9px 11px;
  background: var(--sc-map-overlay);
  border: 1px solid var(--sc-hair);
  border-radius: 3px;

  div {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    font-size: 11px;
    color: var(--sc-text-dim);
  }
  b {
    font-family: var(--sc-mono);
    font-weight: 500;
    color: var(--sc-text);
  }
}
.map-legend {
  position: absolute;
  pointer-events: none;
  /* 左下角是高德 logo/版权文字，图例放右下角避免重叠；图例不拦截地图拖拽 */
  right: 14px;
  bottom: 12px;
  left: auto;
  display: flex;
  gap: 14px;
  font-size: 10px;
  color: var(--sc-text-dim);

  i {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    margin-right: 6px;
    vertical-align: 0;

    &.ok {
      background: var(--sc-accent);
      box-shadow: 0 0 0 2px rgba(47, 203, 119, 0.25);
    }
    /* 零收入/掉量：用高饱和橙 + 光晕，深色地图上比原来的小黄点更容易辨认 */
    &.warn {
      background: var(--sc-warn-map);
      box-shadow: 0 0 0 2px rgba(255, 159, 28, 0.28);
    }
    &.fault {
      background: var(--sc-danger);
      box-shadow: 0 0 0 2px rgba(255, 92, 61, 0.28);
    }
  }
}
</style>
