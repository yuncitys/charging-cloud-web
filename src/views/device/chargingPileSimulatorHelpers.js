// 虚拟桩模拟器纯函数工具：便于单测与复用（不依赖 Vue 实例）

export const YKC_COMMAND_NAMES = Object.freeze({
  '01': '登录认证',
  '02': '登录认证应答',
  '03': '心跳',
  '04': '心跳应答',
  '05': '计费模型校验',
  '06': '计费模型校验应答',
  '09': '计费模型请求',
  '0A': '计费模型应答',
  '12': '读取实时监测数据',
  '13': '实时监测数据',
  '15': '充电握手',
  '17': '参数配置',
  '19': '充电结束',
  '23': 'BMS需求/充电机输出',
  '25': 'BMS信息',
  '33': '远程启机应答',
  '34': '远程启机',
  '35': '远程停机应答',
  '36': '远程停机',
  '3B': '交易记录',
  '40': '交易记录确认',
  '55': '对时设置应答',
  '56': '对时设置',
  '57': '计费模型设置应答',
  '58': '计费模型设置',
  'F0': '设置二维码',
  'F1': '设置二维码应答',
  '92': '远程重启',
  '93': '远程升级应答'
})

/**
 * 按枪数重建枪列表，保留同枪号旧状态（设备类型切换后使用）
 * @param {number} count 枪数
 * @param {Array} existingGuns 当前枪列表
 * @param {boolean} markNewDirty 新枪是否标记为待同步
 */
export function buildGunsByCount(count, existingGuns, markNewDirty = true) {
  const existingMap = {}
  if (Array.isArray(existingGuns)) {
    existingGuns.forEach(gun => {
      if (gun && gun.gunNumber !== undefined && gun.gunNumber !== null) {
        existingMap[Number(gun.gunNumber)] = gun
      }
    })
  }
  const safeCount = Number(count) > 0 ? Number(count) : 2
  const nextGuns = []
  for (let n = 1; n <= safeCount; n++) {
    const old = existingMap[n]
    nextGuns.push({
      gunNumber: n,
      gunName: (old && old.gunName) || '',
      status: old ? old.status : 0,
      loading: false,
      dirty: old ? !!old.dirty : markNewDirty
    })
  }
  return nextGuns
}

/**
 * 合并服务端返回的枪列表与本地枪状态：本地 dirty 状态优先，越界/删除的枪按服务端结果裁剪
 * @returns {Array|null} 服务端列表为空时返回 null，交由调用方保留默认枪
 */
export function mergeGunList(incomingList, existingGuns) {
  const incoming = Array.isArray(incomingList) ? incomingList : []
  const gunMap = {}
  incoming.forEach(item => {
    if (item && item.gunNumber !== undefined && item.gunNumber !== null) {
      gunMap[Number(item.gunNumber)] = item
    }
  })
  const existingMap = {}
  if (Array.isArray(existingGuns)) {
    existingGuns.forEach(gun => {
      if (gun && gun.gunNumber !== undefined && gun.gunNumber !== null) {
        existingMap[Number(gun.gunNumber)] = gun
      }
    })
  }
  const numbers = Object.keys(gunMap).map(n => Number(n)).sort((a, b) => a - b)
  if (!numbers.length) {
    return null
  }
  return numbers.map(n => {
    const item = gunMap[n]
    const old = existingMap[n]
    return {
      gunNumber: n,
      gunName: item.gunName || (old && old.gunName) || '',
      status: old && old.dirty ? old.status : (item.status === undefined || item.status === null ? 0 : item.status),
      loading: old && old.loading ? old.loading : false,
      dirty: old && old.dirty ? old.dirty : false
    }
  })
}

/**
 * 从交互日志条目解析云快充指令码与中文名称
 */
export function parseYkcCommand(item) {
  if (!item) {
    return { code: '', name: '' }
  }
  let code = ''
  const content = String(item.commandContent || '').trim()
  if (Number(item.type) === 1) {
    const hex = content.replace(/\s/g, '')
    if (hex.length >= 12 && /^[0-9a-fA-F]+$/.test(hex)) {
      code = hex.substr(10, 2).toUpperCase()
    }
  } else if (Number(item.type) === 0) {
    try {
      const data = JSON.parse(content)
      if (data && data.command) {
        code = String(data.command).toUpperCase()
      }
    } catch (e) {
      // 非 JSON 设备端日志不解码指令
    }
  }
  return {
    code,
    name: YKC_COMMAND_NAMES[code] || (code ? ('指令 0x' + code) : '')
  }
}

export function safePretty(value) {
  try {
    if (typeof value === 'string') {
      return JSON.stringify(JSON.parse(value), null, 2)
    }
    return JSON.stringify(value, null, 2)
  } catch (e) {
    return String(value)
  }
}

/**
 * 安全解析命令备注，避免空值或非法 JSON 打断日志渲染
 */
export function parseRemarksText(remarks) {
  if (remarks === null || remarks === undefined) {
    return { name: '', text: '' }
  }
  if (typeof remarks === 'object') {
    return { name: '', text: safePretty(remarks) }
  }
  const text = String(remarks)
  if (text.indexOf('端口状态返回') > -1) {
    const payload = text.replace('端口状态返回:', '').replace('端口状态返回：', '').replace(/\\|\//g, '')
    try {
      const parsed = JSON.parse(payload)
      return { name: '端口状态返回', text: safePretty(parsed) }
    } catch (e) {
      return { name: '', text }
    }
  }
  return { name: '', text }
}

export function filterLogs(logs, filters = {}) {
  const list = Array.isArray(logs) ? logs : []
  const direction = filters.direction || 'all'
  const command = filters.command ? String(filters.command).toUpperCase() : ''
  const keyword = filters.keyword ? String(filters.keyword).trim().toLowerCase() : ''
  return list.filter(item => {
    if (!item) {
      return false
    }
    if (direction === 'server' && Number(item.type) !== 1) {
      return false
    }
    if (direction === 'device' && Number(item.type) !== 0) {
      return false
    }
    if (command && String(item.commandCode || '').toUpperCase() !== command) {
      return false
    }
    if (keyword) {
      const haystack = [
        item.commandContent,
        item.remarksText,
        item.remarksName,
        item.commandName,
        item.commandCode
      ].filter(Boolean).join(' ').toLowerCase()
      if (haystack.indexOf(keyword) === -1) {
        return false
      }
    }
    return true
  })
}

export function formatLogLine(item) {
  if (!item) {
    return ''
  }
  const side = Number(item.type) === 1 ? '服务器端' : '设备端'
  const cmd = item.commandName ? `[${item.commandName}] ` : ''
  const remarks = item.remarksName ? `${item.remarksName}: ${item.remarksText}` : (item.remarksText || '')
  return `[${item.createTime || ''}] ${side} ${cmd}${item.commandContent || ''} ${remarks}`.trim()
}
