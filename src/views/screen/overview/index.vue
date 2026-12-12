<template>
  <ScreenShell
    title="平台总览"
    en="platform overview"
    :meta="summaryMeta"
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
        <mapChart :key="mapKey" class="overview-map" width="100%" height="calc(100% - 24px)" />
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
          :width="600"
          :height="376"
        />
      </ScreenPanel>

      <ScreenPanel class="p-orders" title="实时订单" :meta="`最近 ${orders.length} 条`">
        <DataTable :columns="orderColumns" :rows="orders" scrollable max-height="245px" />
      </ScreenPanel>

      <ScreenPanel class="p-rank" title="充电站排名" meta="按充电单量">
        <RankList :rows="rankRows" />
      </ScreenPanel>

      <ScreenPanel class="p-device" title="设备与告警" :meta="`站点 ${device.stationCount || 0} · 离线 ${device.offlineCount || 0}`">
        <StatTiles :items="deviceTiles" />
        <div class="sub-head">设备告警日志</div>
        <DataTable :columns="alarmColumns" :rows="alarmRows" scrollable max-height="168px" />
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
import StatTiles from '../components/StatTiles'
import DataTable from '../components/DataTable'
import mapChart from '@/components/Charts/mapChart'
import {
  getVisualMockStatus,
  getCount,
  getCurve,
  getSevenDayTrendByOrder,
  getOrderList,
  getListByNetWorkDot,
  getDeviceCount,
  getDeviceLogList
} from '@/api/largeScreen/largeScreen'

const REFRESH_MS = 60000

export default {
  name: 'ScreenOverview',
  components: {
    ScreenShell, ScreenPanel, KpiTile, BarLineChart, RankList, StatTiles, DataTable, mapChart
  },
  data() {
    return {
      theme: 'dark',
      mapKey: 0,
      kpi: [],
      daily: { days: [], amount: [], orders: [] },
      week: { days: [], amount: [], orders: [] },
      orders: [],
      rankRows: [],
      device: { stationCount: 0, onlineCount: 0, offlineCount: 0 },
      alarmRows: [],
      orderColumns: [
        { key: 'orderCode', title: '订单号', width: '1fr' },
        { key: 'networkName', title: '充电站点', width: '1.1fr' },
        { key: 'duration', title: '时长', width: '62px', align: 'right' },
        { key: 'startTime', title: '开始时间', width: '92px', align: 'right' }
      ],
      alarmColumns: [
        { key: 'deviceCode', title: '设备号', width: '1fr' },
        { key: 'time', title: '时间', width: '72px' },
        { key: 'alarm', title: '告警', type: 'chip', width: '92px' }
      ],
      timer: null,
      loadSeq: 0,
      destroyed: false
    }
  },
  computed: {
    summaryMeta() {
      return `全国 · ${this.device.stationCount || 0} 个站点`
    },
    dailyChart() {
      const days = this.daily.days || []
      return this.buildChart(days, this.daily.amount, this.daily.orders)
    },
    weekChart() {
      const days = this.week.days || []
      return this.buildChart(days, this.week.amount, this.week.orders, 7)
    },
    deviceTiles() {
      return [
        { label: '充电站', value: String(this.device.stationCount || 0), meta: '个' },
        { label: '在线终端', value: String(this.device.onlineCount || 0), meta: '台' },
        { label: '离线终端', value: String(this.device.offlineCount || 0), meta: '台', tone: 'bad' }
      ]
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
    try {
      window.sessionStorage.setItem('isDark', this.theme === 'dark' ? '1' : '0')
    } catch (e) {
      // 隐私模式忽略
    }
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
      const [count, curve, week, orders, rank, device, alarms] = await Promise.all([
        this.load(() => getCount()),
        this.load(() => getCurve()),
        this.load(() => getSevenDayTrendByOrder()),
        this.load(() => getOrderList()),
        this.load(() => getListByNetWorkDot({ type: 1 })),
        this.load(() => getDeviceCount()),
        this.load(() => getDeviceLogList())
      ])
      if (this.destroyed || seq !== this.loadSeq) return
      this.applyCount(count)
      this.applyDaily(curve)
      this.applyWeek(week)
      this.applyOrders(orders)
      this.applyRank(rank)
      this.applyDevice(device)
      this.applyAlarms(alarms)
    },
    applyCount(data) {
      this.countData = data || {}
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
        { label: '在线终端', en: 'ONLINE', value: String(this.device.onlineCount || 0), sub: '设备' }
      ]
    },
    applyDaily(data) {
      const rows = Array.isArray(data) ? data : []
      this.daily = {
        days: rows.map(row => row.DAY || ''),
        amount: rows.map(row => Number(row.totalMoney) || 0),
        orders: rows.map(row => Number(row.orderCount) || 0)
      }
      this.refreshOnlineKpi()
    },
    applyWeek(data) {
      const rows = Array.isArray(data) ? data : []
      this.week = {
        days: rows.map(row => row.DAY || ''),
        amount: rows.map(row => Number(row.chargingAmount) || 0),
        orders: rows.map(row => Number(row.chargingOrder) || 0)
      }
    },
    applyOrders(data) {
      const rows = Array.isArray(data) ? data : []
      this.orders = rows.slice(0, 30).map(row => ({
        id: row.orderCode,
        orderCode: row.orderCode || '--',
        networkName: row.networkName || '--',
        duration: row.chargingDuration == null ? '--' : `${row.chargingDuration}min`,
        startTime: row.startTime || '--'
      }))
    },
    applyRank(data) {
      const rows = Array.isArray(data) ? data : []
      const max = rows.reduce((value, row) => Math.max(value, Number(row.orderCount) || 0), 1)
      this.rankRows = rows.slice(0, 10).map(row => ({
        name: row.networkName || '--',
        value: `${Number(row.orderCount) || 0} 单`,
        sub: `¥ ${this.formatAmount(row.orderMoeny)}`,
        ratio: Math.max(2, Math.round((Number(row.orderCount) || 0) * 100 / max))
      }))
    },
    applyDevice(data) {
      const value = data || {}
      this.device = {
        stationCount: Number(value.chargingStationCount) || 0,
        onlineCount: Number(value.onLineCount) || 0,
        offlineCount: Number(value.unLineCount) || 0
      }
      this.refreshOnlineKpi()
    },
    applyAlarms(data) {
      const rows = Array.isArray(data) ? data : []
      this.alarmRows = rows.slice(0, 20).map(row => {
        const name = this.alarmName(row)
        return {
          id: `${row.deviceCode || ''}-${row.createTime || ''}`,
          deviceCode: row.deviceCode || '--',
          time: String(row.createTime || '').slice(11, 19) || '--',
          alarm: name || '设备告警',
          alarmTone: this.alarmTone(name)
        }
      })
    },
    alarmName(row) {
      const item = row && row.alarmItem
      if (item && typeof item === 'object') return item.name || item.alarmName || item.title || ''
      if (typeof item === 'string') return item
      if (row && Number(row.Type) === 1) return '设备上线'
      if (row && Number(row.Type) === 0) return '设备下线'
      return ''
    },
    alarmTone(name) {
      if (name === '设备上线') return 'lime'
      if (name === '设备下线') return 'red'
      return 'amber'
    },
    refreshOnlineKpi() {
      const index = this.kpi.findIndex(item => item.label === '在线终端')
      if (index < 0) return
      const next = this.kpi.slice()
      next[index] = { ...next[index], value: String(this.device.onlineCount || 0) }
      this.kpi = next
    },
    buildChart(days, amount, orders, labelCount) {
      const maxAmount = Math.max(0, ...amount.map(Number))
      const maxOrders = Math.max(0, ...orders.map(Number))
      return {
        bars: amount.map((value, index) => ({ value: Number(value) || 0, dim: index < amount.length - 7 })),
        line: orders.map(value => Number(value) || 0),
        maxBar: this.niceMax(maxAmount),
        maxLine: this.niceMax(maxOrders),
        axisLabels: this.pickLabels(days, labelCount || 6),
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
    async startTimer() {
      if (window.location && /(?:\?|&)refresh=0(?:&|$)/.test(window.location.search || '')) {
        return
      }
      const mock = await getVisualMockStatus({ silent: true })
        .then(res => (res && res.code === 200 ? res.data : null))
        .catch(() => null)
      if (this.destroyed) return
      const ms = mock && mock.mockEnabled ? (mock.tickIntervalMs || REFRESH_MS) : REFRESH_MS
      this.clearTimer()
      this.timer = setInterval(() => {
        if (!document.hidden) this.loadAll()
      }, Math.max(3000, ms))
    },
    clearTimer() {
      if (this.timer) clearInterval(this.timer)
      this.timer = null
    },
    onThemeChange(theme) {
      this.theme = theme
      try {
        window.sessionStorage.setItem('isDark', theme === 'dark' ? '1' : '0')
      } catch (e) {
        // 隐私模式忽略
      }
      this.mapKey += 1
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
		"daily map week"
		"orders rank device";
}
.overview-grid > .p-daily { grid-area: daily; }
.overview-grid > .p-map { grid-area: map; }
.overview-grid > .p-week { grid-area: week; }
.overview-grid > .p-orders { grid-area: orders; }
.overview-grid > .p-rank { grid-area: rank; }
.overview-grid > .p-device { grid-area: device; }
.overview-map {
	height: 100%;
}
.sub-head {
	padding: 8px 14px 2px;
	font-size: 11px;
	color: var(--sc-text-dim);
	letter-spacing: 0.06em;
	border-top: 1px solid var(--sc-hair-soft);
	margin-top: 4px;
}
::v-deep .rank-row {
	padding: 3px 0;
}
</style>
