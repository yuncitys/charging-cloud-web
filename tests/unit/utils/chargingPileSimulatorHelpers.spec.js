/* eslint-env jest */
import {
  buildGunsByCount,
  mergeGunList,
  parseYkcCommand,
  parseRemarksText,
  filterLogs,
  formatLogLine,
  formatLogExport,
  decodeYkcMessage,
  extractOrderCode,
  escapeHtml,
  highlightHtml,
  filterTelemetryHistory,
  formatTelemetryCsv,
  getSimulatorConfigTemplate,
  extractSimulatorConfigFromStatus,
  buildConnectPayloadFromStatus,
  buildSimulatorDeviceRow,
  resolveSimulatorSelectedRows,
  resolveSimulatorBatchTargets,
  describeStopCause
} from '@/views/device/chargingPileSimulatorHelpers'

describe('chargingPileSimulatorHelpers', () => {
  it('buildGunsByCount 按枪数重建并保留旧枪状态', () => {
    const old = [
      { gunNumber: 1, gunName: '枪1', status: 1, dirty: true, loading: false },
      { gunNumber: 2, gunName: '枪2', status: 3, dirty: false, loading: false }
    ]
    const oneGun = buildGunsByCount(1, old, true)
    expect(oneGun).toHaveLength(1)
    expect(oneGun[0]).toEqual(expect.objectContaining({ gunNumber: 1, status: 1, dirty: true }))

    const threeGuns = buildGunsByCount(3, old, true)
    expect(threeGuns).toHaveLength(3)
    expect(threeGuns[2]).toEqual(expect.objectContaining({ gunNumber: 3, status: 0, dirty: true }))
  })

  it('mergeGunList 本地 dirty 状态优先且按服务端裁剪', () => {
    const existing = [
      { gunNumber: 1, gunName: '旧名称', status: 1, dirty: true, loading: false },
      { gunNumber: 2, gunName: '枪2', status: 0, dirty: false, loading: false }
    ]
    const merged = mergeGunList([
      { gunNumber: 1, gunName: '新名称', status: 3 },
      { gunNumber: 2, gunName: '枪2', status: 2 }
    ], existing)
    expect(merged).toHaveLength(2)
    expect(merged[0].status).toBe(1) // dirty 保留本地
    expect(merged[0].gunName).toBe('新名称')
    expect(merged[1].status).toBe(2) // 非 dirty 取服务端
    expect(mergeGunList([], existing)).toBeNull()
  })

  it('parseYkcCommand 解析服务端十六进制与设备端 JSON 指令', () => {
    const serverLog = { type: 1, commandContent: '680C920500026500000207030200192B' }
    expect(parseYkcCommand(serverLog)).toEqual({ code: '02', name: '登录认证应答' })

    const deviceLog = { type: 0, commandContent: '{"command":"13","data":"00"}' }
    expect(parseYkcCommand(deviceLog)).toEqual({ code: '13', name: '实时监测数据' })

    expect(parseYkcCommand({ type: 0, commandContent: 'not-json' })).toEqual({ code: '', name: '' })
  })

  it('parseRemarksText 安全处理空值与非法 JSON', () => {
    expect(parseRemarksText(null)).toEqual({ name: '', text: '' })
    expect(parseRemarksText('普通备注')).toEqual({ name: '', text: '普通备注' })
    const parsed = parseRemarksText('端口状态返回:{"port":1,"status":2}')
    expect(parsed.name).toBe('端口状态返回')
    expect(parsed.text).toContain('"port": 1')
    expect(parseRemarksText('端口状态返回:{bad-json}').name).toBe('')
  })

  it('filterLogs 支持方向/指令/关键字过滤', () => {
    const logs = [
      { type: 1, commandCode: '02', commandName: '登录认证应答', commandContent: '680C', remarksText: 'ok' },
      { type: 0, commandCode: '13', commandName: '实时监测数据', commandContent: '{"command":"13"}', remarksText: 'port=1' },
      { type: 1, commandCode: '13', commandName: '实时监测数据', commandContent: '6810', remarksText: 'status' }
    ]
    expect(filterLogs(logs, { direction: 'server' })).toHaveLength(2)
    expect(filterLogs(logs, { direction: 'device' })).toHaveLength(1)
    expect(filterLogs(logs, { command: '13' })).toHaveLength(2)
    expect(filterLogs(logs, { keyword: 'port=1' })).toHaveLength(1)
    expect(filterLogs(logs, { direction: 'server', command: '13', keyword: 'status' })).toHaveLength(1)
  })

  it('formatLogLine 生成可导出日志行', () => {
    const line = formatLogLine({
      type: 1,
      createTime: '12:00:00',
      commandName: '登录认证应答',
      commandContent: '680C',
      remarksName: '',
      remarksText: 'ok'
    })
    expect(line).toContain('[12:00:00]')
    expect(line).toContain('服务器端')
    expect(line).toContain('[登录认证应答]')
    expect(line).toContain('680C')
  })

  it('buildGunsByCount / mergeGunList 维护插枪状态与控件 loading', () => {
    const rebuilt = buildGunsByCount(1, [{ gunNumber: 1, status: 0, inserted: false, dirty: false }], false)
    expect(rebuilt[0].inserted).toBe(false)
    expect(rebuilt[0].controlLoading).toBe(false)
    const merged = mergeGunList([{ gunNumber: 1, status: 0, inserted: false }], [{ gunNumber: 1, inserted: true }])
    expect(merged[0].inserted).toBe(false)
    const loadingKept = mergeGunList([{ gunNumber: 1, status: 0 }], [{ gunNumber: 1, cardLoading: true }])
    expect(loadingKept[0].cardLoading).toBe(true)
  })

  it('decodeYkcMessage 解码 0x13 实时监测关键字段', () => {
    const data = '00000000000000000000000000000001' + '65000002070302' + '01' + '03' + '01' + '01' +
      '8813' + '8c00' + '20' + '0000000000000000' + '41' + '4e' + '0500' + '0a00' +
      '88130000' + '88130000' + '10270000' + '0000'
    const item = {
      type: 0,
      commandContent: JSON.stringify({ command: '13', data, head: '68', len: 64, serialNum: '0001', enFlag: 0 })
    }
    const lines = decodeYkcMessage(item)
    expect(lines.join('\n')).toContain('状态=充电')
    expect(lines.join('\n')).toContain('SOC=65%')
    expect(lines.join('\n')).toContain('电压=500.0V')
    expect(lines.join('\n')).toContain('电流=14.0A')
    expect(lines.join('\n')).toContain('电量=0.5000kWh')
    expect(lines.join('\n')).toContain('金额=1.0000元')
  })

  it('decodeYkcMessage 解码 0x0A/0x58 费率与 0x41 应答', () => {
    const billData = '65000002070302' + '0100' +
      'b0ad0100' + '204e0000' + '905f0100' + '983a0000' + '70110100' + '10270000' + '50c30000' + '88130000' +
      '00' + '02'.repeat(48)
    const billLines = decodeYkcMessage({ type: 1, commandContent: '6800' + '0001' + '00' + '0A' + billData + '0000' })
    expect(billLines.join('\n')).toContain('计费模型编号=1')
    expect(billLines.join('\n')).toContain('尖:')
    const cashLines = decodeYkcMessage({
      type: 1,
      commandContent: '6800' + '0001' + '00' + '41' + '65000002070302' + '0000000000000001' + '00' + '0000'
    })
    expect(cashLines.join('\n')).toContain('结果=0x00')
  })

  it('decodeYkcMessage 解码 0x17/0x19/0x34/0x40 偏移正确', () => {
    // 0x17: order32 + device14 + port2 + upV4 + upI4 + energy4 + totalV4 + temp2 + soc4 ...
    const d17 = '1'.repeat(32) + '65000002070302' + '01' +
      'a601' + '0000' + 'a601' + '0000' + // 4 个 2 字节字段：upV/upI/energy/totalV
      '4e' + '9c01' + '0000' // temp=78 -> 28C, soc raw 0x019c=412 -> 41.2%
    const l17 = decodeYkcMessage({ type: 0, commandContent: JSON.stringify({ command: '17', data: d17 }) })
    expect(l17.join('\n')).toContain('当前SOC=41.2%')

    // 0x19: order32+device14+port2+soc2+lowV4+upV4+lowT2+upT2+dur4+energy4+dj8
    const d19 = '1'.repeat(32) + '65000002070302' + '02' + '58' +
      '0000' + '0000' + '4e' + '4e' + '1e00' + 'e803' + '01000000'
    const l19 = decodeYkcMessage({ type: 0, commandContent: JSON.stringify({ command: '19', data: d19 }) })
    expect(l19.join('\n')).toContain('结束SOC=88%')
    expect(l19.join('\n')).toContain('累计时长=30分钟')
    expect(l19.join('\n')).toContain('输出能量=100.0kWh')
    expect(l19.join('\n')).toContain('充电机编号=0x00000001')

    // 0x34: order32+device14+port2+card16+card16+cash8(LE)
    const d34 = '1'.repeat(32) + '65000002070302' + '01' + '0'.repeat(32) + '10270000'
    const l34 = decodeYkcMessage({ type: 0, commandContent: JSON.stringify({ command: '34', data: d34 }) })
    expect(l34.join('\n')).toContain('余额=100.00元')

    const l40 = decodeYkcMessage({ type: 1, commandContent: '6800' + '0001' + '00' + '40' + '1'.repeat(32) + '00' + '0000' })
    expect(l40.join('\n')).toContain('结果=0')
  })

  it('decodeYkcMessage 解码 0x1B/0x31/0x32', () => {
    const order = '1'.repeat(32)
    const device = '65000002070302'
    const l1b = decodeYkcMessage({ type: 0, commandContent: JSON.stringify({ command: '1B', data: order + device + '0a' }) })
    expect(l1b.join('\n')).toContain('枪号=10')

    const d31 = device + '02' + '01' + '00' + '00000000E2E00001' + '0'.repeat(32) + '0'.repeat(34)
    const l31 = decodeYkcMessage({ type: 0, commandContent: JSON.stringify({ command: '31', data: d31 }) })
    expect(l31.join('\n')).toContain('卡号=00000000E2E00001')
    expect(l31.join('\n')).toContain('启动方式=1')

    const d32 = order + device + '01' + '00000000E2E00001' + 'a1130000' + '01' + '00'
    const l32 = decodeYkcMessage({ type: 0, commandContent: JSON.stringify({ command: '32', data: d32 }) })
    expect(l32.join('\n')).toContain('余额=50.25元')
    expect(l32.join('\n')).toContain('结果=成功')
    expect(l32.join('\n')).toContain('原因=0')
  })

  it('filterLogs 支持时间段过滤与跨午夜区间', () => {
    const logs = [
      { type: 1, createTime: '08:00:00', commandContent: 'a' },
      { type: 1, createTime: '12:00:00', commandContent: 'b' },
      { type: 1, createTime: '23:30:00', commandContent: 'c' }
    ]
    expect(filterLogs(logs, { timeRange: ['09:00:00', '13:00:00'] })).toHaveLength(1)
    expect(filterLogs(logs, { timeRange: ['23:00:00', '09:00:00'] })).toHaveLength(2)
  })

  it('formatLogExport 输出 JSON 与 CSV 转义', () => {
    const logs = [
      { type: 1, createTime: '12:00:00', commandCode: '13', commandName: '实时监测数据', commandContent: 'a,"b"', remarksName: '', remarksText: 'ok' },
      { type: 0, createTime: '12:01:00', commandCode: '01', commandName: '登录认证', commandContent: 'login', remarksName: '备注', remarksText: 'line' }
    ]
    const json = JSON.parse(formatLogExport(logs, 'json'))
    expect(json).toHaveLength(2)
    const csv = formatLogExport(logs, 'csv')
    expect(csv).toContain('时间,方向,指令码,指令名称,原始内容,备注')
    expect(csv).toContain('"a,""b"""')
    expect(csv).toContain('"备注: line"')
    expect(formatLogExport(logs, 'txt')).toContain('服务器端')
  })

  it('mergeGunList 保留故障位与卡 loading 状态', () => {
    const merged = mergeGunList(
      [{ gunNumber: 1, status: 0, faultHex: '0004' }],
      [{ gunNumber: 1, faultHex: '0001', cardLoading: true }]
    )
    expect(merged[0].faultHex).toBe('0004')
    expect(merged[0].cardLoading).toBe(true)
  })

  it('extractOrderCode 提取订单号指令并忽略非订单指令/全零订单', () => {
    const order = '00000000000000000000000000000099'
    const server13 = { type: 1, commandCode: '13', commandContent: '6800' + '0001' + '00' + '13' + order + '65000002070302' }
    expect(extractOrderCode(server13)).toBe('00000000000000000000000000000099')
    const device34 = { type: 0, commandContent: JSON.stringify({ command: '34', data: order + '65000002070302' }) }
    expect(extractOrderCode(device34)).toBe(order)
    const login = { type: 1, commandCode: '01', commandContent: '6800' + '0001' + '00' + '01' + order + '65000002070302' }
    expect(extractOrderCode(login)).toBe('')
    const zero = { type: 1, commandCode: '13', commandContent: '6800' + '0001' + '00' + '13' + '0'.repeat(32) + '65000002070302' }
    expect(extractOrderCode(zero)).toBe('')
  })

  it('highlightHtml 转义 HTML 并安全高亮关键字', () => {
    expect(escapeHtml('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;')
    const html = highlightHtml('Port=1 port=2 <b>x</b>', 'port')
    expect(html).toContain('<mark class="simulator-log__hl">Port</mark>')
    expect(html).toContain('<mark class="simulator-log__hl">port</mark>')
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;')
    expect(html).not.toContain('<b>')
    expect(highlightHtml('a+b*c', '+')).toContain('<mark class="simulator-log__hl">+</mark>')
    expect(highlightHtml('value', '')).toBe('value')
  })

  it('filterLogs 支持订单筛选、关键字匹配订单号与按订单分组', () => {
    const orderA = '0000000000000000000000000000000A'
    const orderB = '0000000000000000000000000000000B'
    const logs = [
      { type: 1, commandCode: '02', commandName: '登录认证应答', commandContent: '6800' },
      { type: 1, commandCode: '13', commandName: '实时监测', commandContent: 'x', orderCode: orderB },
      { type: 1, commandCode: '13', commandName: '实时监测', commandContent: 'y', orderCode: orderA },
      { type: 1, commandCode: '40', commandName: '交易记录确认', commandContent: 'z', orderCode: orderA }
    ]
    expect(filterLogs(logs, { orderCode: orderA })).toHaveLength(2)
    expect(filterLogs(logs, { keyword: orderB.slice(-4) })).toHaveLength(1)
    const grouped = filterLogs(logs, { groupByOrder: true })
    expect(grouped[0].orderCode).toBe(orderA)
    expect(grouped[1].orderCode).toBe(orderA)
    expect(grouped[2].orderCode).toBe(orderB)
    expect(grouped[3].orderCode).toBeUndefined()
  })

  it('遥测历史按时间窗过滤并导出 CSV', () => {
    const history = {
      '1:order1': [
        { port: 1, orderCode: 'order1', elapsedSeconds: 100, soc: 30, chargingEle: 1, money: 1, powerKw: 7, outVoltage: 430, outCurrent: 16, paused: false },
        { port: 1, orderCode: 'order1', elapsedSeconds: 350, soc: 40, chargingEle: 2, money: 2, powerKw: 7, outVoltage: 440, outCurrent: 16, paused: true }
      ],
      '2:order2': [
        { port: 2, orderCode: 'order2', elapsedSeconds: 120, soc: 20, chargingEle: 0.5, money: 0.5, powerKw: 7, outVoltage: 420, outCurrent: 15, paused: false }
      ]
    }
    const windowed = filterTelemetryHistory(history, 60)
    expect(windowed['1:order1']).toHaveLength(1)
    expect(windowed['1:order1'][0].elapsedSeconds).toBe(350)
    expect(windowed['2:order2']).toBeUndefined()
    expect(Object.keys(filterTelemetryHistory(history, 'all'))).toHaveLength(2)
    const csv = formatTelemetryCsv(history, 'all')
    expect(csv).toContain('枪号,订单号,已充时长(s),SOC(%),电量(kWh),金额(元),功率(kW),电压(V),电流(A),暂停')
    expect(csv).toContain('"1","order1","100","30","1","1","7","430","16","否"')
    expect(csv).toContain('"1","order1","350","40","2","2","7","440","16","是"')
  })

  it('配置模板、复制配置与批量连接参数生成', () => {
    expect(getSimulatorConfigTemplate('demo')).toEqual(expect.objectContaining({
      simulatedPowerWatts: 7000, batteryCapacityKwh: 20, initialSoc: 30, targetSoc: 100
    }))
    expect(getSimulatorConfigTemplate('dc60').simulatedPowerWatts).toBe(60000)
    expect(getSimulatorConfigTemplate('not-exist')).toBeNull()

    const saved = extractSimulatorConfigFromStatus({
      savedConfig: { simulatedPowerWatts: 30000, batteryCapacityKwh: 60, initialSoc: 15, targetSoc: 80, unitPrice: 1.3 }
    })
    expect(saved).toEqual({ simulatedPowerWatts: 30000, batteryCapacityKwh: 60, initialSoc: 15, targetSoc: 80, unitPrice: 1.3 })
    const session = extractSimulatorConfigFromStatus({
      simulatedPowerWatts: 7000, batteryCapacityKwh: 20, initialSoc: 30, targetSoc: 30, configuredUnitPrice: 0.9
    })
    expect(session.targetSoc).toBe(31)
    expect(session.unitPrice).toBe(0.9)
    expect(extractSimulatorConfigFromStatus({})).toBeNull()

    const payload = buildConnectPayloadFromStatus({
      chargePointModel: '0',
      chargePointServer: 'tcp://127.0.0.1:5003',
      firmwareVersion: 'J1.9M107',
      savedConfig: { simulatedPowerWatts: 11000, batteryCapacityKwh: 30, initialSoc: 25, targetSoc: 90, unitPrice: 1.5 }
    }, '65000002070302')
    expect(payload).toEqual(expect.objectContaining({
      chargePointServer: '127.0.0.1:5003',
      chargePointId: '65000002070302',
      chargePointModel: '0',
      chargePointVersion: 1.6,
      firmwareVersion: 'J1.9M107',
      simulatedPowerWatts: 11000,
      batteryCapacityKwh: 30,
      initialSoc: 25,
      targetSoc: 90,
      unitPrice: 1.5
    }))
  })

  it('buildSimulatorDeviceRow 汇总连接/充电/故障/重连状态', () => {
    const device = { id: 1, deviceCode: '65000002070302', deviceName: '测试桩', deviceTypeName: '双枪' }
    const chargingRow = buildSimulatorDeviceRow(device, {
      deviceCode: device.deviceCode,
      connectStatus: true,
      loggedIn: true,
      guns: [
        { gunNumber: 1, status: 1, faultHex: '0000' },
        { gunNumber: 2, status: 3, faultHex: '0004' }
      ],
      chargingStates: [{ port: 1, soc: 60 }],
      faultGunCount: 1
    })
    expect(chargingRow.connected).toBe(true)
    expect(chargingRow.state).toBe('charging')
    expect(chargingRow.chargingPorts).toEqual([1])
    expect(chargingRow.faultCount).toBe(1)
    expect(chargingRow.faultText).toContain('枪2:0004')
    const faultOnly = buildSimulatorDeviceRow(device, {
      connectStatus: true,
      guns: [{ gunNumber: 1, status: 3, faultHex: '0000' }],
      chargingStates: []
    })
    expect(faultOnly.state).toBe('fault')
    const reconnect = buildSimulatorDeviceRow(device, {
      connectStatus: false,
      reconnecting: true,
      reconnectAttempt: 2,
      reconnectMaxAttempts: 3,
      guns: []
    })
    expect(reconnect.state).toBe('reconnecting')
    expect(reconnect.reconnectAttempt).toBe(2)
    const offline = buildSimulatorDeviceRow(device, null)
    expect(offline.state).toBe('offline')
    expect(offline.connected).toBe(false)
  })

  it('resolveSimulatorBatchTargets 刷新后按最新行状态重新计算批量目标', () => {
    const keys = ['a', 'b']
    const rowsBefore = [
      { deviceCode: 'a', connected: false, reconnecting: false, simulatorEnabled: true, session: null },
      { deviceCode: 'b', connected: true, reconnecting: false, simulatorEnabled: true, session: { connectStatus: true }},
      { deviceCode: 'c', connected: false, reconnecting: false, simulatorEnabled: true, session: null }
    ]
    const before = resolveSimulatorBatchTargets(rowsBefore, keys)
    expect(before.selectedRows.map(r => r.deviceCode)).toEqual(['a', 'b'])
    expect(before.connectTargets.map(r => r.deviceCode)).toEqual(['a'])
    expect(before.disconnectTargets.map(r => r.deviceCode)).toEqual(['b'])

    // 模拟轮询/批量连接后最新行状态变化：a 已连接，b 已断开；旧快照已被替换
    const rowsAfter = [
      { deviceCode: 'a', connected: true, reconnecting: false, simulatorEnabled: true, session: { connectStatus: true }},
      { deviceCode: 'b', connected: false, reconnecting: false, simulatorEnabled: true, session: null }
    ]
    const after = resolveSimulatorBatchTargets(rowsAfter, keys)
    expect(after.connectTargets.map(r => r.deviceCode)).toEqual(['b'])
    expect(after.disconnectTargets.map(r => r.deviceCode)).toEqual(['a'])
    // 残留 session（connectStatus=false 且非重连）只归入断开清理，不重复作为连接目标
    const stale = resolveSimulatorBatchTargets([
      { deviceCode: 'stale', connected: false, reconnecting: false, simulatorEnabled: true, session: { connectStatus: false }}
    ], ['stale'])
    expect(stale.connectTargets).toEqual([])
    expect(stale.disconnectTargets.map(r => r.deviceCode)).toEqual(['stale'])
    expect(resolveSimulatorSelectedRows(rowsAfter, [])).toEqual([])
  })

  it('describeStopCause 与 0x3B 交易记录四时段电量/金额解码', () => {
    expect(describeStopCause('72')).toBe('0x72 急停开入')
    expect(describeStopCause('45')).toBe('0x45 手动停止充电')
    expect(describeStopCause('ff')).toBe('0xFF')
    expect(describeStopCause('')).toBe('-')

    const le = (value, digits) => {
      const hex = Number(value).toString(16).toUpperCase().padStart(digits, '0')
      let out = ''
      for (let i = 0; i < digits; i += 2) {
        out = hex.substr(i, 2) + out
      }
      return out
    }
    const zeroBlock = '0'.repeat(32)
    const pingBlock = le(100000, 8) + le(5000, 8) + le(5000, 8) + le(5000, 8)
    const data = [
      '1'.repeat(32), '65000002070302', '01', '0'.repeat(28),
      zeroBlock, zeroBlock, pingBlock, zeroBlock,
      le(10000, 10), le(15000, 10), le(5000, 8), le(5000, 8), le(5000, 8),
      '0'.repeat(34), '02', '0'.repeat(14), '45', '0'.repeat(16)
    ].join('')
    const lines = decodeYkcMessage({ type: 0, commandContent: JSON.stringify({ command: '3B', data }) })
    const text = lines.join('\n')
    expect(text).toContain('平段：单价=1.0000元/kWh 电量=0.5000kWh 计损电量=0.5000kWh 金额=0.5000元')
    expect(text).toContain('尖段：单价=0.0000元/kWh 电量=0.0000kWh')
    expect(text).toContain('总电量=0.5000kWh 计损总电量=0.5000kWh 消费金额=0.5000元')
    expect(text).toContain('电表起值=1.0000kWh 电表止值=1.5000kWh')
    expect(text).toContain('停止原因=0x45 手动停止充电')
  })
})
