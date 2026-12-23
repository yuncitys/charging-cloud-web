import request from '@/utils/request'

export function getPage(params) {
  return request({
    url: '/api/web/log/deviceMessage/page',
    method: 'get',
    params
  })
}

export function getInfo(params) {
  return request({
    url: '/api/web/log/deviceMessage/info',
    method: 'get',
    params
  })
}

export function exportLogs(params) {
  return request({
    url: '/api/web/log/deviceMessage/export',
    method: 'post',
    params
  })
}

export function saveDebug(params) {
  return request({
    url: '/api/web/log/deviceMessage/debug/save',
    method: 'post',
    params
  })
}

export function getDebugList() {
  return request({
    url: '/api/web/log/deviceMessage/debug/list',
    method: 'get'
  })
}
