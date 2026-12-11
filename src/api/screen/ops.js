import { fetchSnapshot, snapshotField, pick, loadOrDemo } from './snapshot'

export { loadOrDemo }

/** 运维屏取数：/visual/screen/ops/snapshot，一屏一次 */
export function getKpi(params) {
  return snapshotField('ops', 'kpi', params)
}

/** 故障站点分布（点位 + 统计） */
export function getStationMap(params) {
  return fetchSnapshot('ops', params).then(body => {
    const points = pick(body, 'stations')
    const stats = pick(body, 'mapStats')
    return { code: 200, data: points || stats ? { points, stats } : null }
  })
}

export function getAlerts(params) {
  return snapshotField('ops', 'alerts', params).then(res => {
    const items = res.data
    return { code: 200, data: items ? { items, total: items.length } : null }
  })
}

export function getTickets(params) {
  return snapshotField('ops', 'tickets', params).then(res => {
    const columns = res.data
    return { code: 200, data: columns ? { columns } : null }
  })
}

export function getSla(params) {
  return snapshotField('ops', 'sla', params).then(res => {
    const rows = res.data
    return { code: 200, data: rows ? { rows } : null }
  })
}

export function getAlarmStat(params) {
  return snapshotField('ops', 'alarmStat', params)
}

export function getImpact(params) {
  return snapshotField('ops', 'impact', params)
}
