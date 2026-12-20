/**
 * db_menu.route_meta 中的商户端（uniapp）菜单配置：
 * 单入口：appPage / appTitle / appGroup / appIcon / appSort / appDesc / appPerm
 * 多入口：appEntries = [上述字段对象, ...]
 * 与 Web 动态路由 meta（如 ruleId）共存于同一个 JSON 字符串中。
 */
export const APP_META_SINGLE_FIELDS = [
  'appPage',
  'appTitle',
  'appGroup',
  'appIcon',
  'appSort',
  'appDesc',
  'appPerm'
]

const APP_ENTRY_FIELDS = APP_META_SINGLE_FIELDS.slice()
const LEGACY_APP_META_FIELDS = APP_META_SINGLE_FIELDS.concat(['appEntries'])

export function emptyAppEntry() {
  return {
    appPage: '',
    appTitle: '',
    appGroup: '',
    appIcon: '',
    appSort: '',
    appDesc: '',
    appPerm: ''
  }
}

export function emptyAppMeta() {
  return {
    appEntries: []
  }
}

function normalizeEntry(source) {
  const entry = emptyAppEntry()
  APP_ENTRY_FIELDS.forEach((key) => {
    if (source && source[key] !== undefined && source[key] !== null) {
      entry[key] = String(source[key])
    }
  })
  return entry
}

function hasEntryContent(entry) {
  return !!entry && APP_ENTRY_FIELDS.some((key) => String(entry[key] || '').trim())
}

function toJsonEntry(entry) {
  const obj = {}
  APP_ENTRY_FIELDS.forEach((key) => {
    const value = String(entry[key] || '').trim()
    if (value) {
      obj[key] = value
    }
  })
  return obj
}

export function parseAppMeta(routeMeta) {
  const meta = emptyAppMeta()
  if (!routeMeta || !String(routeMeta).trim()) {
    return meta
  }
  try {
    const parsed = JSON.parse(routeMeta)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return meta
    }
    if (Array.isArray(parsed.appEntries) && parsed.appEntries.length) {
      meta.appEntries = parsed.appEntries
        .filter((item) => item && typeof item === 'object' && !Array.isArray(item))
        .map((item) => normalizeEntry(item))
        .filter(hasEntryContent)
    } else if (hasEntryContent(parsed)) {
      meta.appEntries = [normalizeEntry(parsed)]
    }
  } catch (e) {
    // 非法 JSON 交给 routeMeta 校验提示
  }
  return meta
}

/**
 * 将表单中的小程序入口合并回 route_meta JSON：
 * - 1 个入口写单入口字段，保持与既有菜单配置一致
 * - 多个入口写 appEntries 数组
 * - 0 个入口删除所有 app* 字段
 * 保留 route_meta 中原本的 Web 路由字段（如 ruleId）。
 */
export function mergeAppMeta(routeMeta, appMeta) {
  let parsed = {}
  if (routeMeta && String(routeMeta).trim()) {
    try {
      const value = JSON.parse(routeMeta)
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        parsed = Object.assign({}, value)
      }
    } catch (e) {
      // 非法 JSON 保留原文，交给表单校验
      return routeMeta
    }
  }
  LEGACY_APP_META_FIELDS.forEach((key) => {
    delete parsed[key]
  })
  const entries = appMeta && Array.isArray(appMeta.appEntries)
    ? appMeta.appEntries.map((entry) => normalizeEntry(entry)).filter(hasEntryContent)
    : []
  if (entries.length === 1) {
    Object.assign(parsed, toJsonEntry(entries[0]))
  } else if (entries.length > 1) {
    parsed.appEntries = entries.map(toJsonEntry)
  }
  return Object.keys(parsed).length ? JSON.stringify(parsed) : ''
}
