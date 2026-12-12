import { snapshotField, loadOrDemo } from './snapshot'

export { loadOrDemo }

/** 商户屏取数：/visual/screen/merchant/snapshot，一屏一次（平台视角，跨商户） */
export function getKpi(params) {
  return snapshotField('merchant', 'kpi', params)
}

export function getRank(params) {
  return snapshotField('merchant', 'rank', params)
}

export function getTrend(params) {
  return snapshotField('merchant', 'trend', params)
}

export function getComposition(params) {
  return snapshotField('merchant', 'composition', params)
}

export function getUsers(params) {
  return snapshotField('merchant', 'users', params)
}

export function getMarketing(params) {
  return snapshotField('merchant', 'marketing', params)
}

export function getHealth(params) {
  return snapshotField('merchant', 'health', params)
}
