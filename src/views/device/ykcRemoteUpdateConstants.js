export const YKC_REMOTE_UPDATE_PERMS = {
  list: ':device:car:ykcRemoteUpdate:list',
  send: ':device:car:ykcRemoteUpdate:send',
  record: ':device:car:ykcRemoteUpdate:record'
}

export const PILE_TYPE_OPTIONS = [
  { value: 1, label: '直流' },
  { value: 2, label: '交流' }
]

export const EXE_TYPE_OPTIONS = [
  { value: 2, label: '空闲执行' },
  { value: 1, label: '立即执行' }
]

export const SEND_STATUS_OPTIONS = [
  { value: 'SENT', label: '已下发待应答' },
  { value: 'SEND_FAIL', label: '下发失败' },
  { value: 'SUCCESS', label: '升级成功' },
  { value: 'FAIL', label: '升级失败' },
  { value: 'TIMEOUT', label: '应答超时' }
]

export const SEND_STATUS_TAG = {
  SENT: 'warning',
  SEND_FAIL: 'danger',
  SUCCESS: 'success',
  FAIL: 'danger',
  TIMEOUT: 'info'
}

export const FTP_LIMITS = {
  host: 16,
  username: 16,
  password: 16,
  path: 32
}

export function isAscii(value) {
  if (!value) {
    return true
  }
  const text = String(value)
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) > 127) {
      return false
    }
  }
  return true
}

export function asciiBytes(value) {
  if (!value) {
    return 0
  }
  return String(value).length
}
