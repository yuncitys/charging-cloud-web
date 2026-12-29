import request from '@/utils/request'

export function getMessageEvents() {
  return request({
    url: '/api/web/message/events',
    method: 'get'
  })
}

export function getMessageRoutes() {
  return request({
    url: '/api/web/message/routes',
    method: 'get'
  })
}

export function saveMessageRoute(data) {
  return request({
    url: '/api/web/message/routes',
    method: 'post',
    data
  })
}

export function getMessageTemplates(params) {
  return request({
    url: '/api/web/message/templates',
    method: 'get',
    params
  })
}

export function saveMessageTemplate(data) {
  return request({
    url: '/api/web/message/templates',
    method: 'post',
    data
  })
}

export function deleteMessageTemplate(id) {
  return request({
    url: `/api/web/message/templates/${id}`,
    method: 'delete'
  })
}

export function testMessageTemplate(id, data) {
  return request({
    url: `/api/web/message/templates/${id}/test`,
    method: 'post',
    data
  })
}

export function getSmsConfigs() {
  return request({
    url: '/api/web/message/sms-configs',
    method: 'get'
  })
}

export function saveSmsConfig(data) {
  return request({
    url: '/api/web/message/sms-configs',
    method: 'post',
    data
  })
}

export function deleteSmsConfig(id) {
  return request({
    url: `/api/web/message/sms-configs/${id}`,
    method: 'delete'
  })
}

export function getMessageLogs(params) {
  return request({
    url: '/api/web/message/logs',
    method: 'get',
    params
  })
}

export function getEmailConfigs() {
  return request({
    url: '/api/web/message/email-configs',
    method: 'get'
  })
}

export function saveEmailConfig(data) {
  return request({
    url: '/api/web/message/email-configs',
    method: 'post',
    data
  })
}

export function deleteEmailConfig(id) {
  return request({
    url: `/api/web/message/email-configs/${id}`,
    method: 'delete'
  })
}

export function getEmailRecipients(params) {
  return request({
    url: '/api/web/message/email-recipients',
    method: 'get',
    params
  })
}

export function saveEmailRecipient(data) {
  return request({
    url: '/api/web/message/email-recipients',
    method: 'post',
    data
  })
}

export function deleteEmailRecipient(id) {
  return request({
    url: `/api/web/message/email-recipients/${id}`,
    method: 'delete'
  })
}

export function getEffectiveEmailConfig() {
  return request({
    url: '/api/web/message/email-configs/effective',
    method: 'get'
  })
}

export function updateEmailConfigEnabled(id, enabled) {
  return request({
    url: `/api/web/message/email-configs/${id}/enabled`,
    method: 'post',
    params: { enabled }
  })
}

export function updateEmailRecipientEnabled(id, enabled) {
  return request({
    url: `/api/web/message/email-recipients/${id}/enabled`,
    method: 'post',
    params: { enabled }
  })
}
