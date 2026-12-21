<template>
  <div class="stat-tiles" :style="{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }">
    <div v-for="item in items" :key="item.label" :class="['tile', item.tone]">
      <span>{{ item.label }}</span>
      <b>{{ item.value }}</b>
      <em>{{ item.meta }}</em>
    </div>
  </div>
</template>

<script>
/**
 * 小指标块：items = [{ label, value, meta, tone?: 'bad' }]
 */
export default {
  name: 'StatTiles',
  props: {
    items: { type: Array, default: () => [] }
  }
}
</script>

<style lang="scss" scoped>
.stat-tiles {
  display: grid;
  gap: 10px;
  padding: 12px 14px 6px;

  .tile {
    background: var(--sc-sunken);
    border: 1px solid var(--sc-hair-soft);
    border-radius: 2px;
    padding: 10px;

    span {
      font-size: 10px;
      color: var(--sc-text-dim);
      letter-spacing: 0.05em;
    }
    b {
      display: block;
      font-family: var(--sc-mono);
      font-size: 22px;
      font-weight: 500;
      margin-top: 6px;
      letter-spacing: -0.02em;
    }
    em {
      display: block;
      font-style: normal;
      font-size: 10px;
      color: var(--sc-text-mute);
      margin-top: 3px;
      font-family: var(--sc-mono);
    }
    &.bad b {
      color: var(--sc-danger);
    }
  }
}
</style>
