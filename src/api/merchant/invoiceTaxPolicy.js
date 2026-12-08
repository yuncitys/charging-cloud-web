import request from '@/utils/request'

/** 开票税率字典（t_invoice_tax_policy） */

export function page(params) {
  return request({ url: '/api/web/invoiceTaxPolicy/page', method: 'get', params: params })
}

export function list(taxpayerType, feeType) {
  return request({
    url: '/api/web/invoiceTaxPolicy/list',
    method: 'get',
    params: { taxpayerType: taxpayerType, feeType: feeType }
  })
}

export function save(data) {
  return request({
    url: '/api/web/invoiceTaxPolicy/save',
    method: 'post',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    data: data
  })
}

export function toggle(id, enable) {
  return request({
    url: '/api/web/invoiceTaxPolicy/toggle',
    method: 'post',
    params: { id: id, enable: enable }
  })
}
