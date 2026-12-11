<template>
  <div class="rank-list">
    <div v-if="!rows || !rows.length" class="rank-empty">暂无数据</div>
    <div v-for="(row, i) in rows" :key="row.name" :class="['rank-row', { top: i < 3 }]">
      <span class="no">{{ String(i + 1).padStart(2, '0') }}</span>
      <div class="mid">
        <div class="nm">{{ row.name }}</div>
        <div class="bar"><i :style="{ width: barWidth(row) + '%' }" /></div>
      </div>
      <div class="num">
        {{ row.value }}<small>{{ row.sub }}</small>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'RankList',
  props: {
    /** [{ name, value, sub, ratio }] ratio: 0~100 */
    rows: { type: Array, default: () => [] }
  },
  methods: {
    barWidth(row) {
      if (typeof row.ratio === 'number') return Math.max(2, Math.min(100, row.ratio))
      const max = Math.max(...this.rows.map(r => Number(r.raw || 0)), 1)
      return Math.max(2, Math.min(100, (Number(row.raw || 0) / max) * 100))
    }
  }
}
</script>

<style lang="scss" scoped>
.rank-list {
  padding: 4px 14px 8px;
  display: flex;
  flex-direction: column;
}
.rank-empty {
  padding: 24px 0;
  text-align: center;
  font-size: 12px;
  color: var(--sc-text-mute);
}
.rank-row {
  display: grid;
  grid-template-columns: 20px 1fr 92px;
  align-items: center;
  gap: 10px;
  padding: 5px 0;
  border-bottom: 1px dashed var(--sc-hair-soft);

  &:last-child {
    border-bottom: 0;
  }
  .no {
    font-family: var(--sc-mono);
    font-size: 11px;
    color: var(--sc-text-mute);
  }
  &.top .no {
    color: var(--sc-accent);
  }
  .nm {
    font-size: 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .bar {
    height: 3px;
    background: var(--sc-hair);
    border-radius: 2px;
    margin-top: 5px;
    position: relative;
    overflow: hidden;

    i {
      position: absolute;
      inset: 0 auto 0 0;
      background: var(--sc-accent);
      border-radius: 2px;
      display: block;
    }
  }
  .num {
    text-align: right;
    font-family: var(--sc-mono);
    font-size: 12px;

    small {
      display: block;
      font-size: 10px;
      color: var(--sc-text-mute);
      margin-top: 2px;
    }
  }
}
</style>
