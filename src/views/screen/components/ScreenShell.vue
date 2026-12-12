<template>
  <div class="sc-shell" :data-theme="theme">
    <Frame :width="1920" :height="1080">
      <div class="sc-screen">
        <aside class="rail">
          <div class="brand">S</div>
          <div class="rail-div" />
          <nav class="nav">
            <div
              v-for="item in screens"
              :key="item.key"
              :class="['nav-item', { on: item.key === active }]"
              @click="go(item)"
            >
              <svg viewBox="0 0 24 24" v-html="item.icon" />
              <span>{{ item.label }}</span>
            </div>
          </nav>
          <div class="rail-foot">
            <div class="avatar">{{ avatarText }}</div>
          </div>
        </aside>

        <div class="main">
          <header class="topbar">
            <div class="left">
              <h1>{{ title }}</h1>
              <div class="en">{{ en }}</div>
              <template v-if="meta">
                <div class="sep" />
                <div class="p-meta">{{ meta }}</div>
              </template>
            </div>
            <div class="right">
              <div v-if="segments && segments.length" class="seg">
                <button
                  v-for="seg in segments"
                  :key="seg"
                  :class="{ on: seg === activeSegment }"
                  @click="onSegment(seg)"
                >
                  {{ seg }}
                </button>
              </div>
              <button class="theme-toggle" type="button" @click="toggleTheme">
                {{ theme === 'dark' ? 'LIGHT' : 'DARK' }}
              </button>
              <div class="live"><span class="dot-live" />{{ liveText }}</div>
              <div class="clock">{{ clock }}<small>{{ dateText }}</small></div>
            </div>
          </header>
          <slot />
        </div>
      </div>
    </Frame>
  </div>
</template>

<script>
import Frame from '@/components/Common/Frame'
import { resolveScreens, SCREEN_ALL_PERM } from '../screens'
import { getLoginUserRoleTypeMin } from '@/utils/adminRoleTypeOptions'

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export default {
  name: 'ScreenShell',
  components: { Frame },
  props: {
    /** 当前屏 key，对应 SCREENS */
    active: { type: String, required: true },
    title: { type: String, default: '' },
    en: { type: String, default: '' },
    meta: { type: String, default: '' },
    /** 时间区间切换，如 ['今日','近 7 天','近 30 天'] */
    segments: { type: Array, default: () => [] },
    activeSegment: { type: String, default: '' },
    liveText: { type: String, default: '实时同步' },
    avatarText: { type: String, default: '管' }
  },
  data() {
    return {
      clock: '',
      dateText: '',
      timer: null,
      theme: 'dark'
    }
  },
  computed: {
    /** 左栏只显示当前账号有权进入的屏：否则点进没权限的屏会被路由守卫打到 /401 */
    screens() {
      return resolveScreens({
        hasAll: this.btnAuthen.permsVerifAuthention(SCREEN_ALL_PERM),
        hasPerm: perm => this.btnAuthen.permsVerifAuthention(perm),
        roleType: getLoginUserRoleTypeMin(this.$store.getters.adminUser)
      }).map(s => ({ key: s.key, label: s.label, icon: s.icon }))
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
    try {
      window.localStorage.setItem('screen-theme', this.theme)
    } catch (e) {
      // 隐私模式/禁用 storage 时忽略，主题只在本次会话生效
    }
  },
  mounted() {
    this.tick()
    this.timer = setInterval(this.tick, 1000)
  },
  beforeDestroy() {
    if (this.timer) clearInterval(this.timer)
  },
  methods: {
    tick() {
      const d = new Date()
      const pad = n => String(n).padStart(2, '0')
      this.clock = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
      this.dateText = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${WEEK[d.getDay()]}`
    },
    go(item) {
      if (item.key === this.active) return
      this.$emit('switch', item.key)
      this.$router.push(`/screen/${item.key}`).catch(() => {})
    },
    onSegment(seg) {
      this.$emit('segment', seg)
    },
    toggleTheme() {
      this.theme = this.theme === 'dark' ? 'light' : 'dark'
      try {
        window.localStorage.setItem('screen-theme', this.theme)
      } catch (e) {
        // 忽略 storage 不可用
      }
      const url = new URL(window.location.href)
      url.searchParams.set('theme', this.theme)
      window.history.replaceState({}, '', url)
    }
  }
}
</script>

<style lang="scss">
@import '../styles/screen.scss';

.sc-shell {
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: var(--sc-bg);
}

.theme-toggle {
  appearance: none;
  border: 1px solid var(--sc-hair);
  border-radius: 3px;
  background: transparent;
  color: var(--sc-text-dim);
  font-family: var(--sc-mono);
  font-size: 9px;
  letter-spacing: 0.08em;
  padding: 5px 8px;
  cursor: pointer;

  &:hover {
    color: var(--sc-accent);
    border-color: var(--sc-accent);
  }
}

/* Frame 组件按 1920×1080 等比缩放，外层需要铺满视口 */
.bsd-frame {
  transform-origin: left top;
}
</style>
