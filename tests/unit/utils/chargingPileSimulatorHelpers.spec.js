/* eslint-env jest */
import {
  buildGunsByCount,
  mergeGunList,
  parseYkcCommand,
  parseRemarksText,
  filterLogs,
  formatLogLine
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
})
