<template>
  <div class="panel">
    <div class="p-head">
      <div class="p-title">{{ title }}</div>
      <slot name="head">
        <div class="p-meta">{{ meta }}</div>
      </slot>
    </div>
    <div class="p-body">
      <slot />
      <div v-if="foot" class="panel-foot" @click="$emit('foot')">
        <span>{{ foot }}</span><span class="arrow">→</span>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'ScreenPanel',
  props: {
    title: { type: String, default: '' },
    meta: { type: String, default: '' },
    foot: { type: String, default: '' }
  }
}
</script>
