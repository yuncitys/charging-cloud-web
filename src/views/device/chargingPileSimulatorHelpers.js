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

export const YKC_STOP_REASON_NAMES = Object.freeze({
  '40': 'APP远程停止',
  '41': 'SOC达到100%',
  '42': '充电电量满足设定条件',
  '43': '充电金额满足设定条件',
  '44': '充电时间满足设定条件',
  '45': '手动停止充电',
  '6A': '系统闭锁',
  '70': '直流保护动作',
  '71': '充电模块故障',
  '72': '急停开入',
  '90': '未知原因停止'
})

export function describeStopCause(hex) {
  const code = String(hex || '').trim().toUpperCase()
  if (!code) {
    return '-'
  }
  const name = YKC_STOP_REASON_NAMES[code]
  return name ? ('0x' + code + ' ' + name) : ('0x' + code)
}

/**
 * 模拟器默认参数模板（前端预置，可一键填入或应用保存）
 */
export const SIMULATOR_CONFIG_TEMPLATES = Object.freeze([
  {
    value: 'demo',
    label: '推荐演示（7kW 直流）',
    description: '7kW / 20kWh / 初始30% / 目标100% / 1元',
    config: {
      simulatedPowerWatts: 7000,
      batteryCapacityKwh: 20,
      initialSoc: 30,
      targetSoc: 100,
      unitPrice: 1.0
    }
  },
  {
    value: 'ac7',
    label: '交流慢充 7kW',
    description: '7kW / 20kWh / 初始30% / 目标100% / 0.8元',
    config: {
      simulatedPowerWatts: 7000,
      batteryCapacityKwh: 20,
      initialSoc: 30,
      targetSoc: 100,
      unitPrice: 0.8
    }
  },
  {
    value: 'dc60',
    label: '直流快充 60kW',
    description: '60kW / 80kWh / 初始20% / 目标90% / 1.2元',
    config: {
      simulatedPowerWatts: 60000,
      batteryCapacityKwh: 80,
      initialSoc: 20,
      targetSoc: 90,
      unitPrice: 1.2
    }
  },
  {
    value: 'dc120',
    label: '直流超充 120kW',
    description: '120kW / 100kWh / 初始30% / 目标80% / 1.5元',
    config: {
      simulatedPowerWatts: 120000,
      batteryCapacityKwh: 100,
      initialSoc: 30,
      targetSoc: 80,
      unitPrice: 1.5
    }
  }
])

export function getSimulatorConfigTemplate(value) {
  const tpl = SIMULATOR_CONFIG_TEMPLATES.find(item => item.value === value)
  return tpl ? { ...tpl.config } : null
}

/**
 * 从 connectStatus 返回中提取可复制的模拟配置（优先已保存默认配置，其次当前会话参数）
 */
export function extractSimulatorConfigFromStatus(status) {
  if (!status) {
    return null
  }
  const saved = status.savedConfig
  if (saved) {
    return {
      simulatedPowerWatts: Number(saved.simulatedPowerWatts),
      batteryCapacityKwh: Number(saved.batteryCapacityKwh),
      initialSoc: Number(saved.initialSoc),
      targetSoc: Number(saved.targetSoc),
      unitPrice: Number(saved.unitPrice)
    }
  }
  if (status.simulatedPowerWatts !== undefined && status.simulatedPowerWatts !== null) {
    const initialSoc = Number(status.initialSoc !== undefined && status.initialSoc !== null ? status.initialSoc : 30)
    let targetSoc = Number(status.targetSoc !== undefined && status.targetSoc !== null ? status.targetSoc : 100)
    if (!isNaN(initialSoc) && !isNaN(targetSoc) && targetSoc <= initialSoc) {
      targetSoc = Math.min(100, initialSoc + 1)
    }
    return {
      simulatedPowerWatts: Number(status.simulatedPowerWatts),
      batteryCapacityKwh: Number(status.batteryCapacityKwh || 20),
      initialSoc,
      targetSoc,
      unitPrice: Number(status.configuredUnitPrice !== undefined && status.configuredUnitPrice !== null
        ? status.configuredUnitPrice
        : (status.unitPrice !== undefined && status.unitPrice !== null ? status.unitPrice : 1))
    }
  }
  return null
}

/**
 * 批量连接场景：根据 connectStatus 返回拼装满足后端校验的连接参数
 */
export function buildConnectPayloadFromStatus(status, deviceCode) {
  const data = status || {}
  const config = extractSimulatorConfigFromStatus(data) || {
    simulatedPowerWatts: 7000,
    batteryCapacityKwh: 20,
    initialSoc: 30,
    targetSoc: 100,
    unitPrice: 1.0
  }
  const model = data.chargePointModel !== undefined && data.chargePointModel !== null && String(data.chargePointModel).trim() !== ''
    ? String(data.chargePointModel)
    : '1'
  const initialSoc = Number(config.initialSoc)
  let targetSoc = Number(config.targetSoc)
  if (isNaN(targetSoc) || targetSoc <= initialSoc) {
    targetSoc = Math.min(100, initialSoc + 1)
  }
  return {
    chargePointServer: String(data.chargePointServer || '127.0.0.1:5003').replace(/^tcp:\/\//i, ''),
    chargePointId: String(deviceCode || data.chargePointId || '').trim(),
    chargePointModel: model === '0' ? '0' : '1',
    chargePointVersion: Number(data.chargePointVersion || 1.6),
    firmwareVersion: String(data.firmwareVersion || 'J1.9M107').slice(0, 8),
    chargePointAvailability: 'Operative',
    chargePointStatus: data.chargePointStatus === undefined || data.chargePointStatus === null ? 0 : Number(data.chargePointStatus),
    simulatedPowerWatts: Number(config.simulatedPowerWatts),
    batteryCapacityKwh: Number(config.batteryCapacityKwh),
    initialSoc,
    targetSoc,
    unitPrice: Number(config.unitPrice)
  }
}

/**
 * 把设备列表行与活跃会话合并成总览页展示行（含欠压/故障/充电汇总）
 */
export function buildSimulatorDeviceRow(device, session) {
  const dev = device || {}
  const s = session || null
  const guns = s && Array.isArray(s.guns) ? s.guns : []
  const chargingStates = s && Array.isArray(s.chargingStates) ? s.chargingStates : []
  const faults = guns.filter(gun => gun && (
    (gun.faultHex && String(gun.faultHex) !== '0000' && String(gun.faultHex) !== '') ||
    Number(gun.status) === 3
  ))
  const chargingPorts = chargingStates
    .filter(item => item && item.port !== undefined && item.port !== null)
    .map(item => Number(item.port))
    .sort((a, b) => a - b)
  const connected = !!(s && s.connectStatus)
  const reconnecting = !!(s && s.reconnecting)
  let state = 'offline'
  if (chargingStates.length > 0) {
    state = 'charging'
  } else if (faults.length > 0) {
    state = 'fault'
  } else if (reconnecting) {
    state = 'reconnecting'
  } else if (connected) {
    state = 'connected'
  }
  return {
    ...dev,
    deviceCode: dev.deviceCode || (s && s.deviceCode) || '',
    session: s,
    connected,
    loggedIn: !!(s && s.loggedIn),
    reconnecting,
    reconnectAttempt: (s && s.reconnectAttempt) || 0,
    reconnectMaxAttempts: (s && s.reconnectMaxAttempts) || 0,
    gunCount: guns.length || Number(dev.portCount || 0),
    chargingStates,
    chargingPorts,
    chargingCount: chargingStates.length,
    faultCount: faults.length,
    faults,
    faultText: faults.map(gun => '枪' + gun.gunNumber + ':' + (gun.faultHex && String(gun.faultHex) !== '0000' ? gun.faultHex : '故障')).join(' / '),
    lastError: (s && s.lastError) || '',
    simulatorEnabled: s && s.simulatorEnabled !== undefined && s.simulatorEnabled !== null ? !!s.simulatorEnabled : true,
    simulatorDisabledReason: (s && s.simulatorDisabledReason) || '',
    state
  }
}

/**
 * 按选中设备号从最新行数据映射选中行，避免轮询/刷新后仍持有旧行对象快照。
 */
export function resolveSimulatorSelectedRows(rows, selectedKeys) {
  const keys = Array.isArray(selectedKeys) ? selectedKeys : []
  const wanted = {}
  keys.forEach(code => {
    if (code !== null && code !== undefined && String(code).trim() !== '') {
      wanted[String(code)] = true
    }
  })
  return (Array.isArray(rows) ? rows : []).filter(row =>
    row && row.deviceCode !== null && row.deviceCode !== undefined && wanted[String(row.deviceCode)])
}

/**
 * 按最新行状态计算批量连接/断开目标。
 */
export function resolveSimulatorBatchTargets(rows, selectedKeys) {
  const selected = resolveSimulatorSelectedRows(rows, selectedKeys)
  return {
    selectedRows: selected,
    connectTargets: selected.filter(row => !row.connected && !row.reconnecting && !row.session && row.simulatorEnabled !== false),
    disconnectTargets: selected.filter(row => row.connected || row.reconnecting || !!row.session)
  }
}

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

const ORDER_CODE_COMMANDS = ['13', '15', '17', '19', '23', '25', '32', '34', '3B', '40']

/**
 * 从日志内容提取订单号（云快充首字段为订单号的指令），用于按订单分组/筛选
 */
export function extractOrderCode(item) {
  if (!item) {
    return ''
  }
  let command = String(item.commandCode || '').toUpperCase()
  let payload = ''
  if (Number(item.type) === 1) {
    const hex = String(item.commandContent || '').replace(/\s/g, '')
    if (/^[0-9a-fA-F]+$/.test(hex) && hex.length >= 44) {
      if (!command) {
        command = hex.substr(10, 2).toUpperCase()
      }
      payload = hex.substr(12)
    }
  } else {
    try {
      const obj = JSON.parse(String(item.commandContent || ''))
      if (obj) {
        if (!command) {
          command = String(obj.command || '').toUpperCase()
        }
        payload = String(obj.data || '')
      }
    } catch (e) {
      return ''
    }
  }
  if (ORDER_CODE_COMMANDS.indexOf(command) === -1 || payload.length < 32) {
    return ''
  }
  const order = payload.substr(0, 32).toUpperCase()
  if (!/^[0-9A-F]{32}$/.test(order) || /^0+$/.test(order)) {
    return ''
  }
  return order
}

export function escapeHtml(value) {
  return String(value === null || value === undefined ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * 日志关键字高亮（转义 HTML，避免把日志内容当 HTML 执行）
 */
export function highlightHtml(value, keyword) {
  const escaped = escapeHtml(value)
  const kw = String(keyword || '').trim()
  if (!kw) {
    return escaped
  }
  const escapedKw = escapeHtml(kw)
  const pattern = escapedKw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  try {
    return escaped.replace(new RegExp(pattern, 'gi'), match => '<mark class="simulator-log__hl">' + match + '</mark>')
  } catch (e) {
    return escaped
  }
}

export function filterLogs(logs, filters = {}) {
  const list = Array.isArray(logs) ? logs : []
  const direction = filters.direction || 'all'
  const command = filters.command ? String(filters.command).toUpperCase() : ''
  const keyword = filters.keyword ? String(filters.keyword).trim().toLowerCase() : ''
  const orderCode = filters.orderCode ? String(filters.orderCode).trim().toUpperCase() : ''
  const timeStart = Array.isArray(filters.timeRange) && filters.timeRange[0] ? String(filters.timeRange[0]) : ''
  const timeEnd = Array.isArray(filters.timeRange) && filters.timeRange[1] ? String(filters.timeRange[1]) : ''
  const filtered = list.filter(item => {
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
    const itemOrderCode = String(item.orderCode || extractOrderCode(item) || '').toUpperCase()
    if (orderCode && itemOrderCode !== orderCode) {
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
        item.commandCode,
        itemOrderCode
      ].filter(Boolean).join(' ').toLowerCase()
      if (haystack.indexOf(keyword) === -1) {
        return false
      }
    }
    return true
  })
  if (!filters.groupByOrder) {
    return filtered
  }
  // 按订单号分组排序：有订单的按订单号字典序聚在一起，无订单的放最后且保持原顺序
  return filtered
    .map((item, index) => ({
      item,
      index,
      order: String(item.orderCode || extractOrderCode(item) || '').toUpperCase()
    }))
    .sort((a, b) => {
      if (a.order && !b.order) return -1
      if (!a.order && b.order) return 1
      if (a.order && b.order && a.order !== b.order) return a.order < b.order ? -1 : 1
      return a.index - b.index
    })
    .map(row => row.item)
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
  const periods = [['尖', 76], ['峰', 108], ['平', 140], ['谷', 172]]
  periods.forEach(item => {
    const name = item[0]
    const offset = item[1]
    const price = hexLe(data, offset, 8) / 100000
    const ele = hexLe(data, offset + 8, 8) / 10000
    const lossEle = hexLe(data, offset + 16, 8) / 10000
    const money = hexLe(data, offset + 24, 8) / 10000
    lines.push(name + '段：单价=' + price.toFixed(4) + '元/kWh 电量=' + ele.toFixed(4) +
      'kWh 计损电量=' + lossEle.toFixed(4) + 'kWh 金额=' + money.toFixed(4) + '元')
  })
  lines.push('总电量=' + (hexLe(data, 224, 8) / 10000).toFixed(4) +
    'kWh 计损总电量=' + (hexLe(data, 232, 8) / 10000).toFixed(4) +
    'kWh 消费金额=' + (hexLe(data, 240, 8) / 10000).toFixed(4) + '元')
  lines.push('电表起值=' + (hexLe(data, 204, 10) / 10000).toFixed(4) +
    'kWh 电表止值=' + (hexLe(data, 214, 10) / 10000).toFixed(4) + 'kWh')
  if (data.length >= 316) {
    lines.push('VIN=' + hexAscii(data.substr(248, 34)) + ' 交易标识=' + hexByte(data, 282) +
      ' 停止原因=' + describeStopCause(data.substr(298, 2)) + ' 物理卡号=' + data.substr(300, 16))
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

/**
 * 按时间窗（秒）过滤遥测历史，最新时间点对所有枪一致取最大值
 */
export function filterTelemetryHistory(history, windowSeconds) {
  const raw = history || {}
  const keys = Object.keys(raw)
  let maxElapsed = 0
  keys.forEach(key => {
    (raw[key] || []).forEach(point => {
      const value = Number(point && point.elapsedSeconds ? point.elapsedSeconds : 0)
      if (value > maxElapsed) {
        maxElapsed = value
      }
    })
  })
  const limit = windowSeconds && windowSeconds !== 'all' ? Number(windowSeconds) : 0
  const minElapsed = limit > 0 ? Math.max(0, maxElapsed - limit) : 0
  const result = {}
  keys.forEach(key => {
    const points = (raw[key] || []).filter(point => Number(point && point.elapsedSeconds ? point.elapsedSeconds : 0) >= minElapsed)
    if (points.length) {
      result[key] = points
    }
  })
  return result
}

export function getTelemetryMaxElapsed(history) {
  let maxElapsed = 0
  Object.keys(history || {}).forEach(key => {
    (history[key] || []).forEach(point => {
      const value = Number(point && point.elapsedSeconds ? point.elapsedSeconds : 0)
      if (value > maxElapsed) {
        maxElapsed = value
      }
    })
  })
  return maxElapsed
}

/**
 * 导出遥测趋势 CSV（按当前时间窗过滤，含全部指标）
 */
export function formatTelemetryCsv(history, windowSeconds) {
  const filtered = filterTelemetryHistory(history, windowSeconds)
  const escape = value => {
    const text = value === null || value === undefined ? '' : String(value)
    return '"' + text.replace(/"/g, '""') + '"'
  }
  const header = ['枪号', '订单号', '已充时长(s)', 'SOC(%)', '电量(kWh)', '金额(元)', '功率(kW)', '电压(V)', '电流(A)', '暂停']
  const rows = []
  Object.keys(filtered).sort().forEach(key => {
    (filtered[key] || []).forEach(point => {
      rows.push([
        escape(point.port),
        escape(point.orderCode || ''),
        escape(point.elapsedSeconds),
        escape(point.soc),
        escape(point.chargingEle),
        escape(point.money),
        escape(point.powerKw),
        escape(point.outVoltage),
        escape(point.outCurrent),
        escape(point.paused ? '是' : '否')
      ].join(','))
    })
  })
  return [header.join(',')].concat(rows).join('\n')
}
