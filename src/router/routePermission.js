import pathToRegexp from 'path-to-regexp'
import { MENU_TYPE } from '@/views/permission/constants/menuType'
import { SCREEN_PERM_PATHS, OVERVIEW_PERM } from '@/views/screen/screens'

const PUBLIC_PATHS = new Set(['/dashboard', '/404', '/401', '/permission/setPwd', '/message/list'])
const patternCache = new Map()

/** 按钮权限 → 独立 hidden 路由（无菜单 href，靠按钮授权访问） */
const BUTTON_GATED_PATHS = {
  [OVERVIEW_PERM]: ['/largeScreen'],
  // 每个屏一个权限点，可单独授予
  ...Object.keys(SCREEN_PERM_PATHS).reduce((acc, perm) => {
    acc[perm] = [SCREEN_PERM_PATHS[perm]]
    return acc
  }, {})
}

export function normalizePath(path) {
  if (!path) {
    return ''
  }
  const value = String(path).trim()
  if (!value) {
    return ''
  }
  if (value.startsWith('/')) {
    return value.replace(/\/+$/, '') || '/'
  }
  return '/' + value.replace(/\/+$/, '')
}

export function resolveRoutePath(parentPath, routePath) {
  if (!routePath) {
    return normalizePath(parentPath)
  }
  if (String(routePath).startsWith('/')) {
    return normalizePath(routePath)
  }
  const base = normalizePath(parentPath)
  if (base === '/') {
    return normalizePath('/' + routePath)
  }
  return normalizePath(base + '/' + routePath)
}

export function collectAllowedHrefs(authorizationList) {
  const hrefs = new Set(PUBLIC_PATHS)
  if (!Array.isArray(authorizationList)) {
    return hrefs
  }
  authorizationList.forEach(item => {
    if (!item) {
      return
    }
    const menuType = item.menuType == null ? MENU_TYPE.MENU : Number(item.menuType)
    if (menuType === MENU_TYPE.MENU && item.href) {
      hrefs.add(normalizePath(item.href))
      return
    }
    if (menuType === MENU_TYPE.BUTTON && item.perms) {
      const perm = String(item.perms).trim()
      const gatedPath = BUTTON_GATED_PATHS[perm]
      if (gatedPath) {
        const paths = Array.isArray(gatedPath) ? gatedPath : [gatedPath]
        paths.forEach(p => hrefs.add(normalizePath(p)))
      }
    }
  })
  return hrefs
}

/**
 * authFollow / activeMenu 归一化成路径数组。
 * 方案 B 起支持数组（拆页后一个详情页可能跟随多个模块入口，如单车站点/汽车站点），
 * 命中任一已授权路径即可。
 */
export function toFollowPaths(value) {
  if (!value) {
    return []
  }
  const list = Array.isArray(value) ? value : [value]
  return list.map(normalizePath).filter(Boolean)
}

/**
 * 解析「跟随父页」候选路径。
 * 方案 B 拆页后，一个详情页可能有多条模块入口（单车站点/汽车站点）；
 * 若 meta.authFollowBy 配置了按 query 取映射（如 ruleId=1 → 单车站点），优先精确命中，
 * 否则退回 meta.authFollow / activeMenu（可为数组）。
 */
export function resolveFollowPaths(meta, route) {
  if (!meta) {
    return []
  }
  const basePaths = toFollowPaths(meta.authFollow || meta.activeMenu)
  const by = meta.authFollowBy
  if (by && by.map && route && route.query && by.query) {
    const raw = route.query[by.query]
    const value = Array.isArray(raw) ? raw[0] : raw
    if (value != null && by.map[String(value)]) {
      const mapped = normalizePath(by.map[String(value)])
      // 映射命中的路径排最前，但仍保留 authFollow 候选做兜底：
      // 映射的页面不在当前账号授权集合时（如仅有刷卡订单权限），pickFollowPath/Breadcrumb 会回退到已授权项
      return [mapped].concat(basePaths.filter(path => path !== mapped))
    }
  }
  return basePaths
}

/**
 * 从 meta 里取一个可用的跟随路径：优先取在当前可访问集合里的那个，否则取第一个。
 * 供 Sidebar 高亮 / topSidebar 选中 / 详情页返回等场景使用。
 */
export function pickFollowPath(meta, allowedHrefs, route) {
  if (!meta) {
    return ''
  }
  const paths = resolveFollowPaths(meta, route)
  if (!paths.length) {
    return ''
  }
  if (allowedHrefs) {
    const has = typeof allowedHrefs.has === 'function'
      ? p => allowedHrefs.has(p)
      : p => Array.isArray(allowedHrefs) && allowedHrefs.indexOf(p) >= 0
    const hit = paths.find(has)
    if (hit) {
      return hit
    }
  }
  return paths[0]
}

/**
 * hidden 路由是否可访问。
 * meta.authFollow：详情/编辑页无菜单 href 时，跟随父列表页的 href 授权（支持字符串或数组）；
 * 同一字段也供 Breadcrumb 拼父级菜单链（见 components/Breadcrumb）。
 */
function isHiddenRouteAllowed(route, fullPath, allowedHrefs, moduleHasAccess) {
  // 过滤静态路由阶段拿不到当前 query，这里只按 authFollow（字符串或数组）判定；
  // authFollowBy 仅用于运行时的面包屑/高亮精确跟随，不参与授权判定。
  if (route.meta && route.meta.authFollow) {
    return toFollowPaths(route.meta.authFollow).some(path => allowedHrefs.has(path))
  }
  return moduleHasAccess
}

function filterLayoutChildren(children, allowedHrefs, parentPath) {
  const resolvedChildren = (children || []).map(child => ({
    route: child,
    fullPath: resolveRoutePath(parentPath, child.path)
  }))

  const moduleHasAccess = resolvedChildren.some(({ route, fullPath }) => {
    return !route.hidden && allowedHrefs.has(fullPath)
  })

  const filtered = []
  resolvedChildren.forEach(({ route, fullPath }) => {
    if (route.children && route.children.length) {
      const nested = filterRoutesByHref(route.children, allowedHrefs, fullPath)
      if (nested.length) {
        filtered.push(Object.assign({}, route, { children: nested }))
      }
      return
    }
    if (route.hidden) {
      if (isHiddenRouteAllowed(route, fullPath, allowedHrefs, moduleHasAccess)) {
        filtered.push(route)
      }
      return
    }
    if (allowedHrefs.has(fullPath)) {
      filtered.push(route)
    }
  })
  return filtered
}

export function filterRoutesByHref(routes, allowedHrefs, parentPath = '') {
  if (!Array.isArray(routes)) {
    return []
  }

  const result = []
  routes.forEach(route => {
    const fullPath = resolveRoutePath(parentPath, route.path)

    if (route.children && route.children.length) {
      const children = filterLayoutChildren(route.children, allowedHrefs, fullPath)
      if (children.length) {
        result.push(Object.assign({}, route, { children }))
      }
      return
    }

    if (route.hidden) {
      if (isHiddenRouteAllowed(route, fullPath, allowedHrefs, false)) {
        result.push(route)
      }
      return
    }

    if (allowedHrefs.has(fullPath)) {
      result.push(route)
    }
  })

  return result
}

export function collectRoutePaths(routes, parentPath = '', paths = new Set()) {
  if (!Array.isArray(routes)) {
    return paths
  }
  routes.forEach(route => {
    if (!route || !route.path || route.path === '*') {
      return
    }
    const fullPath = resolveRoutePath(parentPath, route.path)
    paths.add(fullPath)
    if (route.children && route.children.length) {
      collectRoutePaths(route.children, fullPath, paths)
    }
  })
  return paths
}

export function buildAccessiblePaths(authorizationList, filteredRoutes) {
  const hrefs = collectAllowedHrefs(authorizationList)
  collectRoutePaths(filteredRoutes).forEach(path => hrefs.add(path))
  return hrefs
}

function getPatternRegexp(pattern) {
  const key = normalizePath(pattern)
  if (!key || (!key.includes(':') && !key.includes('*'))) {
    return null
  }
  if (patternCache.has(key)) {
    return patternCache.get(key)
  }
  try {
    const re = pathToRegexp(key, [], { end: true })
    patternCache.set(key, re)
    return re
  } catch (e) {
    patternCache.set(key, null)
    return null
  }
}

/**
 * 当前 path 是否在可访问集合中。
 * 支持动态路由：集合里是 /netWorkDot/setting/:id，实际访问 /netWorkDot/setting/123 也应放行。
 */
export function isPathAllowed(path, allowedHrefs) {
  const normalized = normalizePath(path)
  if (PUBLIC_PATHS.has(normalized)) {
    return true
  }
  if (!allowedHrefs || !allowedHrefs.size) {
    return true
  }
  if (allowedHrefs.has(normalized)) {
    return true
  }
  for (const pattern of allowedHrefs) {
    const re = getPatternRegexp(pattern)
    if (re && re.test(normalized)) {
      return true
    }
  }
  return false
}

/**
 * 路由导航是否放行：先按实际 path，再按 matched 记录上的模式 path（如 /xxx/:id）。
 */
export function isRouteAllowed(route, allowedHrefs) {
  if (!route) {
    return false
  }
  if (isPathAllowed(route.path, allowedHrefs)) {
    return true
  }
  const matched = route.matched || []
  for (let i = matched.length - 1; i >= 0; i--) {
    const recordPath = matched[i] && matched[i].path
    if (recordPath && allowedHrefs && allowedHrefs.has(normalizePath(recordPath))) {
      return true
    }
  }
  return false
}
