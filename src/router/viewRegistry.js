/**
 * 方案 B：菜单驱动动态路由的视图组件解析。
 *
 * db_menu.route_component 存相对 src/views 的路径（不带 .vue，如 `netWorkDot/netWorkDotList`）。
 * 运行时用 webpack 的 require.context 解析成懒加载组件：
 * 新增/拆分菜单入口（同一组件挂多条菜单）只要改菜单数据，不用改 router/modules。
 *
 * 单测环境没有 require.context，可用 registerViews 注入组件。
 */
const registry = {}
const resolveCache = new Map()
let viewContext = null

try {
  // webpack 静态依赖解析：必须直接写 require.context(...) 形式，webpack 才能收集上下文
  // eslint-disable-next-line no-undef
  viewContext = require.context('../views', true, /\.vue$/)
} catch (e) {
  // 非 webpack 环境（单测等）没有 require.context，退回 registerViews 注册表
  viewContext = null
}

function normalizeKey(component) {
  return String(component || '').trim().replace(/^\/+/, '').replace(/\.vue$/, '')
}

/** 单测 / 特殊场景注入：{ 'netWorkDot/netWorkDotList': () => import(...) } */
export function registerViews(map) {
  resolveCache.clear()
  Object.keys(map || {}).forEach(key => {
    registry[normalizeKey(key)] = map[key]
  })
}

export function resolveView(component) {
  const key = normalizeKey(component)
  if (!key) {
    return null
  }
  if (resolveCache.has(key)) {
    return resolveCache.get(key)
  }
  let resolved = null
  if (registry[key]) {
    const hit = registry[key]
    // Vue Router 3.0 的异步组件解析要求工厂返回 Promise 或调用 resolve(resolvedDef)
    resolved = typeof hit === 'function' ? hit : () => Promise.resolve(hit)
  } else if (viewContext) {
    const candidates = ['./' + key + '.vue', './' + key + '/index.vue']
    const keys = viewContext.keys()
    for (let i = 0; i < candidates.length; i++) {
      if (keys.indexOf(candidates[i]) >= 0) {
        const matched = candidates[i]
        // 必须返回 Promise：vue-router 3.0.2 的 resolveAsyncComponents 只认 thenable / { component: Promise }
        resolved = () => Promise.resolve(viewContext(matched)).then(mod => (mod && mod.default ? mod.default : mod))
        break
      }
    }
  }
  resolveCache.set(key, resolved)
  return resolved
}
