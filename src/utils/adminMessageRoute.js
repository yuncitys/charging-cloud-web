/** 站内消息 bizType → 业务页路由 */
const BIZ_ROUTES = {
  FAULT_WORK_ORDER: id => ({ path: '/device/faultWorkOrders', query: { id }}),
  // 开票档案待审核：直接进列表并筛「待审核」
  INVOICE_PROFILE_AUDIT: () => ({ path: '/finance/merchantInvoiceProfile', query: { status: 1 }}),
  // 审核结果回执：进列表
  INVOICE_PROFILE_AUDIT_RESULT: () => ({ path: '/finance/merchantInvoiceProfile' })
}

export const ADMIN_MESSAGE_CHANGED = 'admin-message:changed'

export function adminMessageRoute(item) {
  const route = item && BIZ_ROUTES[item.bizType]
  if (!route) return null
  // 开票档案类允许 bizId=0（批量汇总）；其它类型仍要求有效 bizId
  const allowZero = item.bizType === 'INVOICE_PROFILE_AUDIT' || item.bizType === 'INVOICE_PROFILE_AUDIT_RESULT'
  if (!allowZero && !(Number(item.bizId) > 0)) return null
  if (item.bizId === null || item.bizId === undefined) return null
  return route(item.bizId)
}
