import request from '@/utils/request'

const BASE = '/api/permission/tenantEntitlement'

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=UTF-8'
}

/** 产品目录（模块 + 三方服务），用于能力抽屉渲染勾选项 */
export function getEntitlementCatalog() {
  return request({
    url: `${BASE}/catalog`,
    method: 'get'
  })
}

/** 某个租户当前生效的权益快照 */
export function getTenantEntitlement(tenantId) {
  return request({
    url: `${BASE}/info`,
    method: 'get',
    params: { tenantId }
  })
}

/** 授权 / 收回（全量替换语义：提交的就是最终集合） */
export function grantTenantEntitlement(data) {
  return request({
    url: `${BASE}/grant`,
    method: 'post',
    headers: JSON_HEADERS,
    data
  })
}

/** 按订阅重算物化权益（排障用） */
export function rebuildTenantEntitlement(tenantId) {
  return request({
    url: `${BASE}/rebuild`,
    method: 'post',
    params: { tenantId }
  })
}

/** 模块包含的菜单树（含按钮），用于开通模块时展示「这个模块给到什么页面/按钮」 */
export function getModuleMenus(moduleCodes) {
  return request({
    url: `${BASE}/moduleMenus`,
    method: 'get',
    params: { moduleCodes: Array.isArray(moduleCodes) ? moduleCodes.join(',') : moduleCodes }
  })
}
