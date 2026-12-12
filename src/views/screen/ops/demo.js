/**
 * 运维值班大屏演示数据（接口未就绪时兜底）
 * 真实接口：/api/web/visual/screen/ops/*
 */
export const kpi = [
  { label: '设备在线率', en: 'ONLINE', value: '98.0', unit: '%', delta: '▲ 0.6pt', deltaTone: 'up', sub: '1,842 / 1,879 把', accent: true, spark: [96, 97, 97.5, 98, 97.2, 98.4, 98] },
  { label: '故障枪', en: 'FAULT GUNS', value: '37', unit: '把', delta: '▲ 5', deltaTone: 'down', sub: '涉及 6 个站点', danger: true, spark: [18, 21, 26, 31, 28, 34, 37] },
  { label: '待处理工单', en: 'OPEN TICKETS', value: '12', unit: '单', delta: '待派 5', deltaTone: 'warn', sub: '处理中 7', spark: [16, 15, 14, 13, 15, 13, 12] },
  { label: '超时工单', en: 'OVERDUE', value: '2', unit: '单', delta: '最长 26.4h', deltaTone: 'down', sub: 'SLA 24h', danger: true, spark: [1, 1, 0, 1, 2, 1, 2] },
  { label: '平均处理时长', en: 'MTTR', value: '2.4', unit: 'h', delta: '▼ 0.5h', deltaTone: 'up', sub: '较上周', spark: [3.4, 3.2, 3.0, 2.9, 2.7, 2.6, 2.4] },
  { label: '最近 24H 告警', en: 'ALARMS', value: '46', unit: '条', delta: '故障 17', deltaTone: 'warn', sub: '预警 21 · 信息 8', spark: [6, 12, 18, 24, 28, 32, 38, 41, 44, 46] }
]

export const stations = [
  { id: 1401, name: '宝安机场测试单车充电站', lng: 113.79819, lat: 22.650926, level: 'ok', guns: 12, faults: 0 },
  { id: 1402, name: '宝安测试电单车充电站', lng: 113.881255, lat: 22.554329, level: 'warn', guns: 8, faults: 2 },
  { id: 1403, name: '宝安机场汽车充电站', lng: 113.79819, lat: 22.650926, level: 'ok', guns: 24, faults: 0 },
  { id: 1404, name: '宝安区人民政府停车场', lng: 113.88194, lat: 22.555607, level: 'ok', guns: 16, faults: 0 },
  { id: 1405, name: '坪山测试汽车充电站', lng: 114.347245, lat: 22.713696, level: 'ok', guns: 20, faults: 0 },
  { id: 1406, name: '龙华壹方城充电站', lng: 113.887809, lat: 22.552196, level: 'ok', guns: 12, faults: 1 },
  { id: 1407, name: '龙华民治站', lng: 113.9, lat: 22.62, level: 'fault', guns: 8, faults: 8,
    card: [
      { label: '故障枪', value: '8 / 8', tone: 'danger' },
      { label: '待处理工单', value: '3' },
      { label: '持续时长', value: '26.4h' },
      { label: '状态', value: '超时', tone: 'danger' }
    ] },
  { id: 1408, name: '福永物流园站', lng: 113.75, lat: 22.6, level: 'warn', guns: 10, faults: 2 },
  { id: 1409, name: '西乡固戍站', lng: 113.78, lat: 22.62, level: 'ok', guns: 6, faults: 0 },
  { id: 1410, name: '南山科技园站', lng: 113.95, lat: 22.54, level: 'ok', guns: 14, faults: 0 },
  { id: 1411, name: '观澜站', lng: 114.06, lat: 22.7, level: 'warn', guns: 8, faults: 3 },
  { id: 1412, name: '龙岗大运站', lng: 114.22, lat: 22.68, level: 'fault', guns: 4, faults: 7,
    card: [
      { label: '故障枪', value: '7', tone: 'danger' },
      { label: '待处理工单', value: '2' },
      { label: '持续时长', value: '25.1h' },
      { label: '状态', value: '超时', tone: 'danger' }
    ] },
  { id: 1413, name: '沙井中心站', lng: 113.82, lat: 22.73, level: 'ok', guns: 10, faults: 0 },
  { id: 1414, name: '坂田站', lng: 114.06, lat: 22.63, level: 'ok', guns: 6, faults: 1 }
]

export const mapStats = [
  { label: '故障站', value: '6', tone: 'danger' },
  { label: '受影响枪', value: '37' },
  { label: '待处理工单', value: '7', tone: 'warn' }
]

export const alerts = [
  { time: '12:03', level: 'f', parts: [{ text: '龙华民治站', em: true }, { text: ' ' }, { text: '#A03 枪', em: true }, { text: ' 上报急停' }], meta: '工单 WO-0412 待派单 · 已超时 26.4h' },
  { time: '11:58', level: 'f', parts: [{ text: '龙岗大运站', em: true }, { text: ' 7 把枪同时离线，疑似网关断连' }], meta: '已通知运维 · 未派单' },
  { time: '11:41', level: 'f', parts: [{ text: '龙岗大运站', em: true }, { text: ' ' }, { text: '#B02 枪', em: true }, { text: ' 通信超时 6 次 / 10min' }], meta: '最近心跳 11:35' },
  { time: '11:20', level: 'w', parts: [{ text: '宝安测试电单车站', em: true }, { text: ' 在线率 62.5%，低于阈值 80%' }], meta: '8 枪中 3 枪离线' },
  { time: '11:02', level: 'w', parts: [{ text: '观澜站', em: true }, { text: ' ' }, { text: '#A11 枪', em: true }, { text: ' 计量异常，偏差 12%' }], meta: '已自动降功率运行' }
]

export const tickets = {
  openedToday: 14,
  closedToday: 9,
  columns: [
    {
      title: '待派单',
      count: 5,
      cards: [
        { title: '龙华民治站 #A03 急停', meta: 'WO-0412 · 超时 26.4h', tone: 'f' },
        { title: '龙岗大运站 7 枪断连', meta: 'WO-0418 · 超时 25.1h', tone: 'f' },
        { title: '观澜站 #A11 计量异常', meta: 'WO-0421' },
        { title: '坪山站 #B04 离线', meta: 'WO-0424' },
        { title: '沙井站 #A02 通信', meta: 'WO-0427' }
      ]
    },
    {
      title: '处理中',
      count: 7,
      cards: [
        { title: '龙华民治站 #A11 计量', meta: '张伟 · 到场 11:20' },
        { title: '福永站 #B07 通信', meta: '李强 · 更换模块' },
        { title: '南山站 #A08 离线', meta: '王涛 · 远程排查' },
        { title: '坂田站 #B03 急停', meta: '张伟 · 待备件' }
      ]
    },
    {
      title: '已关闭',
      count: 2,
      cards: [
        { title: '宝安机场站 #A05', meta: '关闭待确认' },
        { title: '西乡站 #B01', meta: '客户已回访' }
      ]
    },
    {
      title: '已取消',
      count: 9,
      cards: [
        { title: '前海站 #A02 已修复', meta: '用时 1.8h' },
        { title: '新安站 #B06 已自愈', meta: '用时 0.4h' },
        { title: '民治站 #A09 已修复', meta: '用时 2.6h' }
      ]
    }
  ]
}

export const sla = {
  rows: [
    { label: '龙华民治站', meta: '#A03 急停 · WO-0412', display: '26.4h', pct: 100, tone: 'red' },
    { label: '龙岗大运站', meta: '7 枪网关断连 · WO-0418', display: '25.1h', pct: 95, tone: 'red' },
    { label: '观澜站', meta: '#A11 计量异常 · WO-0421', display: '3.2h', pct: 13, tone: 'warn' },
    { label: '龙华民治站', meta: '#A11 计量模块 · WO-0426', display: '2.6h', pct: 11, tone: 'warn' },
    { label: '福永物流园站', meta: '#B07 通信超时 · WO-0430', display: '1.8h', pct: 8, tone: 'warn' },
    { label: '沙井中心站', meta: '#A02 通信中断 · WO-0433', display: '1.2h', pct: 5, tone: 'warn' },
    { label: '南山科技园站', meta: '#A08 离线 · WO-0435', display: '0.6h', pct: 3, tone: 'warn' }
  ]
}

const ALARM_TYPES = [
  { label: '通信超时', value: 17 },
  { label: '设备离线', value: 11 },
  { label: '急停上报', value: 7 },
  { label: '计量异常', value: 6 },
  { label: '掉量/零收入', value: 5 }
]
const ALARM_TOTAL = ALARM_TYPES.reduce((sum, t) => sum + t.value, 0)
const ALARM_HOURLY = [0, 0, 1, 0, 1, 2, 3, 6, 7, 5, 4, 3, 2, 2, 3, 5, 4, 3, 2, 1, 1, 0, 0, 0]

export const alarmStat = {
  types: ALARM_TYPES.map(t => ({
    label: t.label,
    value: t.value,
    display: `${t.value} 条`,
    pct: Math.max(1, Math.round((t.value / Math.max(...ALARM_TYPES.map(x => x.value))) * 100)),
    tone: 'red'
  })),
  hourly: ALARM_HOURLY,
  peak: '08:00 · 7 条',
  asOf: '2026-12-11',
  total: ALARM_TOTAL
}

export const impact = {
  tiles: [
    { label: '故障工单', value: '164', meta: '近 7 日' },
    { label: '涉及站点', value: '18', meta: '个' },
    { label: '未关闭', value: '12', meta: '待处理/处理中', tone: 'bad' },
    { label: '平均处理', value: '2.4', meta: 'h' }
  ],
  bars: [12, 18, 9, 24, 31, 42, 48],
  axisLabels: ['12-04', '12-05', '12-06', '12-07', '12-08', '12-09', '12-10'],
  maxBar: 50,
  asOf: '2026-12-10'
}

export default { kpi, stations, mapStats, alerts, tickets, sla, alarmStat, impact }
