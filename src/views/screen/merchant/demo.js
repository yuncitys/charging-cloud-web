/**
 * 商户大屏演示数据（接口未就绪时兜底，数值与设计稿一致）
 * 真实接口：/api/web/visual/screen/merchant/*
 */
export const kpi = [
  { label: '商户总数', en: 'MERCHANTS', value: '18', unit: '家', delta: '▲ 2', deltaTone: 'up', sub: '本月新增 · 活跃 12', accent: true, spark: [14, 15, 15, 16, 16, 17, 18] },
  { label: '本月 GMV', en: 'GMV ¥', value: '1,284,600', delta: '▲ 12.4%', deltaTone: 'up', sub: '环比上月', spark: [62, 71, 68, 84, 92, 88, 100, 108, 96, 114, 121, 128.5] },
  { label: '平台抽成', en: 'COMMISSION', value: '96,340', delta: '7.5%', deltaTone: 'up', sub: '抽成率 · 环比 +0.3pt', spark: [6, 7, 6.8, 8, 8.6, 8.2, 9.1, 9.4, 8.9, 9.2, 9.5, 9.63] },
  { label: '已到账', en: 'SETTLED ¥', value: '942,180', delta: '▲ 9.8%', deltaTone: 'up', sub: '到账率 73.3%', spark: [70, 74, 73, 79, 82, 80, 86, 88, 85, 90, 93, 94.2] },
  { label: '待结算', en: 'PENDING ¥', value: '246,080', delta: '▲ 14 天', deltaTone: 'warn', sub: '平均账期 9.2 天', spark: [18, 20, 19, 22, 21, 24, 23, 25, 24, 26, 25, 24.6] },
  { label: '对账差异', en: 'DIFF ¥', value: '3,180', delta: '▲ 2 笔', deltaTone: 'down', sub: '涉及 2 个商户', danger: true, spark: [0.8, 1.2, 1.0, 1.8, 1.4, 2.2, 1.9, 2.6, 2.4, 2.8, 3.0, 3.18] }
]

export const rank = {
  tabs: ['收入', '电量', '环比'],
  rows: [
    { name: '深圳市城投充电运营有限公司', value: '¥ 386,420', sub: '12 站 · ▲ 9.4%', ratio: 100 },
    { name: '宝安交投新能源', value: '¥ 274,180', sub: '8 站 · ▲ 12.8%', ratio: 71 },
    { name: '龙华智慧停车运营中心', value: '¥ 208,640', sub: '6 站 · ▼ 3.2%', ratio: 54 },
    { name: '前海绿色出行科技', value: '¥ 164,980', sub: '5 站 · ▲ 21.6%', ratio: 43 },
    { name: '坪山城发能源', value: '¥ 96,420', sub: '4 站 · ▲ 2.1%', ratio: 25 },
    { name: '光明公交充电服务', value: '¥ 72,180', sub: '3 站 · ▼ 8.7%', ratio: 19 },
    { name: '大鹏文旅充电', value: '¥ 51,360', sub: '2 站 · ▲ 5.3%', ratio: 13 },
    { name: '盐田港物流充电', value: '¥ 30,420', sub: '2 站 · ▼ 12.4%', ratio: 8 }
  ]
}

export const trend = {
  bars: [38, 41, 36, 44, 48, 52, 46, 43, 50, 56, 61, 58, 54, 62, 68, 72, 66, 63, 70, 76, 81, 78, 74, 82, 88, 92, 86, 83, 90, 96],
  line: [9, 9, 8, 10, 10, 11, 11, 10, 11, 12, 12, 12, 11, 12, 13, 13, 12, 12, 13, 13, 14, 14, 13, 14, 15, 15, 14, 14, 15, 16],
  maxBar: 112,
  maxLine: 20,
  axisLabels: ['11-11', '11-16', '11-21', '11-26', '12-01', '12-06', '12-10'],
  markIndex: 29,
  markTitle: '12-10',
  markValue: 'GMV ¥ 96.4 万',
  markSub: '活跃 16 家'
}

export const todo = {
  total: 6,
  columns: [
    { key: 'name', title: '商户 / 事项', type: 'sub', subKey: 'item' },
    { key: 'status', title: '状态', type: 'chip', width: '104px' },
    { key: 'amount', title: '金额', width: '92px', align: 'right' },
    { key: 'action', title: '', type: 'action', width: '56px', align: 'right' }
  ],
  rows: [
    { name: '宝安交投新能源', item: '对账期次 2026-11', status: '待确认', statusTone: 'amber', amount: '¥ 274,180', action: '去处理' },
    { name: '龙华智慧停车运营中心', item: '对账期次 2026-11', status: '差异待核', statusTone: 'red', amount: '¥ 208,640', action: '去处理' },
    { name: '前海绿色出行科技', item: '对账期次 2026-11', status: '待确认', statusTone: 'amber', amount: '¥ 164,980', action: '去处理' },
    { name: '深圳市城投充电运营', item: '开票申请', status: '待开票', amount: '¥ 386,420', action: '去处理' },
    { name: '坪山城发能源', item: '开票申请', status: '待开票', amount: '¥ 96,420', action: '去处理' },
    { name: '光明公交充电服务', item: '对账期次 2026-11', status: '待确认', statusTone: 'amber', amount: '¥ 72,180', action: '去处理' }
  ]
}

export const composition = {
  funnel: [
    { label: '用户实付订单', value: '18,420 笔 · ¥1,292,880', pct: 100, rate: '100%' },
    { label: '出账金额', value: '¥1,284,600', pct: 99.4, rate: '99.4%' },
    { label: '已结算', value: '¥1,040,520', pct: 81.0, rate: '81.0%' },
    { label: '已到账', value: '¥942,180', pct: 73.3, rate: '73.3%' }
  ],
  funnelNotes: ['订单→出账流失 0.6%', '出账→到账 待结算 ¥246,080'],
  donut: [
    { label: '电费', value: '¥ 782,400', pct: 60.9, color: '#2FCB77' },
    { label: '服务费', value: '¥ 386,220', pct: 30.1, color: '#5BE39B' },
    { label: '停车费', value: '¥ 78,640', pct: 6.1, color: '#5EA9FF' },
    { label: '其他', value: '¥ 37,340', pct: 2.9, color: '#3A4550' }
  ],
  donutCenter: '¥128.5万',
  donutCenterLabel: '本月收入',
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

export const marketing = {
  tiles: [
    { label: '活动补贴', value: '¥ 46,280', meta: '18 场活动' },
    { label: '核销率', value: '68.4%', meta: '券核销 4,182 张' },
    { label: '补贴 ROI', value: '3.2×', meta: '每 1 元拉动 3.2 元' }
  ],
  abnormal: [
    { name: '观澜站 · 深圳城投', reason: '连续 3 天零收入', tone: 'warn', tag: '异常' },
    { name: '龙华民治站 · 龙华智慧停车', reason: '对账差异 ¥3,180', tone: 'red', tag: '差异' },
    { name: '盐田港物流充电', reason: '收入环比 -12.4%', tone: 'warn', tag: '异常' },
    { name: '光明公交充电服务', reason: '连续 2 天零订单', tone: 'warn', tag: '异常' }
  ]
}

export default { kpi, rank, trend, todo, composition, marketing }
