/**
 * 收益结算大屏演示数据（接口未就绪时兜底）
 * 真实接口：/api/web/visual/screen/finance/*
 */
export const kpi = [
  { label: '最新日收入', en: 'REVENUE ¥', value: '32,764', sub: '数据日 2026-12-10', accent: true },
  { label: '近 30 天收入', en: 'MTD ¥', value: '1,284,600', sub: '2026-11-11 ~ 2026-12-10' },
  { label: '平台抽成', en: 'COMMISSION ¥', value: '96,340', delta: '7.5%', deltaTone: 'up', sub: '占收入' },
  { label: '商户分成', en: 'MERCHANT ¥', value: '742,860', delta: '57.8%', deltaTone: 'up', sub: '占收入' },
  { label: '三方分账', en: 'THIRD PARTY ¥', value: '118,420', delta: '9.2%', deltaTone: 'flat', sub: '占收入' },
  { label: '待结算', en: 'PENDING ¥', value: '302,380', sub: '实收 − 已分账', danger: true }
]

export const trend = {
  days: [
    '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14', '2026-11-15', '2026-11-16',
    '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22',
    '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28',
    '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04',
    '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'
  ],
  bars: [
    31000, 34000, 29000, 36000, 41000, 44000, 38000, 33000, 42000, 47000,
    52000, 49000, 44000, 51000, 58000, 63000, 57000, 54000, 61000, 68000,
    74000, 71000, 66000, 75000, 82000, 88000, 83000, 79000, 86000, 96000
  ],
  line: [
    2300, 2500, 2200, 2700, 3100, 3300, 2900, 2500, 3200, 3500,
    3900, 3700, 3300, 3800, 4400, 4700, 4300, 4100, 4600, 5100,
    5600, 5300, 5000, 5600, 6200, 6600, 6200, 5900, 6500, 7200
  ]
}

export const composition = {
  donut: [
    { label: '电费', value: '¥ 782,400', pct: 60.9, color: '#2FCB77' },
    { label: '服务费', value: '¥ 386,220', pct: 30.1, color: '#5BE39B' },
    { label: '占位费', value: '¥ 78,640', pct: 6.1, color: '#5EA9FF' },
    { label: '预约费', value: '¥ 24,200', pct: 1.9, color: '#FFC24B' },
    { label: '其他', value: '¥ 13,140', pct: 1.0, color: '#3A4550' }
  ],
  centerValue: '¥1,284,600',
  centerLabel: '用户实付',
  pay: [
    { name: '微信支付', amount: '¥ 802,140', pct: '62.4%' },
    { name: '支付宝', amount: '¥ 279,940', pct: '21.8%' },
    { name: '账户余额', amount: '¥ 123,320', pct: '9.6%' },
    { name: '互联互通', amount: '¥ 53,960', pct: '4.2%' }
  ]
}

export const split = {
  donut: [
    { label: '商户分成', value: '¥ 742,860', pct: 57.8, color: '#2FCB77' },
    { label: '平台抽成', value: '¥ 96,340', pct: 7.5, color: '#5BE39B' },
    { label: '三方分账', value: '¥ 118,420', pct: 9.2, color: '#5EA9FF' },
    { label: '通道费', value: '¥ 24,600', pct: 1.9, color: '#FFC24B' },
    { label: '退款调减', value: '¥ 8,420', pct: 0.7, color: '#FF5C3D' },
    { label: '其他/未分账', value: '¥ 293,960', pct: 22.9, color: '#3A4550' }
  ],
  centerValue: '¥1,284,600',
  centerLabel: '用户实付'
}

export const settlement = {
  asOf: '2026-12-10',
  totalValue: '¥ 1,284,600',
  tiles: [
    { label: '出账合计', value: '¥ 1,292,880', meta: '近 30 天' },
    { label: '已分账', value: '¥ 982,220', meta: '商户/抽成/三方/通道' },
    { label: '未分账', value: '¥ 302,380', meta: '已出账待分账', tone: 'bad' },
    { label: '未出账', value: '¥ 0', meta: '实收未出账' }
  ],
  segments: [
    { label: '已分账', value: '¥ 982,220', pct: 76.5, color: '#2FCB77' },
    { label: '未分账', value: '¥ 302,380', pct: 23.5, color: '#FFC24B' },
    { label: '未出账', value: '¥ 0', pct: 0, color: '#5EA9FF' }
  ]
}

export const cost = {
  periodKey: '2026-11',
  tiles: [
    { label: '电损金额', value: '¥ 19,727', meta: '账期 2026-11' },
    { label: '电损率', value: '4.86%', meta: '损耗电量 / 抄见电量' },
    { label: '通道费', value: '¥ 24,600', meta: '商户+三方通道费' },
    { label: '三方通道费', value: '¥ 6,840', meta: '三方分账通道' }
  ],
  lossStations: [
    { label: '沙井中心站', meta: '电损率 9.60%', value: 6820, display: '¥ 6,820', tone: 'red', pct: 100 },
    { label: '福永物流园站', meta: '电损率 6.20%', value: 5140, display: '¥ 5,140', tone: 'red', pct: 75 },
    { label: '宝安区人民政府停车场', meta: '电损率 4.80%', value: 3260, display: '¥ 3,260', tone: 'warn', pct: 48 },
    { label: '龙华壹方城充电站', meta: '电损率 4.10%', value: 2480, display: '¥ 2,480', tone: 'warn', pct: 36 },
    { label: '坪山测试汽车充电站', meta: '电损率 3.20%', value: 2027, display: '¥ 2,027', tone: 'warn', pct: 30 }
  ]
}

export const rank = {
  tabs: ['收入', '平台抽成'],
  rows: [
    { name: '宝安机场汽车充电站', value: '¥ 65,420', sub: '4,182 单', ratio: 100 },
    { name: '南山科技园站', value: '¥ 61,880', sub: '3,940 单', ratio: 95 },
    { name: '宝安区人民政府停车场', value: '¥ 51,260', sub: '3,268 单', ratio: 78 },
    { name: '坪山测试汽车充电站', value: '¥ 45,780', sub: '2,915 单', ratio: 70 },
    { name: '沙井中心站', value: '¥ 34,620', sub: '2,204 单', ratio: 53 },
    { name: '龙华壹方城充电站', value: '¥ 31,180', sub: '1,986 单', ratio: 48 },
    { name: '福永物流园站', value: '¥ 23,140', sub: '1,472 单', ratio: 35 },
    { name: '西乡固戍站', value: '¥ 17,420', sub: '1,108 单', ratio: 27 }
  ]
}

export const rankCommission = {
  tabs: ['收入', '平台抽成'],
  rows: [
    { name: '宝安机场汽车充电站', value: '¥ 4,907', sub: '抽成率 7.5%', ratio: 100 },
    { name: '南山科技园站', value: '¥ 4,641', sub: '抽成率 7.5%', ratio: 95 },
    { name: '宝安区人民政府停车场', value: '¥ 3,845', sub: '抽成率 7.5%', ratio: 78 },
    { name: '坪山测试汽车充电站', value: '¥ 3,434', sub: '抽成率 7.5%', ratio: 70 },
    { name: '沙井中心站', value: '¥ 2,597', sub: '抽成率 7.5%', ratio: 53 },
    { name: '龙华壹方城充电站', value: '¥ 2,339', sub: '抽成率 7.5%', ratio: 48 },
    { name: '福永物流园站', value: '¥ 1,736', sub: '抽成率 7.5%', ratio: 35 },
    { name: '西乡固戍站', value: '¥ 1,307', sub: '抽成率 7.5%', ratio: 27 }
  ]
}

export default { kpi, trend, composition, split, settlement, cost, rank, rankCommission }
