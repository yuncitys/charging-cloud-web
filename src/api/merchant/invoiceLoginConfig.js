import request from '@/utils/request'

/** 渠道登录授权（开票员账号 / 企业授权），对应 t_invoice_login_config */

export function page(data) {
  return request({
    url: '/api/web/invoiceLoginConfig/page',
    method: 'post',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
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

export function list() {
  return request({ url: '/api/web/invoiceLoginConfig/list', method: 'get' })
}

export function info(id) {
  return request({ url: '/api/web/invoiceLoginConfig/info/' + id, method: 'get' })
}

export function save(data) {
  return request({
    url: '/api/web/invoiceLoginConfig/save',
    method: 'post',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    data
  })
}

export function update(data) {
  return request({
    url: '/api/web/invoiceLoginConfig/update',
    method: 'put',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    data
  })
}

export function del(id) {
  return request({ url: '/api/web/invoiceLoginConfig/' + id, method: 'delete' })
}

export function channelByTaxNumber(taxNumber) {
  return request({
    url: '/api/web/invoiceLoginConfig/channel',
    method: 'get',
    params: { taxNumber: taxNumber }
  })
}

export function getMobilePhone() {
  return request({ url: '/api/web/invoiceLoginConfig/getMobilePhone', method: 'get' })
}

export function getVerificationCode(account) {
  return request({ url: '/api/web/invoiceLoginConfig/getVerificationCode/' + account, method: 'get' })
}

export function validateLogin(account, sms) {
  return request({
    url: '/api/web/invoiceLoginConfig/validateLogin',
    method: 'post',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    data: { account, sms }
  })
}

export function refresh() {
  return request({ url: '/api/web/invoiceLoginConfig/refresh', method: 'get' })
}

export function isLogin() {
  return request({ url: '/api/web/invoiceLoginConfig/isLogin', method: 'post' })
}

export function faceCode(type) {
  return request({ url: '/api/web/invoiceLoginConfig/queryFaceRecognitionCode/' + type, method: 'get' })
}

export function faceResult() {
  return request({ url: '/api/web/invoiceLoginConfig/queryFaceRecognitionResult', method: 'get' })
}
