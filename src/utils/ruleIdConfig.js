/**
 * 读取 public/BaseConfig.js 的 VUE_RULE_ID_TABS：决定本部署展示哪些产品类型（ruleId）及其顺序。
 * 名称以字典 device_rule 为准，这里的 title 仅作字典未加载时的兜底。
 * 不依赖其它模块，供 dictionary.js 与 ruleIdTabs.js 共用。
 *
 * 另外叠加「租户能力」约束：登录接口下发的 enabledRuleIds 会通过 setServerRuleIds()
 * 收窄可见范围（只开单车的租户只看到电动单车 tab）；未下发或 null 时不影响行为。
 */

const DEFAULT_ITEMS = [
  { id: '1', title: '电动单车' },
  { id: '2', title: '新能源汽车' }
]

/**
 * 服务端下发的租户能力白名单；null 表示不限制（沿用静态配置）。
 *
 * 注意与后端的约定：后端 TenantEntitlement#enabledRuleIds 只会返回 null（不限制）或非空数组，
 * 不会用空数组表示「一个能力都没开」；这里把 [] 也按不限制处理，属防御性兜底。
 */
let serverRuleIds = null

/**
 * 方案 B：动态路由 meta.ruleId 锁定的车型（如单车站点路由 -> '1'）。
 * 非空时 getVisibleRuleIds / getRuleIdTabs / 默认车型 / 字典选项全部只保留这一个 ruleId，页面无需再切 tab。
 */
let routeRuleId = null

export function setRouteRuleId(id) {
  if (id === null || id === undefined) {
    routeRuleId = null
    return
  }
  const normalized = String(id).trim()
  routeRuleId = normalized || null
}

export function getRouteRuleId() {
  return routeRuleId
}

/** 宽松取 id：只接受字符串/数字，对象等脏数据丢弃（避免出现 '[object Object]' 这种 ruleId） */
function toRuleId(item) {
  if (item === null || item === undefined || typeof item === 'object') {
    return ''
  }
  return String(item).trim()
}

/**
 * 写入登录接口下发的 enabledRuleIds。
 * 后端约定：null/undefined = 不限制；数组 = 只展示这些 ruleId。
 * 空数组按「不限制」处理，避免异常数据把 tab 全藏起来。
 */
export function setServerRuleIds(ids) {
  if (!Array.isArray(ids)) {
    serverRuleIds = null
    return
  }
  const normalized = ids.map(toRuleId).filter(Boolean)
  serverRuleIds = normalized.length ? normalized : null
}

export function getServerRuleIds() {
  return serverRuleIds
}

export function hasServerRuleLimit() {
  return Array.isArray(serverRuleIds) && serverRuleIds.length > 0
}

function getBaseConfig() {
  return (typeof window !== 'undefined' && window.BaseConfig) || null
}

function normalize(list) {
  if (!Array.isArray(list)) {
    return []
  }
  const out = []
  list.forEach(raw => {
    if (raw == null || typeof raw !== 'object' || raw.visible === false) {
      return
    }
    const id = raw.id != null ? String(raw.id).trim() : ''
    if (!id || out.some(item => item.id === id)) {
      return
    }
    const title = raw.title != null ? String(raw.title).trim() : ''
    out.push({ id, title })
  })
  return out
}

/** BaseConfig 中有效配置的 ruleId 列表；未配置或配置无效时返回空数组 */
export function getConfiguredRuleIds() {
  const cfg = getBaseConfig()
  return normalize(cfg && cfg.VUE_RULE_ID_TABS)
}

/**
 * 本部署 + 本租户最终可见的 ruleId 顺序。
 *
 * 先按部署级配置收窄（BaseConfig），再用租户能力（服务端下发）收窄；
 * 两者交集为空时回退到服务端白名单，避免一个 tab 都不剩。
 */
function resolveVisibleIds() {
  const configured = getConfiguredRuleIds()
  const baseIds = (configured.length ? configured : normalize(DEFAULT_ITEMS)).map(item => item.id)
  let ids = baseIds
  if (hasServerRuleLimit()) {
    const kept = baseIds.filter(id => serverRuleIds.includes(id))
    ids = kept.length ? kept : serverRuleIds.slice()
  }
  if (routeRuleId) {
    return [routeRuleId]
  }
  return ids
}

/** 可见的 ruleId 列表（含兜底标题）；未配置时使用内置默认 */
export function getVisibleRuleIds() {
  const configured = getConfiguredRuleIds()
  const baseList = configured.length ? configured : normalize(DEFAULT_ITEMS)
  return resolveVisibleIds().map(id => {
    const hit = baseList.find(item => item.id === id)
    return { id, title: (hit && hit.title) || getFallbackRuleTitle(id) || id }
  })
}

export function getFallbackRuleTitle(id) {
  const hit = DEFAULT_ITEMS.find(item => item.id === String(id))
  return hit ? hit.title : ''
}

/**
 * 按 VUE_RULE_ID_TABS 过滤并排序 device_rule 字典选项；未配置时原样返回。
 * @param {Array<{value: string|number}>} options
 */
export function filterRuleOptions(options) {
  const list = options || []
  // 部署级配置与租户能力都没限制时原样返回（保持既有行为，不重排）
  if (!getConfiguredRuleIds().length && !hasServerRuleLimit() && !getRouteRuleId()) {
    return list
  }
  const order = resolveVisibleIds()
  return list
    .filter(item => order.includes(String(item.value)))
    .sort((a, b) => order.indexOf(String(a.value)) - order.indexOf(String(b.value)))
}
