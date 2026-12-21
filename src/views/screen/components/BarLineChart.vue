<template>
  <div class="blc" :style="{ height: height + 'px' }">
    <div v-if="legend.length" class="blc-legend">
      <span v-for="l in legend" :key="l.label">
        <i :class="l.type" :style="l.color ? { background: l.color } : null" />{{ l.label }}
      </span>
    </div>
    <svg :viewBox="`0 0 ${width} ${height - 18}`" preserveAspectRatio="none">
      <g v-for="t in yTicks" :key="t.v">
        <line :x1="PL" :y1="tickY(t.v)" :x2="width - PR" :y2="tickY(t.v)" stroke="var(--sc-hair-soft)" />
        <text v-if="!hideTicks" :x="PL - 8" :y="tickY(t.v) + 3" text-anchor="end" class="axis">{{ t.label }}</text>
      </g>

      <g v-if="bars.length">
        <rect
          v-for="(b, i) in bars"
          :key="i"
          :x="barX(i) - barWidth / 2"
          :y="y(Math.max(0, b.value))"
          :width="barWidth"
          :height="Math.max(0, chartBottom - y(b.value))"
          rx="1"
          :fill="b.color || accent"
          :fill-opacity="b.dim ? 0.42 : 0.85"
        />
      </g>

      <path v-if="linePath" :d="linePath" fill="none" :stroke="lineColor" stroke-width="1.4" />
      <path v-if="area && linePath" :d="areaPath" :fill="lineColor" fill-opacity="0.12" />
      <path v-if="line2Path" :d="line2Path" fill="none" stroke="var(--sc-info)" stroke-width="1.3" stroke-dasharray="4 4" />

      <g v-if="!clickable && markIndex >= 0 && markIndex < markCount">
        <line
          :x1="barX(markIndex)"
          :y1="PT"
          :x2="barX(markIndex)"
          :y2="chartBottom"
          stroke="var(--sc-accent)"
          stroke-opacity="0.3"
          stroke-dasharray="2 4"
        />
        <g>
          <rect :x="markX" :y="PT + 6" width="118" height="48" rx="3" fill="var(--sc-sunken)" stroke="var(--sc-hair)" />
          <text :x="markX + 10" :y="PT + 22" class="tip-dim">{{ markTitle }}</text>
          <text :x="markX + 10" :y="PT + 36" class="tip-val">{{ markValue }}</text>
          <text :x="markX + 10" :y="PT + 49" class="tip-sub">{{ markSub }}</text>
        </g>
      </g>
      <!-- 可点击模式：点某天显示该天数据 -->
      <g v-if="clickable && tip" style="pointer-events: none">
        <line
          :x1="tip.xPoint"
          :y1="PT"
          :x2="tip.xPoint"
          :y2="chartBottom"
          stroke="var(--sc-accent)"
          stroke-opacity="0.35"
          stroke-dasharray="2 4"
        />
        <circle
          v-for="(c, ci) in tip.circles"
          :key="`c-${ci}`"
          :cx="tip.xPoint"
          :cy="c.y"
          r="3.6"
          fill="var(--sc-bg)"
          :stroke="c.color"
          stroke-width="2"
        />
        <rect
          :x="tip.x"
          :y="tip.y"
          :width="tip.width"
          :height="tip.height"
          rx="3"
          fill="var(--sc-sunken)"
          stroke="var(--sc-hair)"
        />
        <text :x="tip.x + 10" :y="tip.y + 16" class="tip-dim">{{ tip.title }}</text>
        <text
          v-for="(ln, li) in tip.lines"
          :key="`ln-${li}`"
          :x="tip.x + 10"
          :y="tip.y + 34 + li * 16"
          :class="['tip-val', ln.tone]"
        >{{ ln.text }}</text>
      </g>
      <g v-if="clickable">
        <rect
          v-for="(b, bi) in hitBands"
          :key="`hit-${bi}`"
          :x="b.x"
          :y="0"
          :width="b.w"
          :height="height"
          fill="transparent"
          style="pointer-events: all"
          @click="selectPoint(bi)"
        />
      </g>
    </svg>
    <div v-if="axisLabels.length" class="blc-axis">
      <span
        v-for="(a, i) in axisLabels"
        :key="i"
        :style="{ left: axisLeft(i) + '%' }"
      >{{ a }}</span>
    </div>
  </div>
</template>

<script>
const ACCENT = '#2FCB77'

export default {
  name: 'BarLineChart',
  props: {
    /** [{ value, color?, dim? }] */
    bars: { type: Array, default: () => [] },
    /** 与 bars 等长的折线数值 */
    line: { type: Array, default: () => [] },
    /** 第二条折线（如目标进度） */
    line2: { type: Array, default: () => [] },
    maxBar: { type: Number, default: 100 },
    maxLine: { type: Number, default: 100 },
    area: { type: Boolean, default: false },
    lineColor: { type: String, default: '#5EA9FF' },
    /** [{ label, type: 'bar'|'line'|'dash', color? }] */
    legend: { type: Array, default: () => [] },
    axisLabels: { type: Array, default: () => [] },
    /** 自定义 Y 轴刻度（不给就按 maxBar 四等分） */
    yTicksConfig: { type: Array, default: null },
    hideTicks: { type: Boolean, default: false },
    markIndex: { type: Number, default: -1 },
    markTitle: { type: String, default: '' },
    markValue: { type: String, default: '' },
    markSub: { type: String, default: '' },
    /** 可点击：点某天高亮并展示 tooltip（再次点击取消） */
    clickable: { type: Boolean, default: false },
    /** 点击 tooltip 的标题数组（与数据点等长，如日期） */
    tipTitles: { type: Array, default: () => [] },
    /** (index) => [{ text, tone?: 'accent'|'info' }] */
    tipLines: { type: Function, default: null },
    width: { type: Number, default: 686 },
    height: { type: Number, default: 374 }
  },
  data() {
    return { PL: 40, PR: 10, PT: 22, PB: 10, accent: ACCENT, activeIndex: -1 }
  },
  computed: {
    chartBottom() {
      return this.height - 18 - this.PB
    },
    markCount() {
      return this.bars.length || this.line.length || this.line2.length || 0
    },
    count() {
      return this.bars.length || this.line.length || 1
    },
    step() {
      return (this.width - this.PL - this.PR) / this.count
    },
    barWidth() {
      return Math.max(4, this.step * 0.58)
    },
    yTicks() {
      if (this.yTicksConfig) {
        return this.yTicksConfig.map(v => ({ v, label: String(v) }))
      }
      // 纯折线图（无柱）时按 maxLine 取刻度，否则按 maxBar
      const top = this.bars.length ? this.maxBar : this.maxLine
      return [0, 0.25, 0.5, 0.75, 1].map(r => {
        const v = Math.round(top * r)
        return { v, label: String(v) }
      })
    },
    markX() {
      const x = this.barX(this.markIndex) + 12
      return Math.min(x, this.width - 128)
    },
    /** 数据点 x：有柱时用柱中心，纯折线时首尾铺满 */
    pointX() {
      const n = this.line.length
      return i => (this.bars.length || n <= 1
        ? this.barX(i)
        : this.PL + (i / (n - 1)) * (this.width - this.PL - this.PR))
    },
    /** 每日点击命中带：按数据点中心切格，首尾裁剪 */
    hitBands() {
      const count = this.count
      const plotWidth = this.width - this.PL - this.PR
      const n = this.line.length
      const slot = this.bars.length ? this.step : (n > 1 ? plotWidth / (n - 1) : this.step)
      const bands = []
      for (let i = 0; i < count; i++) {
        const center = this.pointX(i)
        const left = Math.max(this.PL, center - slot / 2)
        const right = Math.min(this.PL + plotWidth, center + slot / 2)
        bands.push({ x: left, w: Math.max(1, right - left) })
      }
      return bands
    },
    tip() {
      const index = this.activeIndex
      if (!this.clickable || index < 0 || index >= this.count) return null
      const width = 156
      const lines = this.tipLines
        ? this.tipLines(index)
        : [
          { text: this.markValue, tone: 'default' },
          { text: this.markSub, tone: 'info' }
        ].filter(l => l.text)
      const height = 30 + Math.max(1, lines.length) * 16
      const xPoint = this.pointX(index)
      const rightX = xPoint + 12
      const x = rightX + width <= this.width - 4 ? rightX : Math.max(this.PL, xPoint - width - 12)
      const y = Math.max(this.PT + 4, Math.min(this.chartBottom - height - 4, this.PT + 10))
      const circles = []
      if (this.line.length > index) {
        circles.push({ y: this.yLine(this.line[index]), color: this.lineColor })
      }
      if (this.line2.length > index) {
        circles.push({ y: this.yLine(this.line2[index]), color: '#5EA9FF' })
      }
      return {
        x,
        y,
        width,
        height,
        xPoint,
        circles,
        title: this.tipTitles[index] || this.markTitle || '',
        lines
      }
    },
    linePath() {
      return this.pathOf(this.line, v => this.yLine(v))
    },
    line2Path() {
      return this.pathOf(this.line2, v => this.yLine(v))
    },
    areaPath() {
      if (!this.linePath) return ''
      return `${this.linePath} L ${this.barX(this.count - 1)} ${this.chartBottom} L ${this.barX(0)} ${this.chartBottom} Z`
    }
  },
  watch: {
    // 轮询刷新后同一 index 指向新的一天，重置选中避免标题/位置错位
    tipTitles() {
      this.activeIndex = -1
    },
    bars() {
      this.activeIndex = -1
    }
  },
  methods: {
    selectPoint(index) {
      if (!this.clickable) return
      this.activeIndex = this.activeIndex === index ? -1 : index
    },
    y(v) {
      return this.PT + (this.chartBottom - this.PT) * (1 - v / (this.maxBar || 1))
    },
    /** 网格/刻度跟数据走：有柱按 maxBar，纯折线按 maxLine（否则轴和线对不上） */
    tickY(v) {
      return this.bars.length ? this.y(v) : this.yLine(v)
    },
    /** X 轴标签位置：柱图对柱中心，折线对数据点；抽样标签先映射回数据下标 */
    axisLeft(index) {
      const n = this.axisLabels.length
      if (n <= 1) {
        return 50
      }
      const count = this.bars.length || this.line.length || n
      const dataIndex = n === count ? index : Math.round(index * (count - 1) / (n - 1))
      const plot = this.width - this.PL - this.PR
      const x = this.bars.length
        ? this.barX(dataIndex)
        : this.PL + (dataIndex / Math.max(1, count - 1)) * plot
      return (x / this.width) * 100
    },
    yLine(v) {
      return this.PT + (this.chartBottom - this.PT) * (1 - v / (this.maxLine || 1))
    },
    barX(i) {
      return this.PL + this.step * (i + 0.5)
    },
    pathOf(arr, mapY) {
      if (!arr || arr.length < 2) return ''
      return arr
        .map((v, i) => {
          // 有柱时折线也落在柱中心，柱/线/点击命中带共用同一 x 网格
          const x = this.bars.length ? this.barX(i) : this.PL + (i / (arr.length - 1)) * (this.width - this.PL - this.PR)
          return `${i ? 'L' : 'M'}${x.toFixed(1)} ${mapY(v).toFixed(1)}`
        })
        .join(' ')
    }
  }
}
</script>

<style lang="scss" scoped>
.blc {
  position: absolute;
  inset: 0;
  padding: 8px 14px 0;

  svg {
    width: 100%;
    height: calc(100% - 16px);
    display: block;
  }
  .axis {
    font-family: var(--sc-mono);
    font-size: 9px;
    fill: var(--sc-text-mute);
  }
  .tip-dim {
    font-family: var(--sc-mono);
    font-size: 9px;
    fill: var(--sc-text-mute);
    letter-spacing: 1px;
  }
  .tip-val {
    font-family: var(--sc-mono);
    font-size: 11px;
    fill: var(--sc-text);
  }
  .tip-sub {
    font-family: var(--sc-mono);
    font-size: 9px;
    fill: var(--sc-info);
  }
  .tip-val.accent {
    fill: var(--sc-accent);
  }
  .tip-val.info {
    fill: var(--sc-info);
  }
}
.blc-legend {
  position: absolute;
  right: 14px;
  top: 10px;
  display: flex;
  gap: 14px;
  font-size: 10px;
  color: var(--sc-text-dim);
  z-index: 2;

  i {
    display: inline-block;
    width: 14px;
    height: 2px;
    margin-right: 6px;
    vertical-align: 3px;

    &.bar {
      height: 8px;
      vertical-align: 0;
      width: 8px;
      background: var(--sc-accent);
    }
    &.line {
      background: var(--sc-info);
    }
    &.dash {
      height: 0;
      border-top: 1px dashed var(--sc-text-mute);
      background: transparent;
    }
  }
}
.blc-axis {
  position: absolute;
  /* 覆盖与 SVG 相同的内容宽度；每个标签按 viewBox 位置绝对定位，宽高比变化也不偏位 */
  left: 14px;
  right: 14px;
  bottom: 2px;
  height: 12px;
  pointer-events: none;
  font-family: var(--sc-mono);
  font-size: 9px;
  color: var(--sc-text-mute);

  span {
    position: absolute;
    transform: translateX(-50%);
    white-space: nowrap;
  }
}
</style>
