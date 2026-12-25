export function channelLabel(channels, code) {
  const hit = (channels || []).find(c => c.code === code)
  return hit ? hit.label : (code || '-')
}

export function eventLabel(events, code) {
  const hit = (events || []).find(e => e.code === code)
  return hit ? hit.label : (code || '-')
}

export function channelText(channels, value) {
  if (!value) return ''
  return String(value).split(',').filter(Boolean).map(c => channelLabel(channels, c)).join('、')
}

export function statusLabel(status) {
  if (status === 'SUCCESS') return '成功'
  if (status === 'FAILED') return '失败'
  if (status === 'SKIPPED') return '跳过'
  return status || '-'
}

export function statusTagType(status) {
  if (status === 'SUCCESS') return 'success'
  if (status === 'FAILED') return 'danger'
  if (status === 'SKIPPED') return 'warning'
  return 'info'
}
