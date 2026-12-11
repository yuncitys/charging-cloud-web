import request from '@/utils/request'

const BASE = '/api/web/visual/screen/ops'

/** 顶部 KPI（range: today|7d|30d） */
export function getKpi(params) {
  return request({ url: `${BASE}/kpi`, method: 'post', silent: true, data: params || {}})
}

/** 故障站点分布（点位：按故障枪数决定点大小） */
export function getStationMap(params) {
  return request({ url: `${BASE}/map`, method: 'post', silent: true, data: params || {}})
}

/** 告警实时流 */
export function getAlerts(params) {
  return request({ url: `${BASE}/alerts`, method: 'post', silent: true, data: params || {}})
}

/** 工单流转看板 */
export function getTickets(params) {
  return request({ url: `${BASE}/tickets`, method: 'post', silent: true, data: params || {}})
}

/** 超时 / 高风险工单 */
export function getSla(params) {
  return request({ url: `${BASE}/sla`, method: 'post', silent: true, data: params || {}})
}

/** 告警类型分布 + 24h 告警量 */
export function getAlarmStat(params) {
  return request({ url: `${BASE}/alarmStat`, method: 'post', silent: true, data: params || {}})
}

/** 故障影响面（订单/电量/损失 + 近 7 日） */
export function getImpact(params) {
  return request({ url: `${BASE}/impact`, method: 'post', silent: true, data: params || {}})
}

export function loadOrDemo(task, demo) {
  return task()
    .then(res => {
      const payload = res && res.code === 200 ? res.data : null
      return payload ? { data: payload, demo: false } : { data: demo, demo: true }
    })
    .catch(() => ({ data: demo, demo: true }))
}
