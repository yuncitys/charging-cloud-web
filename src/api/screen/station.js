import { fetchSnapshot, snapshotField, pick, loadOrDemo } from './snapshot'

export { loadOrDemo }

/**
 * 电站屏取数：整屏快照 /visual/screen/station/snapshot + 实时块 /live。
 * 各函数保持原签名，内部都命中同一份快照缓存（一屏一次请求）。
 */

/** 顶部 KPI */
export function getKpi(params) {
  return snapshotField('station', 'kpi', params)
}

/** 站点健康分布：地图点位 + 右上角统计（同一个 live 快照） */
export function getStationMap(params) {
  return fetchSnapshot('station', params, 'live').then(body => {
    const points = pick(body, 'stations')
    const stats = pick(body, 'mapStats')
    return { code: 200, data: points || stats ? { points, stats } : null }
  })
}

/** 选中站点详情（枪位矩阵） */
export function getStationDetail(stationId) {
  if (!stationId) {
    return Promise.resolve({ code: 200, data: null })
  }
  return snapshotField('station', 'detail', { stationId }, 'live')
}

/** 告警与待办 */
export function getAlerts(params) {
  return snapshotField('station', 'alerts', params).then(res => {
    const items = res.data
    return { code: 200, data: items ? { items, total: items.length } : null }
  })
}

/** 站点排行 */
export function getRank(params) {
  return snapshotField('station', 'rank', params)
}

/** 24h 功率 / 收入走势 */
export function getTrend(params) {
  return snapshotField('station', 'trend', params)
}

/** 枪状态时长占比 + 零收入站点 + 故障构成 */
export function getDuty(params) {
  return snapshotField('station', 'duty', params)
}
