<template>
  <div class="trend">
    <div class="chart-legend">
      <span><i class="line accent" />{{ powerLabel }}</span>
      <span><i class="line info" />{{ moneyLabel }}</span>
      <span v-if="avg && avg.length"><i class="line dash" />{{ avgLabel }}</span>
    </div>
    <svg :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sc-power-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--sc-accent)" stop-opacity="0.3" />
          <stop offset="100%" stop-color="var(--sc-accent)" stop-opacity="0" />
        </linearGradient>
      </defs>

      <!-- Y 轴网格 -->
      <g v-for="t in ticks" :key="t.v">
        <line :x1="PL" :y1="t.y" :x2="PL + IW" :y2="t.y" stroke="var(--sc-hair-soft)" />
        <text :x="PL - 8" :y="t.y + 3" text-anchor="end" class="axis">{{ t.v }}</text>
      </g>

      <path v-if="powerPath" :d="powerArea" fill="url(#sc-power-area)" />
      <path v-if="powerPath" :d="powerPath" fill="none" stroke="var(--sc-accent)" stroke-width="1.8" stroke-linejoin="round" />
      <path v-if="moneyPath" :d="moneyPath" fill="none" stroke="var(--sc-info)" stroke-width="1.2" stroke-opacity="0.85" />
      <path v-if="avgPath" :d="avgPath" fill="none" stroke="var(--sc-text-mute)" stroke-width="1" stroke-dasharray="3 4" />

      <!-- 当前时刻标记 -->
      <g v-if="markIndex >= 0 && power[markIndex] !== undefined">
        <line :x1="markX" :y1="PT" :x2="markX" :y2="PT + IH" stroke="var(--sc-accent)" stroke-opacity="0.35" stroke-dasharray="2 4" />
        <circle :cx="markX" :cy="yPower(power[markIndex])" r="3.4" fill="#0A0C0F" stroke="var(--sc-accent)" stroke-width="2" />
        <g>
          <rect :x="markX + 10" :y="tooltipY" width="118" height="66" rx="3" fill="#0D1116" stroke="#2C3540" />
          <text :x="markX + 20" :y="tooltipY + 16" class="tip-dim">{{ markTitle }}</text>
          <circle :cx="markX + 23" :cy="tooltipY + 32" r="2.4" fill="var(--sc-accent)" />
          <text :x="markX + 32" :y="tooltipY + 35" class="tip-val">{{ markPowerLabel }}</text>
          <circle :cx="markX + 23" :cy="tooltipY + 50" r="2.4" fill="var(--sc-info)" />
          <text :x="markX + 32" :y="tooltipY + 53" class="tip-val">{{ markMoneyLabel }}</text>
        </g>
      </g>
    </svg>
    <div class="axis-x">
      <span v-for="l in axisLabels" :key="l">{{ l }}</span>
    </div>
  </div>
</template>

<script>
export default {
  name: 'PowerTrendChart',
  props: {
    power: { type: Array, default: () => [] },
    money: { type: Array, default: () => [] },
    avg: { type: Array, default: () => [] },
    maxPower: { type: Number, default: 260 },
    maxMoney: { type: Number, default: 200 },
    markIndex: { type: Number, default: -1 },
    markTitle: { type: String, default: '' },
    markPowerLabel: { type: String, default: '' },
    markMoneyLabel: { type: String, default: '' },
    powerLabel: { type: String, default: '功率 kW' },
    moneyLabel: { type: String, default: '收入 ¥' },
    avgLabel: { type: String, default: '近 7 日均值' },
    axisLabels: { type: Array, default: () => ['00', '04', '08', '12', '16', '20', '24'] }
  },
  data() {
    return { W: 660, H: 336, PL: 34, PR: 8, PT: 26, PB: 26 }
  },
  computed: {
    IW() {
      return this.W - this.PL - this.PR
    },
    IH() {
      return this.H - this.PT - this.PB
    },
    ticks() {
      return [0, 0.25, 0.5, 0.75, 1].map(r => ({
        v: Math.round(this.maxPower * r),
        y: this.PT + this.IH - r * this.IH
      }))
    },
    markX() {
      const n = this.power.length
      if (!n || this.markIndex < 0) return 0
      return this.PL + (this.markIndex / (n - 1)) * this.IW
    },
    tooltipY() {
      const y = this.yPower(this.power[this.markIndex] || 0) - 84
      return Math.max(this.PT, Math.min(this.PT + this.IH - 70, y))
    },
    powerPath() {
      return this.pathOf(this.power, v => this.yPower(v))
    },
    moneyPath() {
      return this.pathOf(this.money, v => this.yMoney(v))
    },
    avgPath() {
      return this.pathOf(this.avg, v => this.yPower(v))
    },
    powerArea() {
      if (!this.powerPath) return ''
      return `${this.powerPath} L ${this.PL + this.IW} ${this.PT + this.IH} L ${this.PL} ${this.PT + this.IH} Z`
    }
  },
  methods: {
    yPower(v) {
      return this.PT + this.IH - (v / (this.maxPower || 1)) * this.IH
    },
    yMoney(v) {
      return this.PT + this.IH - (v / (this.maxMoney || 1)) * this.IH
    },
    pathOf(arr, mapY) {
      if (!arr || arr.length < 2) return ''
      return arr
        .map((v, i) => {
          const x = this.PL + (i / (arr.length - 1)) * this.IW
          return `${i ? 'L' : 'M'}${x.toFixed(1)} ${mapY(v).toFixed(1)}`
        })
        .join(' ')
    }
  }
}
</script>

<style lang="scss" scoped>
.trend {
  position: absolute;
  inset: 0;
  padding: 8px 14px 4px;

  svg {
    width: 100%;
    height: calc(100% - 14px);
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
}
.chart-legend {
  position: absolute;
  right: 14px;
  top: 10px;
  display: flex;
  gap: 14px;
  font-size: 10px;
  color: var(--sc-text-dim);
  z-index: 2;

  i.line {
    display: inline-block;
    width: 14px;
    height: 2px;
    margin-right: 6px;
    vertical-align: 3px;

    &.accent {
      background: var(--sc-accent);
    }
    &.info {
      background: var(--sc-info);
    }
    &.dash {
      height: 0;
      border-top: 1px dashed var(--sc-text-mute);
    }
  }
}
.axis-x {
  position: absolute;
  left: 14px;
  right: 14px;
  bottom: 6px;
  display: flex;
  justify-content: space-between;
  font-family: var(--sc-mono);
  font-size: 9px;
  color: var(--sc-text-mute);
}
</style>
