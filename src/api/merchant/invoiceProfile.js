import request from '@/utils/request'

// ---------------- 商户开票档案 ----------------

export function page(data) {
  return request({
    url: '/api/web/merchantInvoiceProfile/page',
    method: 'post',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
    },
    transformRequest: [
      function(data) {
        var ret = ''
        for (var it in data) {
          ret += encodeURIComponent(it) + '=' + encodeURIComponent(data[it]) + '&'
        }
        return ret.substring(0, ret.lastIndexOf('&'))
      }
    ],
    data
  })
}

export function getByMerchant(merchantId) {
  return request({
    url: '/api/web/merchantInvoiceProfile/info/' + merchantId,
    method: 'get'
  })
}

export function prefill(merchantId) {
  return request({
    url: '/api/web/merchantInvoiceProfile/prefill/' + merchantId,
    method: 'get'
  })
}

export function save(data, remark) {
  return request({
    url: '/api/web/merchantInvoiceProfile/save' + (remark ? '?remark=' + encodeURIComponent(remark) : ''),
    method: 'post',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    data
  })
}

export function pendingCount() {
  return request({ url: '/api/web/merchantInvoiceProfile/pendingCount', method: 'get' })
}

export function auditBatch(ids, pass, remark) {
  return request({
    url: '/api/web/merchantInvoiceProfile/auditBatch',
    method: 'post',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    data: { ids: ids, pass: pass, remark: remark }
  })
}

export function batchSubmit(ids) {
  return request({
    url: '/api/web/merchantInvoiceProfile/batchSubmit',
    method: 'post',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    data: { ids: ids }
  })
}

export function submit(id) {
  return request({
    url: '/api/web/merchantInvoiceProfile/submit/' + id,
    method: 'post'
  })
}

export function audit(id, pass, remark) {
  return request({
    url: '/api/web/merchantInvoiceProfile/audit',
    method: 'post',
    params: { id, pass, remark }
  })
}

export function toggle(id, enable) {
  return request({
    url: '/api/web/merchantInvoiceProfile/toggle',
    method: 'post',
    params: { id, enable }
  })
}

export function logList(profileId) {
  return request({
    url: '/api/web/merchantInvoiceProfile/log/' + profileId,
    method: 'get'
  })
}

// ---------------- 开票渠道 ----------------

export function channelPage(data) {
  return request({
    url: '/api/web/invoiceChannel/page',
    method: 'post',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
    },
    transformRequest: [
      function(data) {
        var ret = ''
        for (var it in data) {
          ret += encodeURIComponent(it) + '=' + encodeURIComponent(data[it]) + '&'
        }
        return ret.substring(0, ret.lastIndexOf('&'))
      }
    ],
    data
  })
}

export function channelList() {
  return request({
    url: '/api/web/invoiceChannel/list',
    method: 'get'
  })
}

export function channelInfo(id) {
  return request({
    url: '/api/web/invoiceChannel/info/' + id,
    method: 'get'
  })
}

export function channelSave(data, credential, credentialMask) {
  const params = {}
  if (credential) params.credential = credential
  if (credentialMask) params.credentialMask = credentialMask
  return request({
    url: '/api/web/invoiceChannel/save',
    method: 'post',
    params,
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    data
  })
}

export function channelReencrypt() {
  return request({
    url: '/api/web/invoiceChannel/reencrypt',
    method: 'post'
  })
}

export function channelCheck(id) {
  return request({
    url: '/api/web/invoiceChannel/check/' + id,
    method: 'post'
  })
}

export function channelToggle(id, enable) {
  return request({
    url: '/api/web/invoiceChannel/toggle',
    method: 'post',
    params: { id, enable }
  })
}

// ---------------- 税率字典 ----------------

export function taxPolicyList(taxpayerType, feeType) {
  return request({
    url: '/api/web/invoiceTaxPolicy/list',
    method: 'get',
    params: { taxpayerType, feeType }
  })
}
