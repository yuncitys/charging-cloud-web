/**
 * 方案 B：菜单驱动动态路由。
 *
 * 后端菜单（授权菜单平铺列表 / 导航树）里带 routeComponent + routeMeta 的页面行，
 * 前端按菜单数据动态生成路由：path 取 href，meta = { title, icon, ...routeMeta }，
 * 同一组件可以被多条菜单入口复用（如「单车站点」「汽车站点」都指向 netWorkDot/netWorkDotList）。
 *
 * 与静态 asyncRoutes 的关系：静态路由继续承接未迁移的页面；动态路由按 path 合并覆盖同名静态路由。
 */
import { buildLayoutRoutes } from './buildRoutes'
import { normalizePath, resolveRoutePath } from './routePermission'

/** routeMeta 后端存 JSON 字符串；非法/空值一律当无附加 meta */
export function parseRouteMeta(rawMeta) {
  if (!rawMeta) {
    return {}
  }
  if (typeof rawMeta === 'object' && !Array.isArray(rawMeta)) {
    return Object.assign({}, rawMeta)
  }
  const text = String(rawMeta).trim()
  if (!text) {
    return {}
  }
  try {
    const parsed = JSON.parse(text)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed
    }
  } catch (e) {
    // 忽略脏数据，退回默认 meta
  }
  return {}
}

function isPageMenu(menu) {
  return !!menu && Number(menu.menuType) === 1
}

/** 从平铺菜单里挑出配置了 routeComponent 且解析到组件的页面，产出扁平页面表 */
export function collectDynamicPages(menuList, resolveView) {
  const pages = []
  ;(menuList || []).forEach(menu => {
    if (!isPageMenu(menu)) {
      return
    }
    const href = normalizePath(menu.href)
    const routeComponent = String(menu.routeComponent || '').trim()
    if (!href || !routeComponent) {
      return
    }
    const component = typeof resolveView === 'function' ? resolveView(routeComponent) : null
    if (!component) {
      return
    }
    const meta = Object.assign(
      { title: menu.title, icon: menu.icon },
      parseRouteMeta(menu.routeMeta)
    )
    pages.push({
      path: href,
      component,
      name: 'menu-' + menu.id,
      meta
    })
  })
  return pages
}

/** 生成 Layout 包裹后的动态路由（复用 buildLayoutRoutes，按 URL 第一段归组） */
export function buildDynamicRoutes(menuList, resolveView) {
  const pages = collectDynamicPages(menuList, resolveView)
  if (!pages.length) {
    return []
  }
  return buildLayoutRoutes(pages)
}

/**
 * 把动态路由合并进静态路由结果：父路径（URL 第一段）相同的合并 children；
 * 同一 path 的动态 child 覆盖静态 child；动态引入的新 URL 前缀则新增一个 Layout 分组。
 */
export function mergeLayoutRoutes(staticRoutes, dynamicRoutes) {
  const result = (staticRoutes || []).map(route => Object.assign({}, route, {
    children: Array.isArray(route.children) ? route.children.slice() : route.children
  }))

  ;(dynamicRoutes || []).forEach(dyn => {
    if (!dyn || !dyn.path) {
      return
    }
    const idx = result.findIndex(route => normalizePath(route.path) === normalizePath(dyn.path))
    if (idx < 0) {
      result.push(dyn)
      return
    }
    const existing = result[idx]
    const children = (existing.children || []).slice()
    ;(dyn.children || []).forEach(child => {
      const fullPath = normalizePath(resolveRoutePath(dyn.path, child.path))
      const dupIdx = children.findIndex(item =>
        normalizePath(resolveRoutePath(existing.path, item.path)) === fullPath
      )
      if (dupIdx >= 0) {
        children.splice(dupIdx, 1)
      }
      children.push(child)
    })
    const next = Object.assign({}, existing, { children })
    // 合并后原有 Layout redirect 可能指向已被过滤/删除的旧子页（如拆页后的 /netWorkDot/netWorkDotList），
    // 失效时改指向合并后的首个非 hidden 子路由
    if (next.redirect) {
      const fullPaths = children.map(item => normalizePath(resolveRoutePath(existing.path, item.path)))
      if (fullPaths.indexOf(normalizePath(next.redirect)) < 0) {
        const firstVisible = children.find(item => !item.hidden)
        next.redirect = firstVisible
          ? normalizePath(resolveRoutePath(existing.path, firstVisible.path))
          : (fullPaths[0] || next.redirect)
      }
    }
    result[idx] = next
  })

  return result
}
