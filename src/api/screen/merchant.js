import request from '@/utils/request'

const BASE = '/api/web/visual/screen/merchant'

/** 顶部 KPI（range: today|7d|30d） */
export function getKpi(params) {
  return request({ url: `${BASE}/kpi`, method: 'post', silent: true, data: params || {}})
}

/** 商户收入排行（type: income|energy|mom） */
export function getRank(params) {
  return request({ url: `${BASE}/rank`, method: 'post', silent: true, data: params || {}})
}

/** GMV 与活跃商户走势 */
export function getTrend(params) {
  return request({ url: `${BASE}/trend`, method: 'post', silent: true, data: params || {}})
}

/** 待对账 / 待开票 */
export function getTodo(params) {
  return request({ url: `${BASE}/todo`, method: 'post', silent: true, data: params || {}})
}

/** 结算漏斗 + 收入构成 + 支付方式 */
export function getComposition(params) {
  return request({ url: `${BASE}/composition`, method: 'post', silent: true, data: params || {}})
}

/** 营销效果 + 异常商户 */
export function getMarketing(params) {
  return request({ url: `${BASE}/marketing`, method: 'post', silent: true, data: params || {}})
}

/**
 * 统一取数：接口不可用时退回演示数据
 * 返回 { data, demo }
 */
export function loadOrDemo(task, demo) {
  return task()
    .then(res => {
      const payload = res && res.code === 200 ? res.data : null
      return payload ? { data: payload, demo: false } : { data: demo, demo: true }
    })
    .catch(() => ({ data: demo, demo: true }))
}
