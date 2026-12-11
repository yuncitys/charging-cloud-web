<template>
  <div class="sc-shell">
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
              <span v-if="demo" class="chip amber">{{ demo }}</span>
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
    /** 演示数据标注，如 'DEMO · 3 个接口降级'，空则不显示 */
    demo: { type: String, default: '' },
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
      timer: null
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
  background: #0a0c0f;
}

/* Frame 组件按 1920×1080 等比缩放，外层需要铺满视口 */
.bsd-frame {
  transform-origin: left top;
}
</style>
