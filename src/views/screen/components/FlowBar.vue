<template>
  <div class="flow">
    <div class="sum">
      <span>{{ totalLabel }}</span><b>{{ total }}</b>
    </div>
    <div class="seg-bar">
      <div
        v-for="seg in segments"
        :key="seg.label"
        :class="{ dark: seg.dark }"
        :style="{ width: seg.pct + '%', background: seg.color, color: textColor(seg) }"
      >{{ seg.pct >= 9 ? seg.pct + '%' : '' }}</div>
    </div>
    <div class="rows">
      <div v-for="seg in segments" :key="seg.label" class="frow">
        <i :style="{ background: seg.color }" />
        <span>{{ seg.label }}</span>
        <b>{{ seg.value }}</b>
        <em>{{ seg.pct }}%</em>
      </div>
    </div>
  </div>
</template>

<script>
/**
 * 分账流向：一条总额 + 一条拆分占比 + 明细
 * segments = [{ label, value, pct, color, dark? }]
 */
export default {
  name: 'FlowBar',
  props: {
    totalLabel: { type: String, default: '用户实付合计' },
    total: { type: String, default: '' },
    segments: { type: Array, default: () => [] }
  },
  methods: {
    /** 深色底用白字、亮色底（黄/浅蓝）用深字，避免浅色主题下看不清 */
    textColor(seg) {
      const hex = String(seg.color || '').replace('#', '')
      if (!/^[0-9a-fA-F]{6}$/.test(hex)) return 'var(--sc-on-accent)'
      const r = parseInt(hex.slice(0, 2), 16)
      const g = parseInt(hex.slice(2, 4), 16)
      const b = parseInt(hex.slice(4, 6), 16)
      const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
      return luminance > 0.62 ? '#0a0c0f' : 'var(--sc-on-accent)'
    }
  }
}
</script>

<style lang="scss" scoped>
.flow {
  display: flex;
  flex-direction: column;
  padding: 12px 14px 4px;

  .sum {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    font-size: 11px;
    color: var(--sc-text-dim);
    margin-bottom: 7px;

    b {
      font-family: var(--sc-mono);
      font-size: 16px;
      color: var(--sc-text);
      font-weight: 500;
    }
  }
  .seg-bar {
    display: flex;
    height: 26px;
    border-radius: 2px;
    overflow: hidden;
    gap: 2px;
    margin-bottom: 12px;
    background: var(--sc-hair-soft);

    div {
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: var(--sc-mono);
      font-size: 10px;

      &.dark {
        color: var(--sc-text-dim);
      }
    }
  }
  .rows {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-around;
  }
  .frow {
    display: grid;
    grid-template-columns: 10px 1fr 96px 46px;
    align-items: center;
    gap: 9px;
    padding: 7px 0;
    border-top: 1px dashed var(--sc-hair-soft);

    i {
      width: 7px;
      height: 7px;
      border-radius: 1px;
    }
    span {
      font-size: 11px;
      color: var(--sc-text-dim);
    }
    b {
      text-align: right;
      font-family: var(--sc-mono);
      font-size: 12px;
      font-weight: 500;
    }
    em {
      text-align: right;
      font-style: normal;
      font-family: var(--sc-mono);
      font-size: 10px;
      color: var(--sc-text-mute);
    }
  }
}
</style>
