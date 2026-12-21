<template>
  <div class="bl">
    <div v-for="row in rows" :key="row.label" class="bl-row">
      <span class="nm">
        {{ row.label }}
        <em v-if="row.meta">{{ row.meta }}</em>
      </span>
      <span class="track"><i :class="row.tone" :style="{ width: pct(row) + '%' }" /></span>
      <b class="v">{{ row.display != null ? row.display : row.value }}</b>
    </div>
  </div>
</template>

<script>
/**
 * 横向比例条列表
 * rows = [{ label, meta?, value, pct?, display?, tone?: 'red'|'warn'|'accent' }]
 */
export default {
  name: 'BarList',
  props: {
    rows: { type: Array, default: () => [] }
  },
  computed: {
    max() {
      return Math.max(...this.rows.map(r => Number(r.value) || 0), 1)
    }
  },
  methods: {
    pct(row) {
      if (typeof row.pct === 'number') return Math.max(1, Math.min(100, row.pct))
      return Math.max(1, Math.min(100, ((Number(row.value) || 0) / this.max) * 100))
    }
  }
}
</script>

<style lang="scss" scoped>
.bl {
  padding: 10px 14px 4px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.bl-row {
  display: grid;
  grid-template-columns: 118px 1fr 52px;
  align-items: center;
  gap: 10px;
  padding: 8px 0;
  font-size: 11px;
  color: var(--sc-text-dim);

  .nm {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;

    em {
      display: block;
      font-style: normal;
      font-size: 9px;
      color: var(--sc-text-mute);
      font-family: var(--sc-mono);
      margin-top: 2px;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
  .track {
    height: 7px;
    background: var(--sc-hair-soft);
    border-radius: 2px;
    overflow: hidden;

    i {
      display: block;
      height: 100%;
      background: var(--sc-accent);
      opacity: 0.85;
      border-radius: 2px;

      &.red {
        background: var(--sc-danger);
      }
      &.warn {
        background: var(--sc-warn);
      }
    }
  }
  .v {
    text-align: right;
    font-family: var(--sc-mono);
    font-weight: 500;
    color: var(--sc-text);
  }
}
</style>
