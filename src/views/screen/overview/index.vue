<template>
  <ScreenShell
    title="平台总览"
    en="platform overview"
    meta="全国 · 今日"
    @theme-change="onThemeChange"
  >
    <section class="kpis">
      <KpiTile v-for="item in kpi" :key="item.label" v-bind="item" />
    </section>

    <section class="grid overview-grid">
      <ScreenPanel class="p-daily" title="每日数据走势" meta="近 30 天">
        <BarLineChart
          :bars="dailyChart.bars"
          :line="dailyChart.line"
          :max-bar="dailyChart.maxBar"
          :max-line="dailyChart.maxLine"
          :legend="[
            { label: '交易金额（元）', type: 'bar' },
            { label: '订单数', type: 'line' }
          ]"
          :axis-labels="dailyChart.axisLabels"
          clickable
          :tip-titles="dailyChart.tipTitles"
          :tip-lines="dailyTipLines"
          :width="522"
          :height="376"
        />
      </ScreenPanel>

      <ScreenPanel class="p-map" title="全国设备分布" meta="按省份终端数">
        <OverviewMap :theme="theme" />
      </ScreenPanel>

      <ScreenPanel class="p-week" title="近七日充电趋势" meta="近 7 天">
        <BarLineChart
          :bars="weekChart.bars"
          :line="weekChart.line"
          :max-bar="weekChart.maxBar"
          :max-line="weekChart.maxLine"
          :legend="[
            { label: '充电金额（元）', type: 'bar' },
            { label: '订单数', type: 'line' }
          ]"
          :axis-labels="weekChart.axisLabels"
          clickable
          :tip-titles="weekChart.tipTitles"
          :tip-lines="weekTipLines"
          :width="522"
          :height="340"
        />
      </ScreenPanel>

      <ScreenPanel class="p-rank" title="充电站排名" meta="按充电单量 Top20">
        <RankList :rows="rankRows" />
      </ScreenPanel>
    </section>
  </ScreenShell>
</template>

<script>
import ScreenShell from '../components/ScreenShell'
import ScreenPanel from '../components/ScreenPanel'
import KpiTile from '../components/KpiTile'
import BarLineChart from '../components/BarLineChart'
import RankList from '../components/RankList'
import OverviewMap from '../components/OverviewMap'
import {
  getCount,
  getCurve,
  getSevenDayTrendByOrder,
  getListByNetWorkDot
} from '@/api/largeScreen/largeScreen'

const REFRESH_MS = 60000

export default {
  name: 'ScreenOverview',
  components: {
    ScreenShell, ScreenPanel, KpiTile, BarLineChart, RankList, OverviewMap
  },
  data() {
    return {
      theme: 'dark',
      kpi: [],
      daily: { days: [], amount: [], orders: [] },
      week: { days: [], amount: [], orders: [] },
      rankRows: [],
      timer: null,
      loadSeq: 0,
      destroyed: false
    }
  },
  computed: {
    dailyChart() {
      return this.buildChart(this.daily.days, this.daily.amount, this.daily.orders, 6)
    },
    weekChart() {
      return this.buildChart(this.week.days, this.week.amount, this.week.orders, 7)
    }
  },
  created() {
    const query = new URLSearchParams(window.location.search).get('theme')
    let saved = null
    try {
      saved = window.localStorage.getItem('screen-theme')
    } catch (e) {
      saved = null
    }
    this.theme = query === 'light' || query === 'dark' ? query : (saved === 'light' ? 'light' : 'dark')
    this.loadAll()
  },
  mounted() {
    this.startTimer()
    document.addEventListener('visibilitychange', this.onVisibility)
  },
  beforeDestroy() {
    this.destroyed = true
    this.clearTimer()
    document.removeEventListener('visibilitychange', this.onVisibility)
  },
  methods: {
    load(task) {
      return task()
        .then(res => (res && res.code === 200 ? res.data : null))
        .catch(() => null)
    },
    async loadAll() {
      const seq = ++this.loadSeq
      const [count, curve, week, rank] = await Promise.all([
        this.load(() => getCount()),
        this.load(() => getCurve()),
        this.load(() => getSevenDayTrendByOrder()),
        this.load(() => getListByNetWorkDot({ type: 1 }))
      ])
      if (this.destroyed || seq !== this.loadSeq) return
      this.applyCount(count)
      this.applyDaily(curve)
      this.applyWeek(week)
      this.applyRank(rank)
    },
    applyCount(data) {
      const orderList = (data && data.countOrder) || []
      const wx = orderList.find(item => Number(item.orderType) === 1) || {}
      const card = orderList.find(item => Number(item.orderType) === 0) || {}
      const money = (data && data.countOrderMoney) || {}
      const user = (data && data.countUser) || {}
      const todayOrders = Number(wx.currentDay || 0) + Number(card.currentDay || 0)
      this.kpi = [
        { label: '总交易金额', en: 'TOTAL ¥', value: this.formatAmount(money.totalMoeny), sub: '累计', accent: true },
        { label: '本月交易金额', en: 'MTD ¥', value: this.formatAmount(money.currentMonth), sub: '本月' },
        { label: '今日交易金额', en: 'TODAY ¥', value: this.formatAmount(money.currentDay), sub: '今日' },
        { label: '今日订单', en: 'ORDERS', value: String(todayOrders), sub: '扫码 + 刷卡' },
        { label: '用户总数', en: 'USERS', value: String(user.totalUser || 0), sub: '累计' },
        { label: '进行中订单', en: 'ONGOING', value: String((data && data.orderCountByOrderStatus1) || 0), sub: '当前' }
      ]
    },
    applyDaily(data) {
      const rows = Array.isArray(data) ? data : []
      this.daily = {
        days: rows.map(row => row.DAY || ''),
        amount: rows.map(row => Number(row.totalMoney) || 0),
        orders: rows.map(row => Number(row.orderCount) || 0)
      }
    },
    applyWeek(data) {
      const rows = Array.isArray(data) ? data : []
      this.week = {
        days: rows.map(row => row.DAY || ''),
        amount: rows.map(row => Number(row.chargingAmount) || 0),
        orders: rows.map(row => Number(row.chargingOrder) || 0)
      }
    },
    applyRank(data) {
      const rows = Array.isArray(data) ? data : []
      const max = rows.reduce((value, row) => Math.max(value, Number(row.orderCount) || 0), 1)
      this.rankRows = rows.slice(0, 20).map(row => ({
        name: row.networkName || '--',
        value: `${Number(row.orderCount) || 0} 单`,
        sub: `¥ ${this.formatAmount(row.orderMoeny)}`,
        ratio: Math.max(2, Math.round((Number(row.orderCount) || 0) * 100 / max))
      }))
    },
    buildChart(days, amount, orders, labelCount) {
      const maxAmount = Math.max(0, ...amount.map(Number))
      const maxOrders = Math.max(0, ...orders.map(Number))
      return {
        bars: amount.map((value, index) => ({ value: Number(value) || 0, dim: index < amount.length - 7 })),
        line: orders.map(value => Number(value) || 0),
        maxBar: this.niceMax(maxAmount),
        maxLine: this.niceMax(maxOrders),
        axisLabels: this.pickLabels(days, labelCount),
        tipTitles: days.map(day => String(day).slice(5))
      }
    },
    dailyTipLines(index) {
      return [
        { text: `交易 ¥${this.formatAmount((this.daily.amount || [])[index] || 0)}`, tone: 'accent' },
        { text: `订单 ${(this.daily.orders || [])[index] || 0} 单`, tone: 'info' }
      ]
    },
    weekTipLines(index) {
      return [
        { text: `金额 ¥${this.formatAmount((this.week.amount || [])[index] || 0)}`, tone: 'accent' },
        { text: `订单 ${(this.week.orders || [])[index] || 0} 单`, tone: 'info' }
      ]
    },
    niceMax(value) {
      if (!value || value <= 0) return 10
      const exp = Math.pow(10, Math.floor(Math.log10(value)))
      const n = value / exp
      const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
      return Math.max(10, (steps.find(step => n <= step) || 10) * exp)
    },
    pickLabels(days, count) {
      if (!days.length) return []
      if (days.length <= count) return days.map(day => String(day).slice(5))
      const step = (days.length - 1) / (count - 1)
      return Array.from({ length: count }, (_, index) => String(days[Math.round(index * step)]).slice(5))
    },
    formatAmount(value) {
      const number = Number(String(value == null ? 0 : value).replace(/,/g, ''))
      if (!Number.isFinite(number)) return '0.00'
      return number.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    },
    startTimer() {
      if (window.location && /(?:\?|&)refresh=0(?:&|$)/.test(window.location.search || '')) {
        return
      }
      this.clearTimer()
      this.timer = setInterval(() => {
        if (!document.hidden) this.loadAll()
      }, REFRESH_MS)
    },
    clearTimer() {
      if (this.timer) clearInterval(this.timer)
      this.timer = null
    },
    onThemeChange(theme) {
      this.theme = theme
    },
    onVisibility() {
      if (!document.hidden) this.loadAll()
    }
  }
}
</script>

<style lang="scss" scoped>
.kpis {
	display: grid;
	grid-template-columns: repeat(6, 1fr);
	gap: 12px;
	margin: 16px 0;
	flex: 0 0 auto;
}
.overview-grid {
	grid-template-areas:
		"daily map rank"
		"week map rank";
}
.overview-grid > .p-daily { grid-area: daily; }
.overview-grid > .p-map { grid-area: map; }
.overview-grid > .p-week { grid-area: week; }
.overview-grid > .p-rank { grid-area: rank; }
::v-deep .rank-row {
	padding: 2px 0;
}
</style>
