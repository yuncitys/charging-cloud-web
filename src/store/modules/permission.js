import {
  asyncRoutes,
  constantRoutes,
  catchAllRoute
} from '@/router'
import router, { resetRouter } from '@/router'
import {
  getRouter
} from '@/api/user'
import {
  disassembleArr
} from '@/utils'
import {
  collectAllowedHrefs,
  filterRoutesByHref,
  buildAccessiblePaths,
  normalizePath,
  resolveRoutePath
} from '@/router/routePermission'
import { MENU_TYPE } from '@/views/permission/constants/menuType'
import { setServerRuleIds } from '@/utils/ruleIdConfig'
import { buildDynamicRoutes, mergeLayoutRoutes } from '@/router/menuRoutes'
import { resolveView } from '@/router/viewRegistry'

const state = {
  meunList: [],
  leftMeunList: [],
  rightMoreMeunList: [],
  topOffsetWidth: [],
  authentionList: [],
  allowedHrefs: [],
  adminUser: [],
  addRoutes: [],
  routes: [],
  logoData: {},
  routesLoaded: false
}

const mutations = {
  SET_ROUTES: (state, routes) => {
    state.addRoutes = routes
    state.routes = constantRoutes.concat(routes)
  },
  setMeunList(state, meunList) {
    state.meunList = meunList
  },
  setLeftMeunList(state, leftMeunList) {
    state.leftMeunList = leftMeunList
  },
  setRightMoreMeunList(state, rightMoreMeunList) {
    state.rightMoreMeunList = rightMoreMeunList
  },
  setTopOffsetWidth(state, topOffsetWidth) {
    state.topOffsetWidth = topOffsetWidth
  },
  setAuthentionList(state, authentionList) {
    state.authentionList = authentionList
  },
  setAllowedHrefs(state, allowedHrefs) {
    state.allowedHrefs = allowedHrefs
  },
  setAdminUser(state, adminUser) {
    state.adminUser = adminUser
  },
  setLogoData(state, logoData) {
    state.logoData = logoData
  },
  setRoutesLoaded(state, loaded) {
    state.routesLoaded = loaded
  },
  RESET_PERMISSION(state) {
    setServerRuleIds(null)
    state.meunList = []
    state.leftMeunList = []
    state.rightMoreMeunList = []
    state.authentionList = []
    state.allowedHrefs = []
    state.adminUser = []
    state.addRoutes = []
    state.routes = []
    state.logoData = {}
    state.routesLoaded = false
  }
}

const actions = {
  generateRoutes({ commit, state }) {
    return new Promise(resolve => {
      getRouter().then(res => {
        if (Number(res.code) !== 200) {
          resolve([])
          return
        }

        // 租户能力：只开单车的租户下发 ['1']，null/undefined 表示不限制（仅按部署级 BaseConfig）
        setServerRuleIds(res.data.enabledRuleIds)
        const meunList = filterMenuByRoutes(res.data.menuList)
        const authentionList = res.data.authorizationList
        const adminUser = res.data.adminUser
        const logoData = res.data.sysConfig
        const arr = disassembleArr(meunList, state.topOffsetWidth)

        commit('setMeunList', addRouterInfo(arr[0]))
        commit('setRightMoreMeunList', addRouterInfo(arr[1]))
        commit('setAuthentionList', authentionList)
        commit('setAdminUser', adminUser)
        commit('setLogoData', logoData)

        const allowedSet = collectAllowedHrefs(authentionList)

        let accessedRoutes = []
        if (!state.routesLoaded) {
          resetRouter()
          // 方案 B：菜单里带 routeComponent 的页面按菜单数据动态注册（path/meta 来自 db_menu）
          const dynamicRoutes = buildDynamicRoutes(authentionList, resolveView)
          const staticRoutes = filterRoutesByHref(asyncRoutes, allowedSet)
          accessedRoutes = mergeLayoutRoutes(staticRoutes, dynamicRoutes)
          const accessiblePaths = buildAccessiblePaths(authentionList, accessedRoutes)
          const routesToAdd = [...accessedRoutes, catchAllRoute]
          router.addRoutes(routesToAdd)
          commit('SET_ROUTES', routesToAdd)
          commit('setAllowedHrefs', Array.from(accessiblePaths))
          commit('setRoutesLoaded', true)
        } else {
          accessedRoutes = state.addRoutes
          commit('setAllowedHrefs', Array.from(buildAccessiblePaths(authentionList, accessedRoutes)))
        }

        resolve(accessedRoutes)
      }).catch(() => {
        resolve([])
      })
    })
  },

  splitMenuByWidth({ state, commit }, offsetWidth) {
    const allMenus = [...(state.meunList || []), ...(state.rightMoreMeunList || [])]
    if (!allMenus.length) return
    const arr = disassembleArr(allMenus, offsetWidth)
    commit('setMeunList', addRouterInfo(arr[0]))
    commit('setRightMoreMeunList', addRouterInfo(arr[1]))
  },

  resetPermission({ commit }) {
    commit('RESET_PERMISSION')
    resetRouter()
  }
}

/**
 * 收集 asyncRoutes 中已登记的完整路径（含子路由）。
 * 用于剔除「菜单里有、但当前前端包没有对应页面」的项：
 * 典型场景是多分支共用一个数据库，菜单先上、页面还没合并时点进去就是 404。
 */
function collectRoutePaths(routes, acc = new Set(), parentPath = '') {
  const list = routes || []
  list.forEach(route => {
    if (!route) {
      return
    }
    // buildLayoutRoutes 会把完整 path 拆成父段 + 相对子段，必须拼回完整路径再比对
    const fullPath = resolveRoutePath(parentPath, route.path)
    if (fullPath) {
      acc.add(normalizePath(fullPath))
    }
    if (Array.isArray(route.children)) {
      collectRoutePaths(route.children, acc, fullPath)
    }
  })
  return acc
}

// 方案 B：菜单配置了 routeComponent 且能解析到前端组件时才由动态路由承接（不再要求 href 在静态路由表里）；
// 组件路径写错/缺失的菜单会在这里被过滤掉，避免侧栏点进去落 404
function hasDynamicRoute(menu) {
  const comp = menu && menu.routeComponent && String(menu.routeComponent).trim()
  return !!(comp && resolveView(comp))
}

function filterMenuByRoutes(menus) {
  const knownPaths = collectRoutePaths(asyncRoutes)
  const walk = list => {
    const result = []
    const menus2 = list || []
    menus2.forEach(menu => {
      if (!menu) {
        return
      }
      const type = menu.menuType == null ? MENU_TYPE.MENU : Number(menu.menuType)
      if (type === MENU_TYPE.BUTTON) {
        return
      }
      if (type === MENU_TYPE.MENU) {
        if (menu.href && (knownPaths.has(normalizePath(menu.href)) || hasDynamicRoute(menu))) {
          result.push(menu)
        }
        return
      }
      const children = walk(menu.children)
      if (children.length) {
        result.push(Object.assign({}, menu, { children }))
      } else if (menu.href && (knownPaths.has(normalizePath(menu.href)) || hasDynamicRoute(menu))) {
        result.push(menu)
      }
    })
    return result
  }
  return walk(menus)
}

function addRouterInfo(arr) {
  return JSON.parse(JSON.stringify(arr || []))
}

export default {
  namespaced: true,
  state,
  mutations,
  actions
}
