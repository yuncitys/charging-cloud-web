import Vue from 'vue'

import Cookies from 'js-cookie'
import { SIZE_KEY } from '@/utils/storageKey'

import 'normalize.css/normalize.css' // a modern alternative to CSS resets

import Element from 'element-ui'
import './styles/element-variables.scss'

import '@/styles/index.scss' // global css

import App from './App'
import store from './store'
import router from './router'
// import 'lib-flexible/flexible'
import i18n from './lang' // internationalization
import './icons' // icon
import './permission' // permission control
import './utils/error-log' // error log
import './directives' // global directives

import VueQuillEditor from 'vue-quill-editor'
Vue.use(VueQuillEditor)
import 'quill/dist/quill.core.css'
import 'quill/dist/quill.snow.css'
import 'quill/dist/quill.bubble.css'
import { ensureQuillModules } from './components/editor/quillModules'
ensureQuillModules()
import Editor from './components/editor/edit.vue'
// 历史全局名 <Editor>，保留单词注册
// eslint-disable-next-line vue/multi-word-component-names
Vue.component('Editor', Editor)

import Print from 'vue-print-nb'
Vue.prototype.$print = Print
Vue.use(Print)

import Global from './utils/global_variable.js'

Vue.prototype.Global = Global

import common from './utils/common.js'
Vue.prototype.$common = common

import dictApi from './utils/dictionary'
Vue.prototype.$dict = dictApi

import * as filters from './filters' // global filters
import vueSeamlessScroll from 'vue-seamless-scroll'
Vue.use(vueSeamlessScroll)

import echarts from 'echarts'
Vue.prototype.$echarts = echarts
// 全局混入
Vue.mixin({
  data() {
    return {
      isPc: true
    }
  },
  computed: {
    isDark() {
      let isDark = window.sessionStorage.getItem('isDark') ? window.sessionStorage.getItem('isDark') : 0
      if (typeof (isDark) !== Number) {
        isDark = Number(isDark)
      }
      return isDark
    }
  },
  created() {
    // 判断是否是PC端
    this.isPc = !this.$common.isMobile()
  },
  methods: {
    /** 按当前页面/行/路由业态解析按钮权限码 */
    rulePerm(code, ruleId) {
      return resolveRulePermission(this, code, ruleId)
    }
  }
})

/**
 * If you don't want to use mock-server
 * you want to use MockJs for mock api
 * you can execute: mockXHR()
 *
 * Currently MockJs will be used in the production environment,
 * please remove it before going online ! ! !
 */
// if (process.env.NODE_ENV === 'production') {
//   const { mockXHR } = require('../mock')
//   mockXHR()
// }

Vue.use(Element, {
  size: Cookies.get(SIZE_KEY) || 'medium', // set element-ui default size
  i18n: (key, value) => i18n.t(key, value)
})

// register global utility filters
Object.keys(filters).forEach(key => {
  Vue.filter(key, filters[key])
})

Vue.config.productionTip = false

import btnAuthen from './utils/buttonVerifAuthention.js'
import { resolveRulePermission } from './utils/rulePermission'

Vue.use(btnAuthen)

new Vue({
  el: '#app',
  router,
  store,
  i18n,
  render: h => h(App)
})
