<template>
  <component :is="screenComp" v-if="screenComp" />
  <div v-else class="screen-error" :data-theme="theme">
    <span>{{ errorText || '大屏加载中...' }}</span>
  </div>
</template>

<script>
import { findScreen, DEFAULT_SCREEN } from './screens'

/**
 * 多屏宿主：/screen/:key → 对应维度大屏
 * key 未注册时回到默认屏（station），不做"任意 key 都渲染电站屏"的静默兜底
 */
export default {
  name: 'ScreenHost',
  data() {
    return { screenComp: null, errorText: '', theme: 'dark' }
  },
  watch: {
    '$route.path': {
      handler() {
        this.resolve()
      }
    }
  },
  created() {
    const query = new URLSearchParams(window.location.search).get('theme')
    let saved = null
    try {
      saved = window.localStorage.getItem('screen-theme')
    } catch (e) {
      saved = null
    }
    this.theme = query === 'light' || query === 'dark' ? query : (saved === 'light' ? 'light' : 'dark')
    this.resolve()
  },
  methods: {
    resolve() {
      const key = this.$route.path.split('/').filter(Boolean).pop()
      const screen = findScreen(key)
      if (!screen) {
        // 未注册的 key：替换到默认屏，避免守卫 401 或渲染错误的屏
        this.$router.replace(`/screen/${DEFAULT_SCREEN}`).catch(() => {})
        return
      }
      this.screenComp = null
      this.errorText = ''
      screen
        .loader()
        .then(mod => {
          this.screenComp = mod.default || mod
        })
        .catch(err => {
          console.error('[screen] chunk load failed', screen.key, err)
          this.errorText = `大屏资源加载失败（${screen.label}），请刷新重试`
        })
    }
  }
}
</script>

<style lang="scss" scoped>
.screen-error {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--sc-bg, #0a0c0f);
  color: var(--sc-text-dim, #8b98a6);
  font-size: 13px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}
</style>
