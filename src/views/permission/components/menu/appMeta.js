/**
 * db_menu.route_meta 中的商户端（uniapp）菜单配置：
 * appPage / appGroup / appIcon / appSort / appDesc / appPerm。
 * 与 Web 动态路由 meta（如 ruleId）共存于同一个 JSON 字符串中。
 */
export const APP_META_FIELDS = ['appPage', 'appGroup', 'appIcon', 'appSort', 'appDesc', 'appPerm']

export function emptyAppMeta() {
  return {
    appPage: '',
    appGroup: '',
    appIcon: '',
    appSort: '',
    appDesc: '',
    appPerm: ''
  }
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
    APP_META_FIELDS.forEach((key) => {
      if (parsed[key] !== undefined && parsed[key] !== null) {
        meta[key] = String(parsed[key])
      }
    })
  } catch (e) {
    // 非法 JSON 交给 routeMeta 校验提示
  }
  return meta
}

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
  APP_META_FIELDS.forEach((key) => {
    const value = appMeta && appMeta[key] != null ? String(appMeta[key]).trim() : ''
    if (value) {
      parsed[key] = value
    } else {
      delete parsed[key]
    }
  })
  return Object.keys(parsed).length ? JSON.stringify(parsed) : ''
}
