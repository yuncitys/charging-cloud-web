<template>
  <svg class="sc-spark" :viewBox="`0 0 ${w} ${h}`" preserveAspectRatio="none" :style="{ height: h + 'px' }">
    <path :d="areaPath" :fill="color" fill-opacity="0.14" />
    <path :d="linePath" fill="none" :stroke="color" stroke-opacity="0.55" stroke-width="1.2" />
    <circle :cx="last.x" :cy="last.y" r="2" :fill="color" />
  </svg>
</template>

<script>
export default {
  name: 'SparkLine',
  props: {
    values: { type: Array, default: () => [] },
    tone: { type: String, default: 'accent' },
    h: { type: Number, default: 34 }
  },
  data() {
    return { w: 220 }
  },
  computed: {
    color() {
      return this.tone === 'danger' ? 'var(--sc-danger)' : 'var(--sc-accent)'
    },
    points() {
      const vals = this.values.map(Number)
      if (vals.length < 2) return []
      const min = Math.min(...vals)
      const max = Math.max(...vals)
      const span = max - min || 1
      return vals.map((v, i) => ({
        x: (i / (vals.length - 1)) * this.w,
        y: this.h - 3 - ((v - min) / span) * (this.h - 10)
      }))
    },
    linePath() {
      return this.points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
    },
    areaPath() {
      if (!this.points.length) return ''
      return `${this.linePath} L ${this.w} ${this.h} L 0 ${this.h} Z`
    },
    last() {
      return this.points[this.points.length - 1] || { x: 0, y: 0 }
    }
  }
}
</script>

<style scoped>
.sc-spark {
  display: block;
  width: 100%;
}
</style>
