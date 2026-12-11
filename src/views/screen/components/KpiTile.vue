<template>
  <div :class="['kpi', { accent, danger }]">
    <div class="label">
      <span class="txt">{{ label }}</span>
      <i>{{ en }}</i>
    </div>
    <div class="val">
      {{ value }}<u v-if="unit">{{ unit }}</u>
    </div>
    <div class="sub">
      <span v-if="delta" :class="['delta', deltaTone]">{{ delta }}</span>
      <span v-if="sub">{{ sub }}</span>
    </div>
    <SparkLine v-if="spark && spark.length" class="spark" :values="spark" :tone="danger ? 'danger' : 'accent'" />
  </div>
</template>

<script>
import SparkLine from './SparkLine'

export default {
  name: 'KpiTile',
  components: { SparkLine },
  props: {
    label: { type: String, default: '' },
    en: { type: String, default: '' },
    value: { type: [String, Number], default: '' },
    unit: { type: String, default: '' },
    delta: { type: String, default: '' },
    deltaTone: { type: String, default: 'up' }, // up | down | warn | flat
    sub: { type: String, default: '' },
    spark: { type: Array, default: () => [] },
    accent: { type: Boolean, default: false },
    danger: { type: Boolean, default: false }
  }
}
</script>

<style lang="scss" scoped>
.kpi {
  position: relative;
  background: var(--sc-panel);
  border: 1px solid var(--sc-hair-soft);
  border-radius: 3px;
  padding: 13px 14px 10px;
  height: 128px;
  overflow: hidden;

  .label {
    font-size: 11px;
    color: var(--sc-text-dim);
    letter-spacing: 0.06em;
    display: flex;
    align-items: center;
    justify-content: space-between;

    .txt {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      min-width: 0;
    }
    i {
      flex: 0 0 auto;
      font-style: normal;
      font-family: var(--sc-mono);
      font-size: 9px;
      color: var(--sc-text-mute);
      letter-spacing: 0.1em;
    }
  }

  .val {
    font-family: var(--sc-mono);
    font-size: 34px;
    line-height: 1.16;
    margin-top: 9px;
    letter-spacing: -0.02em;
    display: flex;
    align-items: baseline;
    gap: 6px;
    white-space: nowrap;

    u {
      text-decoration: none;
      font-size: 12px;
      color: var(--sc-text-mute);
      letter-spacing: 0;
    }
  }

  .sub {
    margin-top: 5px;
    font-size: 11px;
    color: var(--sc-text-mute);
    display: flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
    overflow: hidden;
  }

  .delta {
    font-family: var(--sc-mono);
    font-size: 11px;

    &.up {
      color: var(--sc-accent);
    }
    &.down {
      color: var(--sc-danger);
    }
    &.warn {
      color: var(--sc-warn);
    }
    &.flat {
      color: var(--sc-text-mute);
    }
  }

  .spark {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    opacity: 0.85;
  }

  &.accent {
    border-color: rgba(47, 203, 119, 0.28);
    background: linear-gradient(180deg, rgba(47, 203, 119, 0.06), transparent 60%), var(--sc-panel);
  }
  &.danger .val {
    color: var(--sc-danger);
  }
}
</style>
