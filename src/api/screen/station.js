import request from '@/utils/request'

const BASE = '/api/web/visual/screen/station'

/** 顶部 KPI */
export function getKpi(params) {
  return request({ url: `${BASE}/kpi`, method: 'post', silent: true, data: params || {}})
}

/** 站点健康分布（地图点位） */
export function getStationMap(params) {
  return request({ url: `${BASE}/map`, method: 'post', silent: true, data: params || {}})
}

/** 选中站点详情（枪位矩阵 + 站内指标） */
export function getStationDetail(stationId) {
  return request({ url: `${BASE}/detail`, method: 'post', silent: true, data: { stationId }})
}

/** 告警与待办 */
export function getAlerts(params) {
  return request({ url: `${BASE}/alerts`, method: 'post', silent: true, data: params || {}})
}

/** 站点排行 */
export function getRank(params) {
  return request({ url: `${BASE}/rank`, method: 'post', silent: true, data: params || {}})
}

/** 24h 功率 / 收入走势 */
export function getTrend(params) {
  return request({ url: `${BASE}/trend`, method: 'post', silent: true, data: params || {}})
}

/** 枪状态时长占比 + 零收入站点 + 故障构成 */
export function getDuty(params) {
  return request({ url: `${BASE}/duty`, method: 'post', silent: true, data: params || {}})
}

/**
 * 统一取数：接口不可用时退回演示数据（大屏首次联调前也能看效果）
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
