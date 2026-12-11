<template>
  <div class="alerts">
    <div v-for="(it, i) in items" :key="`${it.time}-${i}`" :class="['alert', { new: i < 2 }]">
      <span class="t">{{ it.time }}</span>
      <span :class="['sev', it.level]">{{ levelText(it.level) }}</span>
      <div class="msg">
        <!-- 只渲染文本片段，不使用 v-html：告警文案里含站点名等用户输入，避免存储型 XSS -->
        <template v-if="it.parts && it.parts.length">
          <span v-for="(part, pi) in it.parts" :key="pi" :class="{ em: part.em }">{{ part.text }}</span>
        </template>
        <span v-else>{{ it.text }}</span>
        <span v-if="it.meta" class="why">{{ it.meta }}</span>
      </div>
    </div>
  </div>
</template>

<script>
const LEVEL = { f: '故障', w: '预警', i: '信息' }

export default {
  name: 'AlertStream',
  props: {
    /**
     * [{ time, level: 'f'|'w'|'i', text?, parts?: [{ text, em }], meta? }]
     * parts 用于分段高亮，文本一律按纯文本渲染
     */
    items: { type: Array, default: () => [] }
  },
  methods: {
    levelText(level) {
      return LEVEL[level] || '信息'
    }
  }
}
</script>

<style lang="scss" scoped>
.alerts {
  overflow: hidden;
  padding-bottom: 34px;
}
.alert {
  display: grid;
  grid-template-columns: 52px 44px 1fr;
  gap: 9px;
  align-items: start;
  padding: 10px 14px;
  border-bottom: 1px solid var(--sc-hair-soft);
  position: relative;

  &.new::before {
    content: '';
    position: absolute;
    left: 0;
    top: 8px;
    bottom: 8px;
    width: 2px;
    background: var(--sc-accent);
  }
  .t {
    font-family: var(--sc-mono);
    font-size: 10px;
    color: var(--sc-text-mute);
    padding-top: 2px;
  }
  .msg {
    font-size: 12px;
    line-height: 1.45;
    word-break: break-all;

    .em {
      color: var(--sc-text-dim);
    }
    .why {
      display: block;
      font-size: 10px;
      color: var(--sc-text-mute);
      margin-top: 3px;
      font-family: var(--sc-mono);
    }
  }
}
.sev {
  font-size: 10px;
  padding: 1px 0;
  text-align: center;
  border-radius: 2px;
  font-family: var(--sc-mono);

  &.f {
    color: var(--sc-danger);
    background: var(--sc-danger-soft);
    border: 1px solid rgba(255, 92, 61, 0.3);
  }
  &.w {
    color: var(--sc-warn);
    background: var(--sc-warn-soft);
    border: 1px solid rgba(255, 194, 75, 0.3);
  }
  &.i {
    color: var(--sc-text-dim);
    background: #161b21;
    border: 1px solid var(--sc-hair);
  }
}
</style>
