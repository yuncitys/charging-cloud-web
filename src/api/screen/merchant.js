import { snapshotField, loadOrDemo } from './snapshot'

export { loadOrDemo }

/** 商户屏取数：/visual/screen/merchant/snapshot，一屏一次 */
export function getKpi(params) {
  return snapshotField('merchant', 'kpi', params)
}

export function getRank(params) {
  return snapshotField('merchant', 'rank', params)
}

export function getTrend(params) {
  return snapshotField('merchant', 'trend', params)
}

export function getTodo(params) {
  return snapshotField('merchant', 'todo', params)
}

export function getComposition(params) {
  return snapshotField('merchant', 'composition', params)
}

export function getMarketing(params) {
  return snapshotField('merchant', 'marketing', params)
}
