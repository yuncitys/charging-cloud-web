import Cookies from 'js-cookie'
import { getLanguage } from '@/lang/index'
import { LANGUAGE_KEY, SIZE_KEY, SIDEBAR_STATUS_KEY } from '@/utils/storageKey'

const state = {
  sidebar: {
    opened: Cookies.get(SIDEBAR_STATUS_KEY) ? !!+Cookies.get(SIDEBAR_STATUS_KEY) : false,
    withoutAnimation: false
  },
  device: 'desktop',
  language: getLanguage(),
  size: Cookies.get(SIZE_KEY) || 'medium',
  menuLayout: localStorage.getItem('menuLayout') || 'mix'
}

const mutations = {
  TOGGLE_SIDEBAR: state => {
    state.sidebar.opened = !state.sidebar.opened
    state.sidebar.withoutAnimation = false
    if (state.sidebar.opened) {
      Cookies.set(SIDEBAR_STATUS_KEY, 1)
    } else {
      Cookies.set(SIDEBAR_STATUS_KEY, 0)
    }
  },
  CLOSE_SIDEBAR: (state, withoutAnimation) => {
    Cookies.set(SIDEBAR_STATUS_KEY, 0)
    state.sidebar.opened = false
    state.sidebar.withoutAnimation = withoutAnimation
  },
  OPEN_SIDEBAR: (state) => {
    Cookies.set(SIDEBAR_STATUS_KEY, 1)
    state.sidebar.opened = true
    state.sidebar.withoutAnimation = true
  },
  TOGGLE_DEVICE: (state, device) => {
    state.device = device
  },
  SET_LANGUAGE: (state, language) => {
    state.language = language
    Cookies.set(LANGUAGE_KEY, language)
  },
  SET_SIZE: (state, size) => {
    state.size = size
    Cookies.set(SIZE_KEY, size)
  },
  SET_MENU_LAYOUT: (state, layout) => {
    state.menuLayout = layout
    localStorage.setItem('menuLayout', layout)
  }
}

const actions = {
  toggleSideBar({ commit }) {
    commit('TOGGLE_SIDEBAR')
  },
  closeSideBar({ commit }, { withoutAnimation }) {
    commit('CLOSE_SIDEBAR', withoutAnimation)
  },
  openSideBar({ commit }) {
    commit('OPEN_SIDEBAR')
  },
  toggleDevice({ commit }, device) {
    commit('TOGGLE_DEVICE', device)
  },
  setLanguage({ commit }, language) {
    commit('SET_LANGUAGE', language)
  },
  setSize({ commit }, size) {
    commit('SET_SIZE', size)
  },
  setMenuLayout({ commit }, layout) {
    commit('SET_MENU_LAYOUT', layout)
  }
}

export default {
  namespaced: true,
  state,
  mutations,
  actions
}
