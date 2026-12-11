import request from '@/utils/request'

const BASE = '/api/web/platformInvoice'

// ---------------- 开票主体 ----------------

/** 当前生效主体（返回 { config, channel }，渠道取「开票渠道配置」） */
export function getActiveConfig() {
  return request({ url: `${BASE}/config/active`, method: 'get' })
}

/** 可选开票渠道（与商户开票档案共用的平台级渠道，凭据已脱敏） */
export function configChannels() {
  return request({ url: `${BASE}/config/channels`, method: 'get' })
}

/**
 * 保存主体（渠道用 channelId 引用「开票渠道配置」，不再传凭据）
 * @param {Object} data 主体配置
 */
export function saveConfig(data) {
  return request({
    url: `${BASE}/config/save`,
    method: 'post',
    data
  })
}

// ---------------- 批次 ----------------

/**
 * 生成/预演批次
 * @param {String} month yyyy-MM，可空
 * @param {Boolean} dryRun true=只预演
 * @param {Array<Number>} merchantIds 限定商户，可空
 */
export function generateBatch(month, dryRun, merchantIds) {
  return request({
    url: `${BASE}/batch/generate`,
    method: 'post',
    params: {
      month,
      dryRun: !!dryRun,
      merchantIds: merchantIds && merchantIds.length ? merchantIds.join(',') : undefined
    }
  })
}

/** 未就绪清单 */
export function readyList(month) {
  return request({ url: `${BASE}/ready/list`, method: 'get', params: { month }})
}

/** 月度概览 */
export function batchSummary(month) {
  return request({ url: `${BASE}/batch/summary`, method: 'get', params: { month }})
}

/** 批次分页 */
export function batchPage(params) {
  return request({ url: `${BASE}/batch/page`, method: 'get', params })
}

/** 调整应开票金额（正负）；adjustFeeType: undefined-自动 / 0-按比例 / 1-电费 / 2-服务费 / 3-通道费 */
export function adjustBatch(batchId, amount, reason, adjustFeeType) {
  return request({
    url: `${BASE}/batch/adjust`,
    method: 'post',
    params: { batchId, amount, reason, adjustFeeType }
  })
}

/** 批次全量操作审计（ADJUST/ISSUE/RETRY/RED） */
export function auditLogs(batchId) {
  return request({ url: `${BASE}/batch/auditLogs`, method: 'get', params: { batchId }})
}

/** 发票操作审计 */
export function recordAuditLogs(recordId) {
  return request({ url: `${BASE}/record/auditLogs`, method: 'get', params: { recordId }})
}

/** 批次调整金额审计记录 */
export function adjustLogs(batchId) {
  return request({ url: `${BASE}/batch/adjustLogs`, method: 'get', params: { batchId }})
}

/** 作废批次 */
export function voidBatch(batchId) {
  return request({ url: `${BASE}/batch/void`, method: 'post', params: { batchId }})
}

// ---------------- 记录 ----------------

/**
 * 确认账单 / 提出异议（与商户端同源；平台角色代确认需传 merchantId）
 * @param {Number} batchId 账单ID
 * @param {Boolean} pass true=确认无误 false=有异议
 * @param {String} remark 异议说明（pass=false 必填）
 * @param {Number} merchantId 账单所属商户（平台账号代确认必传）
 */
export function confirmBatch(batchId, pass, remark, merchantId) {
  return request({
    url: `${BASE}/batch/confirm`,
    method: 'post',
    params: { batchId, pass, remark, merchantId }
  })
}

/** 提交开票（批次ID数组） */
export function issueBatches(batchIds) {
  return request({ url: `${BASE}/record/issue`, method: 'post', data: batchIds })
}

/** 失败重试（记录ID数组） */
export function retryRecords(recordIds) {
  return request({ url: `${BASE}/record/retry`, method: 'post', data: recordIds })
}

/** 冲红 */
export function redFlush(recordId, amount, reason) {
  return request({
    url: `${BASE}/record/red`,
    method: 'post',
    params: { recordId, amount, reason }
  })
}

/** 记录分页 */
export function recordPage(params) {
  return request({ url: `${BASE}/record/page`, method: 'get', params })
}

/** 记录详情（含明细） */
export function recordDetail(recordId) {
  return request({ url: `${BASE}/record/detail`, method: 'get', params: { recordId }})
}

// ---------------- 商户收票资料 ----------------

export function merchantInfoPage(params) {
  return request({ url: `${BASE}/merchantInfo/page`, method: 'get', params })
}

export function auditMerchantInfo(merchantId, pass, remark) {
  return request({
    url: `${BASE}/merchantInfo/audit`,
    method: 'post',
    params: { merchantId, pass, remark }
  })
}
