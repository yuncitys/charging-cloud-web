import { snapshotField, loadOrDemo } from './snapshot'

export { loadOrDemo }

/** 财务屏取数：/visual/screen/finance/snapshot，一屏一次 */
export function getKpi(params) {
  return snapshotField('finance', 'kpi', params)
}

export function getTrend(params) {
  return snapshotField('finance', 'trend', params)
}

export function getComposition(params) {
  return snapshotField('finance', 'composition', params)
}

export function getPeriods(params) {
  return snapshotField('finance', 'periods', params)
}

export function getSplit(params) {
  return snapshotField('finance', 'split', params)
}

export function getStationProfit(params) {
  return snapshotField('finance', 'stationProfit', params)
}

export function getRisk(params) {
  return snapshotField('finance', 'risk', params)
}
