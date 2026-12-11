/**
 * 收益结算大屏演示数据（接口未就绪时兜底）
 * 真实接口：/api/web/visual/screen/finance/*
 */
export const kpi = [
  { label: '今日收入', en: 'REVENUE ¥', value: '32,764', delta: '▲ 8.1%', deltaTone: 'up', sub: '客单 15.2 元', accent: true, spark: [3, 9, 15, 21, 26, 30, 32.7] },
  { label: '本月收入', en: 'MTD ¥', value: '1,284,600', delta: '▲ 12.4%', deltaTone: 'up', sub: '达成 84.2%', spark: [62, 71, 68, 84, 92, 88, 100, 108, 96, 114, 121, 128.5] },
  { label: '平台抽成', en: 'COMMISSION', value: '96,340', delta: '7.5%', deltaTone: 'up', sub: '抽成率', spark: [6, 7, 6.8, 8, 8.6, 8.2, 9.1, 9.4, 8.9, 9.2, 9.5, 9.63] },
  { label: '商户分成', en: 'MERCHANT', value: '742,860', delta: '57.5%', deltaTone: 'up', sub: '已结算 81.0%', spark: [52, 58, 55, 62, 66, 64, 70, 74, 72, 76, 79, 81] },
  { label: '三方分账', en: 'THIRD PARTY', value: '118,420', delta: '9.2%', deltaTone: 'flat', sub: '4 家渠道', spark: [8, 9, 8.6, 9.4, 9.8, 9.6, 10.2, 10.6, 10.4, 11, 11.4, 11.8] },
  { label: '退款', en: 'REFUND ¥', value: '8,420', delta: '▲ 12 笔', deltaTone: 'down', sub: '占收入 0.65%', danger: true, spark: [0.3, 0.5, 0.4, 0.6, 0.7, 0.6, 0.8, 0.9, 0.75, 0.9, 1.0, 1.1] }
]

export const trend = {
  bars: [31, 34, 29, 36, 41, 44, 38, 33, 42, 47, 52, 49, 44, 51, 58, 63, 57, 54, 61, 68, 74, 71, 66, 75, 82, 88, 83, 79, 86, 96],
  line2: [3.3, 6.7, 10, 13.3, 16.7, 20, 23.3, 26.7, 30, 33.3, 36.7, 40, 43.3, 46.7, 50, 53.3, 56.7, 60, 63.3, 66.7, 70, 73.3, 76.7, 80, 83.3, 86.7, 90, 93.3, 96.7, 100],
  maxBar: 105,
  maxLine: 105,
  axisLabels: ['11-11', '11-16', '11-21', '11-26', '12-01', '12-06', '12-10'],
  markIndex: 29,
  markTitle: '12-10',
  markValue: '日收入 ¥ 32,764',
  markSub: '累计 128.5 万',
  targetPct: '目标进度 84.2%'
}

export const composition = {
  donut: [
    { label: '电费', value: '¥ 782,400', pct: 60.9, color: '#2FCB77' },
    { label: '服务费', value: '¥ 386,220', pct: 30.1, color: '#5BE39B' },
    { label: '停车费', value: '¥ 78,640', pct: 6.1, color: '#5EA9FF' },
    { label: '其他', value: '¥ 37,340', pct: 2.9, color: '#3A4550' }
  ],
  center: '¥128.5万',
  centerLabel: '本月收入',
  payColumns: [
    { key: 'name', title: '', width: '1fr' },
    { key: 'amount', title: '金额', width: '110px', align: 'right' },
    { key: 'pct', title: '占比', width: '56px', align: 'right' }
  ],
  pay: [
    { name: '微信支付', amount: '¥ 802,140', pct: '62.4%' },
    { name: '支付宝', amount: '¥ 279,940', pct: '21.8%' },
    { name: '账户余额', amount: '¥ 123,320', pct: '9.6%' },
    { name: '互联互通', amount: '¥ 53,960', pct: '4.2%' }
  ]
}

export const periods = {
  total: 4,
  columns: [
    { key: 'name', title: '商户 / 期次', type: 'sub', subKey: 'period' },
    { key: 'status', title: '状态', type: 'chip', width: '84px' },
    { key: 'amount', title: '金额', width: '84px', align: 'right' }
  ],
  rows: [
    { name: '深圳市城投充电运营', period: '2026-11 期', status: '已结算', statusTone: 'lime', amount: '¥ 386,420' },
    { name: '宝安交投新能源', period: '2026-11 期', status: '待确认', statusTone: 'amber', amount: '¥ 274,180' },
    { name: '龙华智慧停车', period: '2026-11 期', status: '差异待核', statusTone: 'red', amount: '¥ 208,640' },
    { name: '前海绿色出行', period: '2026-11 期', status: '待确认', statusTone: 'amber', amount: '¥ 164,980' },
    { name: '坪山城发能源', period: '2026-11 期', status: '已开票', statusTone: 'lime', amount: '¥ 96,420' },
    { name: '光明公交充电', period: '2026-10 期', status: '已逾期', statusTone: 'red', amount: '¥ 72,180' }
  ]
}

export const split = {
  totalLabel: '用户实付合计',
  total: '¥ 1,292,880',
  segments: [
    { label: '商户分成', value: '¥ 742,860', pct: 57.5, color: '#2FCB77' },
    { label: '电费成本', value: '¥ 335,260', pct: 25.9, color: '#2A343E', dark: true },
    { label: '三方分账', value: '¥ 118,420', pct: 9.2, color: '#5EA9FF' },
    { label: '平台抽成', value: '¥ 96,340', pct: 7.4, color: '#5BE39B' }
  ]
}

export const stationProfit = {
  columns: [
    { key: 'name', title: '站点', width: '1fr' },
    { key: 'orders', title: '订单', width: '62px', align: 'right' },
    { key: 'income', title: '收入', width: '84px', align: 'right' },
    { key: 'loss', title: '电损率', type: 'chip', width: '62px', align: 'right' }
  ],
  rows: [
    { name: '宝安机场汽车充电站', orders: '4,182', income: '¥ 65,420', loss: '2.1%', lossTone: '' },
    { name: '南山科技园站', orders: '3,940', income: '¥ 61,880', loss: '2.4%', lossTone: '' },
    { name: '宝安区人民政府停车场', orders: '3,268', income: '¥ 51,260', loss: '4.8%', lossTone: 'amber' },
    { name: '坪山测试汽车充电站', orders: '2,915', income: '¥ 45,780', loss: '3.2%', lossTone: '' },
    { name: '沙井中心站', orders: '2,204', income: '¥ 34,620', loss: '9.6%', lossTone: 'red' },
    { name: '龙华壹方城充电站', orders: '1,986', income: '¥ 31,180', loss: '3.9%', lossTone: '' },
    { name: '福永物流园站', orders: '1,472', income: '¥ 23,140', loss: '5.2%', lossTone: 'amber' },
    { name: '西乡固戍站', orders: '1,108', income: '¥ 17,420', loss: '2.8%', lossTone: '' }
  ]
}

export const risk = {
  refunds: [
    { name: '南山科技园站', type: '订单退款', amount: '-¥420', time: '12-10 11:20' },
    { name: '宝安机场汽车充电站', type: '订单退款', amount: '-¥180', time: '12-10 09:46' },
    { name: '龙华壹方城充电站', type: '结算冲正', amount: '-¥1,260', time: '12-09 18:02' }
  ],
  lossTop: [
    { name: '沙井中心站', value: '9.6%', meta: '阈值 5%' },
    { name: '福永物流园站', value: '5.2%', meta: '阈值 5%' },
    { name: '宝安区人民政府停车场', value: '4.8%', meta: '接近阈值' }
  ]
}

export default { kpi, trend, composition, periods, split, stationProfit, risk }
