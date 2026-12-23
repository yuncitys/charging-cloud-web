import request from '@/utils/request'

export function getProfile() {
  return request({
    url: '/api/web/ykcRemoteUpdate/profile',
    method: 'get'
  })
}

export function devicePage(params) {
  return request({
    url: '/api/web/ykcRemoteUpdate/device/page',
    method: 'get',
    params
  })
}

export function sendUpdate(data) {
  return request({
    url: '/api/web/ykcRemoteUpdate/send',
    method: 'post',
    data
  })
}

export function recordPage(params) {
  return request({
    url: '/api/web/ykcRemoteUpdate/record/page',
    method: 'get',
    params
  })
}

export function recordInfo(id) {
  return request({
    url: `/api/web/ykcRemoteUpdate/record/info/${id}`,
    method: 'get'
  })
}
