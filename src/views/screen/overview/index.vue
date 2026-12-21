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
      <ScreenPanel class="p-daily" title="每日数据走势" meta="近 7 天">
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

      <ScreenPanel class="p-device" title="平台设备总览" meta="按数量">
        <DonutChart
          :data="deviceDonut"
          :size="240"
          :thickness="24"
          :center-value="String(deviceTotal)"
          center-label="合计"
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
import DonutChart from '../components/DonutChart'
import OverviewMap from '../components/OverviewMap'
import {
  getCount,
  getCurve,
  getDeviceTypeOverview,
  getListByNetWorkDot
} from '@/api/largeScreen/largeScreen'

const REFRESH_MS = 60000

export default {
  name: 'ScreenOverview',
  components: {
    ScreenShell, ScreenPanel, KpiTile, BarLineChart, RankList, OverviewMap, DonutChart
  },
  data() {
    return {
      theme: 'dark',
      kpi: [],
      daily: { days: [], amount: [], orders: [] },
      deviceTypes: {},
      ruleLabels: {},
      chargeTypeLabels: {},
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
    deviceDonut() {
      const bikeLabel = this.ruleLabels['1'] || '电动单车'
      const carLabel = this.ruleLabels['2'] || '新能源汽车'
      const slow = this.chargeTypeLabels['0'] || '慢充'
      const fast = this.chargeTypeLabels['1'] || '快充'
      const superCharge = this.chargeTypeLabels['2'] || '超充'
      const labels = [
        ['bike', bikeLabel, '口', '#2FCB77'],
        ['carSlow', `${carLabel} · ${slow}`, '枪', '#5BE39B'],
        ['carFast', `${carLabel} · ${fast}`, '枪', '#5EA9FF'],
        ['carSuper', `${carLabel} · ${superCharge}`, '枪', '#FFC24B'],
        ['other', '其他', '个', '#3A4550']
      ]
      const values = labels.map(([key]) => Number(this.deviceTypes[key]) || 0)
      const total = values.reduce((sum, value) => sum + value, 0)
      const pcts = this.percentages(values, total)
      return labels.map(([key, label, unit, color], index) => ({
        label,
        value: `${values[index]} ${unit}`,
        pct: pcts[index],
        color
      }))
    },
    deviceTotal() {
      return Object.values(this.deviceTypes).reduce((sum, value) => sum + (Number(value) || 0), 0)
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
    this.loadDictLabels()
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
    async loadDictLabels() {
      try {
        const [rules, chargeTypes] = await Promise.all([
          this.$dict.getDeviceRuleOptions(),
          this.$dict.getSelectorOptions('charging_type', { numeric: true })
        ])
        this.ruleLabels = this.toLabelMap(rules)
        this.chargeTypeLabels = this.toLabelMap(chargeTypes)
      } catch (e) {
        // 字典失败时保留代码兜底文案
      }
    },
    toLabelMap(list) {
      return (list || []).reduce((map, item) => {
        map[String(item.value)] = item.label
        return map
      }, {})
    },
    async loadAll() {
      const seq = ++this.loadSeq
      const [count, curve, deviceTypes, rank] = await Promise.all([
        this.load(() => getCount()),
        this.load(() => getCurve()),
        this.load(() => getDeviceTypeOverview()),
        this.load(() => getListByNetWorkDot())
      ])
      if (this.destroyed || seq !== this.loadSeq) return
      this.applyCount(count)
      this.applyDaily(curve)
      this.deviceTypes = deviceTypes || {}
      this.applyRank(rank)
    },
    applyCount(data) {
      const money = (data && data.countOrderMoney) || {}
      const user = (data && data.countUser) || {}
      const todayOrders = Number(money.currentDayOrderCount || 0)
      this.kpi = [
        { label: '总交易金额', en: 'TOTAL ¥', value: this.formatAmount(money.totalMoeny), sub: '累计', accent: true },
        { label: '本月交易金额', en: 'MTD ¥', value: this.formatAmount(money.currentMonth), sub: '本月' },
        { label: '今日交易金额', en: 'TODAY ¥', value: this.formatAmount(money.currentDay), sub: '今日' },
        { label: '今日订单', en: 'ORDERS', value: String(todayOrders), sub: '今日' },
        { label: '用户总数', en: 'USERS', value: String(user.totalUser || 0), sub: '累计' },
        { label: '进行中订单', en: 'ONGOING', value: String((data && data.orderCountByOrderStatus1) || 0), sub: '当前' }
      ]
    },
    applyDaily(data) {
      const rows = Array.isArray(data) ? data : []
      this.daily = {
        days: rows.map(row => row.day || ''),
        amount: rows.map(row => Number(row.totalMoney) || 0),
        orders: rows.map(row => Number(row.orderCount) || 0)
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
        tipTitles: days.map(day => this.formatDay(day))
      }
    },
    dailyTipLines(index) {
      return [
        { text: `交易 ¥${this.formatAmount((this.daily.amount || [])[index] || 0)}`, tone: 'accent' },
        { text: `订单 ${(this.daily.orders || [])[index] || 0} 单`, tone: 'info' }
      ]
    },
    percentages(values, total) {
      if (!total) return values.map(() => 0)
      const raw = values.map(value => value * 100 / total)
      const out = raw.map(value => Math.floor(value))
      let remain = 100 - out.reduce((sum, value) => sum + value, 0)
      const order = raw.map((value, index) => ({ index, rem: value - out[index] }))
        .sort((a, b) => b.rem - a.rem)
      for (let i = 0; i < order.length && remain > 0; i++, remain--) {
        out[order[i].index] += 1
      }
      return out
    },
    niceMax(value) {
      if (!value || value <= 0) return 10
      const exp = Math.pow(10, Math.floor(Math.log10(value)))
      const n = value / exp
      const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
      return Math.max(10, (steps.find(step => n <= step) || 10) * exp)
    },
    formatDay(day) {
      const value = String(day || '')
      // getCurve 返回 12.07，站维接口是 2026-12-07，两种都兼容
      return value.includes('-') ? value.slice(5) : value
    },
    pickLabels(days, count) {
      if (!days.length) return []
      if (days.length <= count) return days.map(day => this.formatDay(day))
      const step = (days.length - 1) / (count - 1)
      return Array.from({ length: count }, (_, index) => this.formatDay(days[Math.round(index * step)]))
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
    "device map rank";
}
.overview-grid > .p-daily { grid-area: daily; }
.overview-grid > .p-map { grid-area: map; }
.overview-grid > .p-device { grid-area: device; }
.overview-grid > .p-rank { grid-area: rank; }
.p-device ::v-deep .donut-wrap {
  height: 100%;
  justify-content: center;
}
::v-deep .rank-row {
  padding: 2px 0;
}
</style>
