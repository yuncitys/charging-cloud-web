/* eslint-env jest */
import {
  buildGunsByCount,
  mergeGunList,
  parseYkcCommand,
  parseRemarksText,
  filterLogs,
  formatLogLine,
  formatLogExport,
  decodeYkcMessage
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
})
