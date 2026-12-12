/**
 * 商户经营大屏演示数据（平台视角；接口未就绪时的兜底）
 * 真实接口：/api/web/visual/screen/merchant/snapshot，见 src/api/screen/merchant.js
 */

function pad(n) {
  return String(n).padStart(2, '0')
}

/** 最近 count 天，格式 yyyy-MM-dd（与后端一致） */
function buildDays(count) {
  const list = []
  const now = new Date()
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    list.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`)
  }
  return list
}

const TREND_DAYS = buildDays(30)
const USER_DAYS = buildDays(14)

export const kpi = [
  { label: '商户数', en: 'MERCHANTS', value: '18', unit: '家', sub: '近 30 天有账单', accent: true },
  { label: '活跃商户', en: 'ACTIVE', value: '12', unit: '家', sub: '近 30 天有订单' },
  { label: 'GMV', en: 'GMV ¥', value: '1,284,600', sub: '订单总额 · 近 30 天',
    tip: 'GMV = 统计周期内用户实付的充电订单总额（含电费 + 服务费），近 30 天累计，和顶部 KPI 同口径' },
  { label: '平台抽成', en: 'COMMISSION ¥', value: '96,340', delta: '7.5%', deltaTone: 'up', sub: '占 GMV',
    tip: '平台从订单分成中获得的抽成（结算台账口径），已扣除，不属于商户实收' },
  { label: '已结算', en: 'SETTLED ¥', value: '1,040,520', sub: '商户实收 1,284,600' },
  { label: '待结算', en: 'PENDING ¥', value: '29,320', sub: '实收 − 抽成 − 三方 − 已结算', danger: true,
    tip: '还没结算给商户的钱 = 商户实收（账单：用户实付汇总）− 平台抽成 − 三方分账 − 已结算' }
]

export const rank = {
  tabs: ['收入', '电量'],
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
  days: TREND_DAYS,
  // 30 天合计约 128 万，与 KPI 的 GMV 口径一致
  bars: TREND_DAYS.map((_, i) => Math.round(35000 + (i % 7) * 3200)),
  line: TREND_DAYS.map((_, i) => 8 + (i % 5))
}

export const composition = {
  donut: [
    { label: '商户已分账', value: '¥ 1,040,520', pct: 80.0, color: '#2FCB77' },
    { label: '平台抽成', value: '¥ 96,340', pct: 7.4, color: '#5BE39B' },
    { label: '三方分账', value: '¥ 118,420', pct: 9.1, color: '#5EA9FF' },
    { label: '其他/未分账', value: '¥ 45,360', pct: 3.5, color: '#3A4550' }
  ],
  centerValue: '¥1,300,640',
  centerLabel: '出账合计',
  pay: [
    { name: '微信支付', amount: '¥ 802,140', pct: '63.7%' },
    { name: '支付宝', amount: '¥ 279,940', pct: '22.2%' },
    { name: '账户余额', amount: '¥ 123,320', pct: '9.8%' },
    { name: '互联互通', amount: '¥ 53,960', pct: '4.3%' }
  ]
}

const USER_BARS = USER_DAYS.map((_, i) => 120 + ((i * 13) % 70))
const USER_NEW = USER_DAYS.map((_, i) => 8 + ((i * 7) % 12))
const USER_SUM = USER_BARS.reduce((a, b) => a + b, 0)
const USER_NEW_SUM = USER_NEW.reduce((a, b) => a + b, 0)

export const users = {
  chart: { days: USER_DAYS, bars: USER_BARS, line: USER_NEW },
  tiles: [
    { label: '近 14 天新增', value: String(USER_NEW_SUM), meta: '首次充电用户' },
    { label: '活跃用户', value: USER_SUM.toLocaleString('en-US'), meta: '日去重之和' },
    { label: '日均活跃', value: (USER_SUM / USER_DAYS.length).toFixed(1), meta: '人/天' },
    { label: '峰值活跃', value: String(Math.max(...USER_BARS)), meta: '单日最高' }
  ]
}

export const marketing = {
  tiles: [
    { label: '发券', value: '4,180', meta: '张' },
    { label: '核销率', value: '74.8%', meta: '核销 3,126 次' },
    { label: '补贴成本', value: '¥ 46,280', meta: '订单优惠成本', tone: 'bad' },
    { label: '补贴 ROI', value: '3.20×', meta: '核销订单实收 / 补贴' }
  ],
  topActivities: [
    { label: '周末充电立减', meta: '让利 ¥18,420', value: 1240, display: '1,240 次', pct: 100 },
    { label: '新用户首单券', meta: '让利 ¥9,860', value: 860, display: '860 次', pct: 69 },
    { label: '会员日 8 折', meta: '让利 ¥7,420', value: 512, display: '512 次', pct: 41 },
    { label: '夜间谷时优惠', meta: '让利 ¥5,180', value: 318, display: '318 次', pct: 26 },
    { label: '企业客户满减', meta: '让利 ¥4,120', value: 196, display: '196 次', pct: 16 }
  ]
}

export const health = {
  donut: [
    { label: '正常', value: '12 家', pct: 67, color: '#2FCB77' },
    { label: '零收入', value: '3 家', pct: 17, color: '#FF5C3D' },
    { label: '掉量', value: '2 家', pct: 11, color: '#FFC24B' },
    { label: '有故障', value: '1 家', pct: 5, color: '#5EA9FF' }
  ],
  tiles: [
    { label: '商户总数', value: '18', meta: '当日有站点数据' },
    { label: '零收入', value: '3', meta: '当日收入为 0', tone: 'bad' },
    { label: '掉量', value: '2', meta: '触发掉量标记', tone: 'bad' },
    { label: '有故障', value: '1', meta: '含故障枪站点', tone: 'bad' }
  ]
}

export default { kpi, rank, trend, composition, users, marketing, health }
