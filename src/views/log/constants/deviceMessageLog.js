export const PERMS = {
  page: ':sys:deviceMessageLog:page',
  export: ':sys:deviceMessageLog:export',
  debug: ':sys:deviceMessageLog:debug'
}

export const PROTOCOL_OPTIONS = [
  { value: 'YKC_CAR_TCP', label: '云快充汽车桩(TCP)' },
  { value: 'WJ_BIKE_TCP', label: '蔚嘉单车桩(TCP)' },
  { value: 'WJ_CAR_TCP', label: '蔚嘉汽车桩(TCP)' },
  { value: 'WM_CAR_TCP', label: '万马汽车桩(TCP)' },
  { value: 'WJ_BIKE_MQTT', label: '蔚嘉单车(MQTT)' },
  { value: 'HHXG_BIKE_MQTT', label: '骑行侠/单车(MQTT)' },
  { value: 'JRP_BIKE_MQTT', label: '杰尔普单车(MQTT)' },
  { value: 'YCZC_CAR_OCPP', label: '云创OCPP' }
]

export const PROTOCOL_LABELS = PROTOCOL_OPTIONS.reduce((map, item) => {
  map[item.value] = item.label
  return map
}, {})

export const DIRECTION_OPTIONS = [
  { value: 1, label: '上报' },
  { value: 2, label: '下发' }
]

export const MSG_CLASS_OPTIONS = [
  { value: 1, label: '关键' },
  { value: 2, label: '周期' },
  { value: 3, label: '异常' }
]

export const PARSE_STATUS_OPTIONS = [
  { value: 0, label: '成功' },
  { value: 1, label: '失败' }
]

export const DELIVERY_STATUS_OPTIONS = [
  { value: 0, label: '待确认' },
  { value: 1, label: '成功' },
  { value: 2, label: '失败' }
]

export function optionLabel(options, value) {
  if (value === null || value === undefined || value === '') {
    return '-'
  }
  const hit = options.find(item => Number(item.value) === Number(value))
  return hit ? hit.label : String(value)
}

export function protocolLabel(protocol) {
  if (!protocol) {
    return '-'
  }
  return PROTOCOL_LABELS[protocol] || protocol
}

export function msgClassTagType(msgClass) {
  if (Number(msgClass) === 2) return 'info'
  if (Number(msgClass) === 3) return 'danger'
  return 'success'
}

export function parseStatusTagType(status) {
  return Number(status) === 0 ? 'success' : 'danger'
}

export function deliveryStatusTagType(status) {
  if (status === null || status === undefined || status === '') return 'info'
  if (Number(status) === 2) return 'danger'
  if (Number(status) === 1) return 'success'
  return 'warning'
}

export function formatPayload(payload, encoding) {
  if (payload === null || payload === undefined || payload === '') {
    return '（无报文内容）'
  }
  if (encoding === 'HEX') {
    const hex = String(payload).replace(/\s+/g, '').toUpperCase()
    const bytes = hex.match(/.{1,2}/g) || []
    const lines = []
    for (let i = 0; i < bytes.length; i += 32) {
      lines.push(bytes.slice(i, i + 32).join(' '))
    }
    return lines.join('\n')
  }
  if (encoding === 'JSON') {
    try {
      return JSON.stringify(JSON.parse(payload), null, 2)
    } catch (e) {
      return String(payload)
    }
  }
  return String(payload)
}

export function formatSummary(summary) {
  if (!summary) {
    return '（无）'
  }
  try {
    return JSON.stringify(JSON.parse(summary), null, 2)
  } catch (e) {
    return String(summary)
  }
}
