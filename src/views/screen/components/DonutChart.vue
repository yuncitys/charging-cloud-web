<template>
  <div class="donut-wrap">
    <div class="donut" :style="{ width: size + 'px', height: size + 'px', flex: `0 0 ${size}px` }">
      <svg :viewBox="`0 0 ${size} ${size}`" :width="size" :height="size">
        <circle
          v-for="seg in visibleSegments"
          :key="seg.label"
          :cx="size / 2"
          :cy="size / 2"
          :r="radius"
          fill="none"
          :stroke="seg.color"
          :stroke-width="thickness"
          :stroke-dasharray="`${seg.len - 2} ${circumference - seg.len + 2}`"
          :stroke-dashoffset="-seg.offset"
        />
      </svg>
      <div class="ctr">
        <b>{{ centerValue }}</b>
        <span>{{ centerLabel }}</span>
      </div>
    </div>
    <div class="dl">
      <div v-for="seg in segments" :key="seg.label" class="it">
        <span><i :style="{ background: seg.color }" />{{ seg.label }}</span>
        <span class="v"><b>{{ seg.value }}</b><em>{{ seg.pct }}%</em></span>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'DonutChart',
  props: {
    /** [{ label, value, pct, color }] */
    data: { type: Array, default: () => [] },
    size: { type: Number, default: 148 },
    thickness: { type: Number, default: 16 },
    centerValue: { type: String, default: '' },
    centerLabel: { type: String, default: '' }
  },
  computed: {
    radius() {
      return this.size / 2 - this.thickness / 2 - 2
    },
    circumference() {
      return 2 * Math.PI * this.radius
    },
    segments() {
      let acc = 0
      return this.data.map(d => {
        const len = (this.circumference * d.pct) / 100
        const seg = { ...d, len, offset: acc }
        acc += len
        return seg
      })
    },
    /** 0% 或弧长不足 2px 的段不画：dasharray 出现负长度时浏览器会画出一整圈错误颜色 */
    visibleSegments() {
      return this.segments.filter(seg => seg.len >= 2)
    }
  }
}
</script>

<style lang="scss" scoped>
.donut-wrap {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 12px 14px 6px;
}
.donut {
  position: relative;

  svg {
    transform: rotate(-90deg);
  }
  .ctr {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;

    b {
      font-family: var(--sc-mono);
      font-size: 18px;
      font-weight: 500;
      letter-spacing: -0.02em;
    }
    span {
      font-size: 10px;
      color: var(--sc-text-mute);
    }
  }
}
.dl {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 9px;
  min-width: 0;

  .it {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 11px;
    color: var(--sc-text-dim);
    gap: 8px;

    span:first-child {
      display: flex;
      align-items: center;
      gap: 7px;
      white-space: nowrap;
    }
    i {
      width: 7px;
      height: 7px;
      border-radius: 1px;
      flex: 0 0 auto;
    }
    .v {
      display: flex;
      align-items: baseline;
      gap: 8px;
    }
    b {
      font-family: var(--sc-mono);
      font-weight: 500;
      color: var(--sc-text);
    }
    em {
      font-style: normal;
      font-family: var(--sc-mono);
      font-size: 10px;
      color: var(--sc-text-mute);
      min-width: 36px;
      text-align: right;
    }
  }
}
</style>
