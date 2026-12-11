<template>
  <div class="blc" :style="{ height: height + 'px' }">
    <div v-if="legend.length" class="blc-legend">
      <span v-for="l in legend" :key="l.label">
        <i :class="l.type" :style="l.color ? { background: l.color } : null" />{{ l.label }}
      </span>
    </div>
    <svg :viewBox="`0 0 ${width} ${height - 18}`" preserveAspectRatio="none">
      <g v-for="t in yTicks" :key="t.v">
        <line :x1="PL" :y1="y(t.v)" :x2="width - PR" :y2="y(t.v)" stroke="var(--sc-hair-soft)" />
        <text v-if="!hideTicks" :x="PL - 8" :y="y(t.v) + 3" text-anchor="end" class="axis">{{ t.label }}</text>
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

      <g v-if="markIndex >= 0 && markIndex < markCount">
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
          <rect :x="markX" :y="PT + 6" width="118" height="48" rx="3" fill="#0D1116" stroke="#2C3540" />
          <text :x="markX + 10" :y="PT + 22" class="tip-dim">{{ markTitle }}</text>
          <text :x="markX + 10" :y="PT + 36" class="tip-val">{{ markValue }}</text>
          <text :x="markX + 10" :y="PT + 49" class="tip-sub">{{ markSub }}</text>
        </g>
      </g>
    </svg>
    <div v-if="axisLabels.length" class="blc-axis">
      <span v-for="(a, i) in axisLabels" :key="i">{{ a }}</span>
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
    width: { type: Number, default: 686 },
    height: { type: Number, default: 374 }
  },
  data() {
    return { PL: 40, PR: 10, PT: 22, PB: 10, accent: ACCENT }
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
  methods: {
    y(v) {
      return this.PT + (this.chartBottom - this.PT) * (1 - v / (this.maxBar || 1))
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
          const x = this.PL + (i / (arr.length - 1)) * (this.width - this.PL - this.PR)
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
		fill: #4a5563;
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
	left: 14px;
	right: 14px;
	bottom: 2px;
	display: flex;
	justify-content: space-between;
	font-family: var(--sc-mono);
	font-size: 9px;
	color: var(--sc-text-mute);
}
</style>
