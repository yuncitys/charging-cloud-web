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
  '1B': '错误报文上报',
  '23': 'BMS需求/充电机输出',
  '25': 'BMS信息',
  '31': '主动申请启动',
  '32': '平台确认启动',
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
  '91': '远程重启应答',
  '92': '远程重启',
  '93': '远程升级应答',
  '94': '远程升级'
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
      inserted: old ? old.inserted !== false : true,
      faultHex: (old && old.faultHex) || '0000',
      loading: false,
      controlLoading: false,
      cardLoading: false,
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
      inserted: item.inserted === undefined || item.inserted === null
        ? (old ? old.inserted !== false : true) : !!item.inserted,
      faultHex: item.faultHex !== undefined && item.faultHex !== null
        ? item.faultHex : ((old && old.faultHex) || '0000'),
      loading: old && old.loading ? old.loading : false,
      controlLoading: old && old.controlLoading ? old.controlLoading : false,
      cardLoading: old && old.cardLoading ? old.cardLoading : false,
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
  const timeStart = Array.isArray(filters.timeRange) && filters.timeRange[0] ? String(filters.timeRange[0]) : ''
  const timeEnd = Array.isArray(filters.timeRange) && filters.timeRange[1] ? String(filters.timeRange[1]) : ''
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
    if (timeStart && timeEnd) {
      const time = String(item.createTime || '')
      const matched = timeStart <= timeEnd
        ? time >= timeStart && time <= timeEnd
        : time >= timeStart || time <= timeEnd
      if (!matched) {
        return false
      }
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

function hexByte(hex, index) {
  if (!hex || index + 2 > hex.length) {
    return 0
  }
  return parseInt(hex.substr(index, 2), 16) || 0
}

function hexLe(hex, index, length) {
  if (!hex || index + length > hex.length) {
    return 0
  }
  const bytes = []
  for (let i = 0; i < length; i += 2) {
    bytes.unshift(hex.substr(index + i, 2))
  }
  return parseInt(bytes.join(''), 16) || 0
}

function hexAscii(hex) {
  if (!hex) {
    return ''
  }
  let result = ''
  for (let i = 0; i + 2 <= hex.length; i += 2) {
    const code = parseInt(hex.substr(i, 2), 16)
    if (code >= 32 && code < 127) {
      result += String.fromCharCode(code)
    }
  }
  return result.trim()
}

function decodeMonitorData(data, lines) {
  if (data.length < 120) {
    return
  }
  const status = hexByte(data, 48)
  const statusText = ['离线', '故障', '空闲', '充电'][status] || String(status)
  lines.push('订单号=' + data.substr(0, 32) + ' 桩号=' + data.substr(32, 14) + ' 枪号=' + hexByte(data, 46))
  lines.push('状态=' + statusText + ' 枪归位=' + hexByte(data, 50) + ' 插枪=' + (hexByte(data, 52) === 1 ? '是' : '否') + ' SOC=' + hexByte(data, 80) + '%')
  lines.push('电压=' + (hexLe(data, 54, 4) / 10).toFixed(1) + 'V 电流=' + (hexLe(data, 58, 4) / 10).toFixed(1) + 'A 枪线温度=' + hexByte(data, 62) + '℃ 电池最高温=' + (hexByte(data, 82) - 50) + '℃')
  lines.push('累计时长=' + hexLe(data, 84, 4) + '分钟 剩余时长=' + hexLe(data, 88, 4) + '分钟 电量=' + (hexLe(data, 92, 8) / 10000).toFixed(4) + 'kWh 金额=' + (hexLe(data, 108, 8) / 10000).toFixed(4) + '元')
}

function decodeBillModelData(data, lines) {
  if (data.length < 84) {
    return
  }
  const billCode = hexLe(data, 14, 4)
  const fields = ['尖', '峰', '平', '谷']
  const parts = []
  for (let i = 0; i < 4; i++) {
    const offset = 18 + i * 16
    const elec = hexLe(data, offset, 8) / 100000
    const service = hexLe(data, offset + 8, 8) / 100000
    parts.push(fields[i] + ':' + (elec + service).toFixed(4) + '元/kWh')
  }
  lines.push('桩号=' + data.substr(0, 14) + ' 计费模型编号=' + billCode + ' 计损比例=' + hexByte(data, 82) + '%')
  lines.push('时段费率 ' + parts.join(' / '))
  if (data.length >= 180) {
    lines.push('半小时时段表(48段): ' + data.substr(84, 96))
  }
}

function decodeTransactionData(data, lines) {
  if (data.length < 248) {
    return
  }
  lines.push('订单号=' + data.substr(0, 32) + ' 桩号=' + data.substr(32, 14) + ' 枪号=' + hexByte(data, 46))
  lines.push('峰值电量=' + (hexLe(data, 116, 8) / 10000).toFixed(4) + 'kWh 平段电量=' + (hexLe(data, 148, 8) / 10000).toFixed(4) + 'kWh')
  lines.push('总电量=' + (hexLe(data, 224, 8) / 10000).toFixed(4) + 'kWh 计损电量=' + (hexLe(data, 232, 8) / 10000).toFixed(4) + 'kWh 消费金额=' + (hexLe(data, 240, 8) / 10000).toFixed(4) + '元')
  if (data.length >= 300) {
    lines.push('停止原因=0x' + data.substr(298, 2).toUpperCase() + ' 物理卡号=' + data.substr(300, 16))
  }
}

function decodeBmsOutData(data, lines) {
  if (data.length < 64) {
    return
  }
  lines.push('订单号=' + data.substr(0, 32) + ' 枪号=' + hexByte(data, 46))
  lines.push('BMS需求电压=' + (hexLe(data, 48, 4) / 10).toFixed(1) + 'V 需求电流=' + ((hexLe(data, 52, 4) / 10) - 400).toFixed(1) + 'A 充电模式=' + hexByte(data, 56))
  lines.push('测量电压=' + (hexLe(data, 58, 4) / 10).toFixed(1) + 'V 测量电流=' + ((hexLe(data, 62, 4) / 10) - 400).toFixed(1) + 'A SOC=' + hexByte(data, 70) + '% 剩余=' + hexLe(data, 72, 4) + '分钟')
  lines.push('输出需求电压=' + (hexLe(data, 76, 4) / 10).toFixed(1) + 'V 输出需求电流=' + ((hexLe(data, 80, 4) / 10) - 400).toFixed(1) + 'A 累计=' + hexLe(data, 84, 4) + '分钟')
}

function decodeBmsInfoData(data, lines) {
  if (data.length < 58) {
    return
  }
  lines.push('订单号=' + data.substr(0, 32) + ' 枪号=' + hexByte(data, 46))
  lines.push('最高单体编号=' + hexByte(data, 48) + ' 最高温度=' + (hexByte(data, 50) - 50) + '℃ 测点=' + hexByte(data, 52) + ' 最低温度=' + (hexByte(data, 54) - 50) + '℃ 测点=' + hexByte(data, 56))
}

function decodeByCommand(command, data, lines) {
  switch (command) {
    case '01':
      if (data.length >= 60) {
        lines.push('桩号=' + data.substr(0, 14) + ' 类型=' + (hexByte(data, 14) === 0 ? '直流' : '交流') + ' 枪数=' + hexByte(data, 16) + ' 协议版本=0x' + data.substr(18, 2))
        lines.push('程序版本=' + hexAscii(data.substr(20, 16)) + ' SIM=' + data.substr(38, 20) + ' 运营商=0x' + data.substr(58, 2))
      }
      break
    case '02':
      if (data.length >= 16) {
        lines.push('桩号=' + data.substr(0, 14) + ' 登录结果=' + (hexByte(data, 14) === 0 ? '成功' : '失败'))
      }
      break
    case '03':
      if (data.length >= 18) {
        lines.push('桩号=' + data.substr(0, 14) + ' 枪号=' + hexByte(data, 14) + ' 状态=' + (hexByte(data, 16) === 0 ? '正常' : '故障'))
      }
      break
    case '04':
      if (data.length >= 18) {
        lines.push('桩号=' + data.substr(0, 14) + ' 枪号=' + hexByte(data, 14) + ' 心跳应答=' + hexByte(data, 16))
      }
      break
    case '05':
      if (data.length >= 18) {
        lines.push('桩号=' + data.substr(0, 14) + ' 计费模型编号=' + parseInt(data.substr(14, 4), 16))
      }
      break
    case '06':
      if (data.length >= 20) {
        lines.push('桩号=' + data.substr(0, 14) + ' 计费模型编号=' + parseInt(data.substr(14, 4), 16) + ' 验证结果=' + (hexByte(data, 18) === 0 ? '一致' : '不一致'))
      }
      break
    case '09':
    case '12':
      if (data.length >= 16) {
        lines.push('桩号=' + data.substr(0, 14) + (data.length >= 18 ? ' 枪号=' + hexByte(data, 14) : ''))
      }
      break
    case '0A':
    case '58':
      decodeBillModelData(data, lines)
      break
    case '13':
      decodeMonitorData(data, lines)
      break
    case '15':
      if (data.length >= 48) {
        lines.push('订单号=' + data.substr(0, 32) + ' 桩号=' + data.substr(32, 14) + ' 枪号=' + hexByte(data, 46))
      }
      break
    case '17':
      if (data.length >= 74) {
        lines.push('订单号=' + data.substr(0, 32) + ' 桩号=' + data.substr(32, 14) + ' 枪号=' + hexByte(data, 46))
        lines.push('最高允许电压=' + (hexLe(data, 48, 4) / 100).toFixed(2) + 'V 最高允许电流=' + (hexLe(data, 52, 4) / 10).toFixed(1) + 'A 标称能量=' + (hexLe(data, 56, 4) / 10).toFixed(1) + 'kWh 当前SOC=' + (hexLe(data, 66, 4) / 10).toFixed(1) + '%')
      }
      break
    case '19':
      if (data.length >= 78) {
        lines.push('订单号=' + data.substr(0, 32) + ' 桩号=' + data.substr(32, 14) + ' 枪号=' + hexByte(data, 46))
        lines.push('结束SOC=' + hexByte(data, 48) + '% 累计时长=' + hexLe(data, 62, 4) + '分钟 输出能量=' + (hexLe(data, 66, 4) / 10).toFixed(1) + 'kWh 充电机编号=0x' + hexLe(data, 70, 8).toString(16).padStart(8, '0'))
      }
      break
    case '23':
      decodeBmsOutData(data, lines)
      break
    case '25':
      decodeBmsInfoData(data, lines)
      break
    case '1B':
      if (data.length >= 48) {
        lines.push('订单号=' + data.substr(0, 32) + ' 桩号=' + data.substr(32, 14) + ' 枪号=' + hexByte(data, 46))
      }
      break
    case '31':
      if (data.length >= 88) {
        lines.push('桩号=' + data.substr(0, 14) + ' 枪号=' + hexByte(data, 14) + ' 启动方式=' + hexByte(data, 16) + ' 需密码=' + (hexByte(data, 18) === 1 ? '是' : '否') + ' 卡号=' + data.substr(20, 16))
      }
      break
    case '32':
      if (data.length >= 76) {
        lines.push('订单号=' + data.substr(0, 32) + ' 桩号=' + data.substr(32, 14) + ' 枪号=' + hexByte(data, 46) + ' 卡号=' + data.substr(48, 16))
        lines.push('余额=' + (hexLe(data, 64, 8) / 100).toFixed(2) + '元 结果=' + (hexByte(data, 72) === 1 ? '成功' : '失败') + ' 原因=' + hexByte(data, 74))
      }
      break
    case '33':
      if (data.length >= 52) {
        lines.push('订单号=' + data.substr(0, 32) + ' 桩号=' + data.substr(32, 14) + ' 枪号=' + hexByte(data, 46) + ' 启充=' + (hexByte(data, 48) === 1 ? '成功' : '失败') + ' 原因=0x' + data.substr(50, 2))
      }
      break
    case '34':
      if (data.length >= 88) {
        lines.push('订单号=' + data.substr(0, 32) + ' 桩号=' + data.substr(32, 14) + ' 枪号=' + hexByte(data, 46) + ' 余额=' + (hexLe(data, 80, 8) / 100).toFixed(2) + '元')
      }
      break
    case '35':
      if (data.length >= 20) {
        lines.push('桩号=' + data.substr(0, 14) + ' 枪号=' + hexByte(data, 14) + ' 停机=' + (hexByte(data, 16) === 1 ? '成功' : '失败') + ' 原因=0x' + data.substr(18, 2))
      }
      break
    case '36':
      if (data.length >= 18) {
        lines.push('桩号=' + data.substr(0, 14) + ' 枪号=' + hexByte(data, 14))
      }
      break
    case '3B':
      decodeTransactionData(data, lines)
      break
    case '40':
      if (data.length >= 34) {
        lines.push('订单号=' + data.substr(0, 32) + ' 结果=' + hexByte(data, 32))
      }
      break
    case '41':
      if (data.length >= 32) {
        lines.push('桩号=' + data.substr(0, 14) + ' 物理卡号=' + data.substr(14, 16) + ' 结果=0x' + data.substr(30, 2))
      }
      break
    case '43':
      if (data.length >= 18) {
        lines.push('桩号=' + data.substr(0, 14) + ' 结果=' + (hexByte(data, 14) === 0 ? '成功' : '失败') + ' 原因=0x' + data.substr(16, 2))
      }
      break
    case '44':
      if (data.length >= 16) {
        lines.push('桩号=' + data.substr(0, 14) + ' 离线卡数量=' + hexByte(data, 14))
      }
      break
    case '45':
      if (data.length >= 16) {
        lines.push('桩号=' + data.substr(0, 14) + ' 清除卡数量=' + hexByte(data, 14))
      }
      break
    case '46':
    case '48':
      if (data.length >= 16) {
        lines.push('桩号=' + data.substr(0, 14) + ' 卡数量=' + hexByte(data, 14))
      }
      break
    case '47':
      if (data.length >= 16) {
        lines.push('桩号=' + data.substr(0, 14) + ' 查询卡数量=' + hexByte(data, 14))
      }
      break
    case '51':
    case '57':
      if (data.length >= 16) {
        lines.push('桩号=' + data.substr(0, 14) + ' 设置结果=' + (hexByte(data, 14) === 1 ? '成功' : '失败'))
      }
      break
    case '52':
      if (data.length >= 18) {
        lines.push('桩号=' + data.substr(0, 14) + ' 工作状态=' + hexByte(data, 14) + ' 最大功率=' + hexByte(data, 16))
      }
      break
    case '91':
      if (data.length >= 16) {
        lines.push('桩号=' + data.substr(0, 14) + ' 重启结果=' + (hexByte(data, 14) === 1 ? '成功' : '失败'))
      }
      break
    case '92':
      if (data.length >= 16) {
        lines.push('桩号=' + data.substr(0, 14) + ' 执行方式=' + hexByte(data, 14))
      }
      break
    case '93':
      if (data.length >= 16) {
        lines.push('桩号=' + data.substr(0, 14) + ' 升级结果=0x' + data.substr(14, 2))
      }
      break
    case 'F0':
    case 'F1':
      if (data.length >= 14) {
        lines.push('桩号=' + data.substr(0, 14) + ' 数据=' + hexAscii(data.substr(14, 32)))
      }
      break
    default:
      break
  }
}

/**
 * 对单条交互日志做字段级解码，返回中文说明行；无法解码时返回空数组
 */
export function decodeYkcMessage(item) {
  if (!item) {
    return []
  }
  const lines = []
  let command = ''
  let data = ''
  try {
    if (Number(item.type) === 1) {
      const hex = String(item.commandContent || '').replace(/\s/g, '')
      if (/^[0-9a-fA-F]+$/.test(hex) && hex.length >= 16) {
        command = hex.substr(10, 2).toUpperCase()
        lines.push('帧头=' + hex.substr(0, 2) + ' 长度=' + parseInt(hex.substr(2, 2), 16) + ' 序列号=' + hex.substr(4, 4) + ' 加密=' + hex.substr(8, 2) + ' 指令=0x' + command)
        data = hex.substr(12, Math.max(0, hex.length - 16))
      }
    } else {
      const obj = JSON.parse(String(item.commandContent || ''))
      if (obj) {
        command = String(obj.command || '').toUpperCase()
        data = String(obj.data || '')
        if (obj.head || obj.len || obj.serialNum !== undefined) {
          lines.push('帧头=' + (obj.head || '') + ' 长度=' + (obj.len === undefined ? '' : obj.len) + ' 序列号=' + (obj.serialNum === undefined ? '' : obj.serialNum) + ' 加密=' + (obj.enFlag === undefined ? '' : obj.enFlag) + ' 指令=0x' + command)
        }
      }
    }
  } catch (e) {
    return lines
  }
  if (!command) {
    return lines
  }
  try {
    decodeByCommand(command, data, lines)
  } catch (e) {
    // 解码失败保留帧头信息
  }
  return lines
}

export function formatLogExport(logs, format = 'txt') {
  const list = Array.isArray(logs) ? logs : []
  if (format === 'json') {
    return JSON.stringify(list, null, 2)
  }
  if (format === 'csv') {
    const escape = value => {
      const text = value === null || value === undefined ? '' : String(value)
      return '"' + text.replace(/"/g, '""') + '"'
    }
    const header = ['时间', '方向', '指令码', '指令名称', '原始内容', '备注'].join(',')
    const rows = list.map(item => {
      const side = Number(item.type) === 1 ? '服务器端' : '设备端'
      const remarks = item.remarksName
        ? (item.remarksName + ': ' + (item.remarksText || ''))
        : (item.remarksText || '')
      return [
        escape(item.createTime || ''),
        escape(side),
        escape(item.commandCode || ''),
        escape(item.commandName || ''),
        escape(item.commandContent || ''),
        escape(remarks)
      ].join(',')
    })
    return [header].concat(rows).join('\n')
  }
  return list.map(item => formatLogLine(item)).join('\n')
}
