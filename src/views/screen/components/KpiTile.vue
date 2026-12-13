<template>
  <div :class="['kpi', { accent, danger }]">
    <div class="label">
      <span class="lhs">
        <span class="txt">{{ label }}</span>
        <span v-if="tip" class="q" tabindex="0">
          ?
          <span class="bubble">{{ tip }}</span>
        </span>
      </span>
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
    /** 指标解释，鼠标悬停/聚焦 label 旁的 ? 时展示 */
    tip: { type: String, default: '' },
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
  /* 提示气泡要能溢出卡片；spark 是绝对定位，不受影响 */
  overflow: visible;

  .label {
    font-size: 11px;
    color: var(--sc-text-dim);
    letter-spacing: 0.06em;
    display: flex;
    align-items: center;
    justify-content: space-between;

    .lhs {
      display: flex;
      align-items: center;
      min-width: 0;
    }
    .txt {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      min-width: 0;
    }
    .q {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 12px;
      height: 12px;
      margin-left: 4px;
      border: 1px solid var(--sc-hair);
      border-radius: 50%;
      font-size: 9px;
      line-height: 1;
      color: var(--sc-text-mute);
      cursor: help;
      position: relative;
      vertical-align: 1px;

      .bubble {
        display: none;
        position: absolute;
        top: 17px;
        left: -4px;
        width: 210px;
        padding: 7px 9px;
        border: 1px solid var(--sc-hair);
        border-radius: 3px;
        background: var(--sc-sunken);
        color: var(--sc-text-dim);
        font-size: 10px;
        line-height: 1.5;
        letter-spacing: 0;
        white-space: normal;
        text-align: left;
        z-index: 6;
        box-shadow: 0 8px 20px var(--sc-shadow);
      }

      &:hover .bubble,
      &:focus .bubble {
        display: block;
      }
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
    max-width: 100%;
    overflow: hidden;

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
    border-color: var(--sc-accent-line);
    background: linear-gradient(180deg, var(--sc-accent-soft), transparent 60%), var(--sc-panel);
  }
  &.danger .val {
    color: var(--sc-danger);
  }
}
</style>
