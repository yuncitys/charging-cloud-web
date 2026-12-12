import { snapshotField, loadOrDemo } from './snapshot'

export { loadOrDemo }

/** 财务屏取数：/visual/screen/finance/snapshot，一屏一次 */
export function getKpi(params) {
  return snapshotField('finance', 'kpi', params)
}

export function getRank(params) {
  return snapshotField('finance', 'rank', params)
}

export function getTrend(params) {
  return snapshotField('finance', 'trend', params)
}

export function getComposition(params) {
  return snapshotField('finance', 'composition', params)
}

export function getSplit(params) {
  return snapshotField('finance', 'split', params)
}

export function getSettlement(params) {
  return snapshotField('finance', 'settlement', params)
}

export function getCost(params) {
  return snapshotField('finance', 'cost', params)
}
