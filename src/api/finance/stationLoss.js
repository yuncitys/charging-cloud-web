import request from '@/utils/request'

const PREFIX = '/api/web'

/* ------------------------------ 站点电损配置 ------------------------------ */
export function configPage(data) {
  return request({ url: `${PREFIX}/stationLoss/config/page`, method: 'post', data })
}

export function configDetail(stationId) {
  return request({ url: `${PREFIX}/stationLoss/config/detail`, method: 'post', params: { stationId }})
}

export function configSave(data) {
  return request({ url: `${PREFIX}/stationLoss/config/save`, method: 'post', data })
}

export function configClose(stationId, remark) {
  return request({ url: `${PREFIX}/stationLoss/config/close`, method: 'post', params: { stationId, remark }})
}

/* ------------------------------ 关口表抄表 ------------------------------ */
export function meterPage(data) {
  return request({ url: `${PREFIX}/stationLoss/meter/page`, method: 'post', data })
}

export function meterSave(data) {
  return request({ url: `${PREFIX}/stationLoss/meter/save`, method: 'post', data })
}

export function meterValidate(params) {
  return request({ url: `${PREFIX}/stationLoss/meter/validate`, method: 'post', params })
}

export function meterInvalid(id) {
  return request({ url: `${PREFIX}/stationLoss/meter/invalid`, method: 'post', params: { id }})
}

export function meterRestore(id) {
  return request({ url: `${PREFIX}/stationLoss/meter/restore`, method: 'post', params: { id }})
}

export function meterAggregate(params) {
  return request({ url: `${PREFIX}/stationLoss/meter/aggregate`, method: 'post', params })
}

export function meterImport(formData, periodKey) {
  return request({
    url: `${PREFIX}/stationLoss/meter/import`,
    method: 'post',
    params: { periodKey },
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}

/* ------------------------------ 站级电损单 ------------------------------ */
export function billPage(data) {
  return request({ url: `${PREFIX}/stationLoss/bill/page`, method: 'post', data })
}

export function billDetail(id) {
  return request({ url: `${PREFIX}/stationLoss/bill/detail`, method: 'post', params: { id }})
}

export function billPreview(params) {
  return request({ url: `${PREFIX}/stationLoss/bill/preview`, method: 'post', params })
}

export function billGenerate(data) {
  return request({ url: `${PREFIX}/stationLoss/bill/generate`, method: 'post', data })
}

export function billConfirm(params) {
  return request({ url: `${PREFIX}/stationLoss/bill/confirm`, method: 'post', params })
}

export function billWithdraw(id) {
  return request({ url: `${PREFIX}/stationLoss/bill/withdraw`, method: 'post', params: { id }})
}

export function billLock(id) {
  return request({ url: `${PREFIX}/stationLoss/bill/lock`, method: 'post', params: { id }})
}

export function billReversal(params) {
  return request({ url: `${PREFIX}/stationLoss/bill/reversal`, method: 'post', params })
}

export function billInvalid(id) {
  return request({ url: `${PREFIX}/stationLoss/bill/invalid`, method: 'post', params: { id }})
}

export function billRemark(params) {
  return request({ url: `${PREFIX}/stationLoss/bill/remark`, method: 'post', params })
}

/* ------------------------------ 对账报表 ------------------------------ */
export function reportSummary(data) {
  return request({ url: `${PREFIX}/stationLossReport/summary`, method: 'post', data })
}

export function reportPage(data) {
  return request({ url: `${PREFIX}/stationLossReport/page`, method: 'post', data })
}

export function reportTrend(data) {
  return request({ url: `${PREFIX}/stationLossReport/trend`, method: 'post', data })
}

export function reportTop(data) {
  return request({ url: `${PREFIX}/stationLossReport/top`, method: 'post', data })
}

export function reportGunDrill(params) {
  return request({ url: `${PREFIX}/stationLossReport/gunDrill`, method: 'post', params })
}

export function reportExport(data) {
  return request({
    url: `${PREFIX}/stationLossReport/export`,
    method: 'post',
    data,
    responseType: 'blob'
  })
}
