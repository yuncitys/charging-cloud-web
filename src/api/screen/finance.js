import request from '@/utils/request'

const BASE = '/api/web/visual/screen/finance'

/** 顶部 KPI（range: today|month|30d） */
export function getKpi(params) {
  return request({ url: `${BASE}/kpi`, method: 'post', silent: true, data: params || {}})
}

/** 收入趋势（日收入 + 累计达成） */
export function getTrend(params) {
  return request({ url: `${BASE}/trend`, method: 'post', silent: true, data: params || {}})
}

/** 收入构成 + 支付渠道 */
export function getComposition(params) {
  return request({ url: `${BASE}/composition`, method: 'post', silent: true, data: params || {}})
}

/** 对账期次 / 开票 */
export function getPeriods(params) {
  return request({ url: `${BASE}/periods`, method: 'post', silent: true, data: params || {}})
}

/** 分账流向 */
export function getSplit(params) {
  return request({ url: `${BASE}/split`, method: 'post', silent: true, data: params || {}})
}

/** 站点收益与电损 */
export function getStationProfit(params) {
  return request({ url: `${BASE}/stationProfit`, method: 'post', silent: true, data: params || {}})
}

/** 退款与异常（退款待处理 + 电损率异常） */
export function getRisk(params) {
  return request({ url: `${BASE}/risk`, method: 'post', silent: true, data: params || {}})
}

export function loadOrDemo(task, demo) {
  return task()
    .then(res => {
      const payload = res && res.code === 200 ? res.data : null
      return payload ? { data: payload, demo: false } : { data: demo, demo: true }
    })
    .catch(() => ({ data: demo, demo: true }))
}
