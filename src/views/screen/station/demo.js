/**
 * 电站大屏演示数据（接口未就绪时的兜底，数值与设计稿一致）
 * 真实接口：/api/web/visual/screen/station/*，见 src/api/screen/station.js
 */

const GUN_SEQ = ['b', 'b', 'i', 'b', 'b', 'i', 'f', 'b', 'i', 'b', 'b', 'o',
  'b', 'i', 'b', 'b', 'i', 'i', 'b', 'f', 'b', 'i', 'b', 'i']

function buildGuns() {
  return GUN_SEQ.map((s, i) => {
    const code = `${String(Math.floor(i / 2) + 1).padStart(2, '0')}${i % 2 === 0 ? 'A' : 'B'}`
    if (s === 'b') {
      const minutes = 12 + ((i * 17) % 48)
      return {
        code,
        status: 'busy',
        value: `${40 + ((i * 37) % 60)}kW`,
        note: `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
      }
    }
    if (s === 'f') return { code, status: 'fault', value: '故障', note: '待维修' }
    if (s === 'o') return { code, status: 'off', value: '离线', note: '无心跳' }
    return { code, status: 'idle', value: '空闲', note: '—' }
  })
}

export const kpi = [
  { label: '在营站点', en: 'SITES', value: '28', unit: '站', delta: '▲ 2', deltaTone: 'up', sub: '较昨日 · 停用 1', accent: true, spark: [28, 28, 27, 28, 28, 29, 28] },
  { label: '在线枪', en: 'GUNS ON', value: '1,842', unit: '/1,879', delta: '98.0%', deltaTone: 'up', sub: '在线率 · 离线 37', spark: [96, 97, 97.5, 98, 97.2, 98.4, 98] },
  { label: '充电中', en: 'CHARGING', value: '216', unit: '单', delta: '▲ 12', deltaTone: 'up', sub: '37 分钟平均时长', spark: [120, 168, 204, 232, 210, 226, 216] },
  { label: '今日电量', en: 'ENERGY kWh', value: '18,420', unit: '', delta: '▲ 6.4%', deltaTone: 'up', sub: '环比昨日 · 达成 82%', spark: [2, 6, 9, 12, 14.5, 17, 18.42] },
  { label: '今日收入', en: 'REVENUE ¥', value: '32,764', unit: '', delta: '▲ 8.1%', deltaTone: 'up', sub: '客单 15.2 元', spark: [3, 9, 15, 21, 26, 30, 32.7] },
  { label: '故障离线', en: 'FAULT', value: '37', unit: '把', delta: '▲ 5', deltaTone: 'down', sub: '涉及 6 个站点', danger: true, spark: [18, 21, 26, 31, 28, 34, 37] }
]

export const stations = [
  { id: 1401, name: '宝安机场测试单车充电站', lng: 113.79819, lat: 22.650926, level: 'ok', guns: 12 },
  { id: 1402, name: '宝安测试电单车充电站', lng: 113.881255, lat: 22.554329, level: 'warn', guns: 8 },
  { id: 1403, name: '宝安机场汽车充电站', lng: 113.79819, lat: 22.650926, level: 'ok', guns: 24, income: 4182,
    card: [
      { label: '在线枪', value: '12 / 12' },
      { label: '今日收入', value: '¥ 4,182' },
      { label: '利用率', value: '62.4%' },
      { label: '状态', value: '正常', tone: 'accent' }
    ] },
  { id: 1404, name: '宝安区人民政府停车场充电站', lng: 113.88194, lat: 22.555607, level: 'ok', guns: 16 },
  { id: 1405, name: '坪山区免费测试汽车充电站', lng: 114.347245, lat: 22.713696, level: 'ok', guns: 20 },
  { id: 1406, name: '龙华壹方城充电站', lng: 113.887809, lat: 22.552196, level: 'ok', guns: 12 },
  { id: 1407, name: '龙华民治站', lng: 113.9, lat: 22.62, level: 'fault', guns: 8 },
  { id: 1408, name: '福永物流园站', lng: 113.75, lat: 22.6, level: 'warn', guns: 10 },
  { id: 1409, name: '西乡固戍站', lng: 113.78, lat: 22.62, level: 'ok', guns: 6 },
  { id: 1410, name: '南山科技园站', lng: 113.95, lat: 22.54, level: 'ok', guns: 14 },
  { id: 1411, name: '观澜站', lng: 114.06, lat: 22.7, level: 'warn', guns: 8 },
  { id: 1412, name: '龙岗大运站', lng: 114.22, lat: 22.68, level: 'fault', guns: 4 },
  { id: 1413, name: '沙井中心站', lng: 113.82, lat: 22.73, level: 'ok', guns: 10 },
  { id: 1414, name: '坂田站', lng: 114.06, lat: 22.63, level: 'ok', guns: 6 }
]

export const mapStats = [
  { label: '正常', value: '21' },
  { label: '预警', value: '5', tone: 'warn' },
  { label: '故障', value: '2', tone: 'danger' },
  // 与后端 mapStats 对齐：饼图中心的总枪数从这里取
  { label: '枪数', value: '24' }
]

const DEMO_GUNS = buildGuns()

/** 按充电类型切一段枪位，拼成弹窗需要的「类型 + 设备」结构 */
function demoGroup(key, label, start, count, devices) {
  const guns = DEMO_GUNS.slice(start, start + count)
  const chunk = Math.ceil(count / devices.length)
  const countBy = status => guns.filter(gun => gun.status === status).length
  return {
    key,
    label,
    total: guns.length,
    charging: countBy('busy'),
    idle: countBy('idle'),
    fault: countBy('fault'),
    offline: countBy('off'),
    devices: devices.map((device, index) => ({
      code: device.code,
      typeLabel: label,
      powerKw: device.powerKw,
      guns: guns.slice(index * chunk, (index + 1) * chunk)
    }))
  }
}

export const detail = {
  id: 1403,
  name: '深圳 · 宝安机场汽车充电站',
  code: 'ST-1403',
  piles: 12,
  guns: DEMO_GUNS,
  summary: { power: 486 },
  groups: [
    demoGroup('fast', '快充', 0, 12, [
      { code: '00002024030256', powerKw: 120 },
      { code: '00002024030257', powerKw: 120 }
    ]),
    demoGroup('slow', '慢充', 12, 8, [
      { code: '00002024030260', powerKw: 7 }
    ]),
    demoGroup('super', '超充', 20, 4, [
      { code: '00002024030261', powerKw: 480 }
    ])
  ],
  trend7d: {
    days: ['12-05', '12-06', '12-07', '12-08', '12-09', '12-10', '12-11'],
    kwh: [312, 268, 340, 296, 358, 402, 386],
    money: [280, 244, 310, 268, 326, 368, 352]
  }
}

export const alerts = [
  { time: '12:03', level: 'f', parts: [
    { text: '龙华民治站', em: true }, { text: ' ' }, { text: '#A03 枪', em: true },
    { text: ' 上报急停，已生成工单 WO-20261210-0412 · 待派单' }
  ] },
  { time: '11:58', level: 'w', parts: [
    { text: '观澜站', em: true }, { text: ' 今日收入为 0，连续 3 天无订单 · 掉量规则触发' }
  ] },
  { time: '11:41', level: 'f', parts: [
    { text: '龙岗大运站', em: true }, { text: ' ' }, { text: '#B02 枪', em: true },
    { text: ' 通信超时 6 次 / 10min · 最近心跳 11:35' }
  ] },
  { time: '11:20', level: 'w', parts: [
    { text: '宝安测试电单车站', em: true }, { text: ' 在线率 62.5%，低于阈值 80% · 8 枪中 3 枪离线' }
  ] },
  { time: '10:52', level: 'i', parts: [
    { text: '坪山测试站', em: true }, { text: ' 计量异常告警已自愈，无需处理 · 恢复于 11:04' }
  ] },
  { time: '10:37', level: 'w', parts: [
    { text: '福永物流园站', em: true }, { text: ' 利用率环比下降 41% · 对比近 7 日同时段' }
  ] }
]

export const rank = {
  tabs: ['收入', '电量', '利用率'],
  rows: [
    { name: '宝安机场汽车充电站', value: '¥ 4,182', sub: '▲ 8.2%', ratio: 100 },
    { name: '南山科技园站', value: '¥ 3,940', sub: '▲ 3.1%', ratio: 94 },
    { name: '宝安区人民政府停车场', value: '¥ 3,268', sub: '▼ 1.4%', ratio: 78 },
    { name: '坪山测试汽车充电站', value: '¥ 2,915', sub: '▲ 12.6%', ratio: 70 },
    { name: '沙井中心站', value: '¥ 2,204', sub: '▲ 2.8%', ratio: 53 },
    { name: '龙华壹方城充电站', value: '¥ 1,986', sub: '▼ 6.3%', ratio: 47 },
    { name: '福永物流园站', value: '¥ 1,472', sub: '▼ 9.1%', ratio: 35 },
    { name: '西乡固戍站', value: '¥ 1,108', sub: '▲ 0.9%', ratio: 26 }
  ]
}

export const duty = {
  segments: [
    { label: '充电中', pct: 42, color: 'accent', showText: true },
    { label: '空闲', pct: 51, color: '#2b3540', textColor: '#a9b4c0' },
    { label: '故障', pct: 4, color: 'danger', text: '4' },
    { label: '离线', pct: 3, color: 'warn' }
  ],
  zero: [
    { name: '坪山测试站', days: '3 天', loss: '≈ ¥1,240' },
    { name: '龙华民治站', days: '5 天', loss: '≈ ¥2,860' },
    { name: '观澜站', days: '3 天', loss: '≈ ¥980' }
  ],
  faults: {
    total: 37,
    parts: [
      { label: '通信超时', count: 17, pct: 46 },
      { label: '急停', count: 10, pct: 27 },
      { label: '计量异常', count: 6, pct: 16 },
      { label: '硬件', count: 4, pct: 11 }
    ]
  }
}

export default { kpi, stations, mapStats, detail, alerts, rank, duty }
