<template>
  <div :class="['dt', { scrollable }]" :style="scrollable ? { maxHeight } : null">
    <div class="dt-row th" :style="gridStyle">
      <span
        v-for="col in columns"
        :key="col.key"
        :style="{ textAlign: col.align || 'left' }"
      >{{ col.title }}</span>
    </div>
    <div v-for="(row, i) in rows" :key="row.id || i" class="dt-row" :style="gridStyle">
      <div v-for="col in columns" :key="col.key" :style="{ textAlign: col.align || 'left', minWidth: 0 }">
        <template v-if="col.type === 'chip'">
          <span :class="['chip', chipClass(row[col.key + 'Tone'])]">{{ row[col.key] }}</span>
        </template>
        <template v-else-if="col.type === 'sub'">
          <div class="main">{{ row[col.key] }}</div>
          <div class="sub">{{ row[col.subKey] }}</div>
        </template>
        <template v-else-if="col.type === 'action'">
          <span class="action">{{ row[col.key] }}</span>
        </template>
        <template v-else>
          <span :class="col.mono === false ? '' : 'mono'">{{ row[col.key] }}</span>
        </template>
      </div>
    </div>
  </div>
</template>

<script>
/**
 * 大屏表格：columns = [{ key, title, align, type: 'text'|'chip'|'sub'|'action', subKey, mono }]
 * chip 颜色取行内 `${key}Tone`（amber / red / lime）
 */
export default {
  name: 'DataTable',
  props: {
    columns: { type: Array, default: () => [] },
    rows: { type: Array, default: () => [] },
    /** 行数可能超出面板时开启内部滚动 */
    scrollable: { type: Boolean, default: false },
    maxHeight: { type: String, default: '150px' }
  },
  computed: {
    gridStyle() {
      return { gridTemplateColumns: this.columns.map(c => c.width || '1fr').join(' ') }
    }
  },
  methods: {
    chipClass(tone) {
      if (tone === 'amber') return 'amber'
      if (tone === 'red') return 'red'
      if (tone === 'lime') return 'lime'
      return ''
    }
  }
}
</script>

<style lang="scss" scoped>
.dt {
  display: flex;
  flex-direction: column;
  padding: 2px 14px 8px;
  overflow: hidden;

  &.scrollable {
    overflow-y: auto;

    &::-webkit-scrollbar {
      width: 4px;
    }
    &::-webkit-scrollbar-thumb {
      background: var(--sc-hair);
      border-radius: 2px;
    }
  }
}
.dt-row {
  display: grid;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
  border-bottom: 1px solid var(--sc-hair-soft);
  font-size: 12px;

  &:last-child {
    border-bottom: 0;
  }
  > div {
    min-width: 0;
    overflow: hidden;
  }
  span.mono,
  span:not(.chip) {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &.th {
    position: sticky;
    top: 0;
    z-index: 1;
    background: var(--sc-panel);
    font-size: 10px;
    color: var(--sc-text-mute);
    letter-spacing: 0.08em;
    padding: 6px 0;
    border-bottom: 1px solid var(--sc-hair);
  }
  .mono {
    font-family: var(--sc-mono);
  }
  .main {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sub {
    font-size: 10px;
    color: var(--sc-text-mute);
    font-family: var(--sc-mono);
    margin-top: 2px;
  }
  .action {
    font-size: 11px;
    color: var(--sc-accent);
  }
}
</style>
