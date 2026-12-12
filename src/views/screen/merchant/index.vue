<template>
  <ScreenShell
    active="merchant"
    :demo="demoText"
    title="商户经营"
    en="merchant operations"
    :meta="`${kpi[0] ? kpi[0].value : '--'} MERCHANTS`"
  >
    <section class="kpis">
      <KpiTile v-for="item in kpi" :key="item.label" v-bind="item" />
    </section>

    <section class="grid">
      <!-- 商户收入排行 -->
      <ScreenPanel title="商户收入排行" meta="近 30 天">
        <template #head>
          <div class="rank-head">
            <span class="p-meta">近 30 天</span>
            <div class="rank-tabs">
              <span
                v-for="tab in rankTabs"
                :key="tab"
                :class="{ on: tab === rankTab }"
                @click="onRankTab(tab)"
              >{{ tab }}</span>
            </div>
          </div>
        </template>
        <RankList :rows="rank.rows" />
      </ScreenPanel>

      <!-- GMV 与活跃商户走势 -->
      <ScreenPanel title="GMV 与活跃商户走势" meta="近 30 天 · 日粒度">
        <BarLineChart
          :bars="trendChart.bars"
          :line="trendChart.line"
          :max-bar="trendChart.maxBar"
          :max-line="trendChart.maxLine"
          :legend="[
            { label: trendChart.gmvLabel, type: 'bar' },
            { label: '活跃商户', type: 'line' }
          ]"
          :axis-labels="trendChart.axisLabels"
          clickable
          :tip-titles="trendChart.tipTitles"
          :tip-lines="trendTipLines"
          :width="686"
          :height="376"
        />
      </ScreenPanel>

      <!-- 分账构成 · 支付方式 -->
      <ScreenPanel title="分账构成 · 支付方式" meta="近 30 天">
        <DonutChart
          :data="composition.donut"
          :center-value="composition.centerValue"
          :center-label="composition.centerLabel"
        />
        <div class="pay-head"><span>支付渠道</span><span class="mono">金额 / 占比</span></div>
        <DataTable :columns="payColumns" :rows="composition.pay" scrollable max-height="150px" />
      </ScreenPanel>

      <!-- 充电用户增长 -->
      <ScreenPanel title="充电用户增长" meta="近 30 天">
        <div class="mini-chart" style="height: 236px">
          <BarLineChart
            :bars="usersChart.bars"
            :line="usersChart.line"
            :max-bar="usersChart.maxBar"
            :max-line="usersChart.maxLine"
            :legend="[
              { label: '活跃用户', type: 'bar' },
              { label: '新增用户', type: 'line' }
            ]"
            :axis-labels="usersChart.axisLabels"
            clickable
            :tip-titles="usersChart.tipTitles"
            :tip-lines="usersTipLines"
            :width="520"
            :height="236"
          />
        </div>
        <StatTiles :items="users.tiles" />
      </ScreenPanel>

      <!-- 营销效果 -->
      <ScreenPanel title="营销效果" meta="近 30 天">
        <StatTiles :items="marketing.tiles" />
        <div class="sub-head">活动核销 Top</div>
        <BarList :rows="marketing.topActivities.slice(0, 4)" />
      </ScreenPanel>

      <!-- 经营健康 -->
      <ScreenPanel title="经营健康" meta="近 30 天">
        <DonutChart
          :data="health.donut"
          :size="148"
          :center-value="health.tiles[0] ? health.tiles[0].value : '--'"
          center-label="商户"
        />
        <StatTiles :items="health.tiles" />
      </ScreenPanel>
    </section>
  </ScreenShell>
</template>

<script>
import ScreenShell from '../components/ScreenShell'
import ScreenPanel from '../components/ScreenPanel'
import KpiTile from '../components/KpiTile'
import RankList from '../components/RankList'
import BarLineChart from '../components/BarLineChart'
import DataTable from '../components/DataTable'
import DonutChart from '../components/DonutChart'
import StatTiles from '../components/StatTiles'
import BarList from '../components/BarList'
import demo from './demo'
import {
  getKpi, getRank, getTrend, getComposition, getUsers, getMarketing, getHealth, loadOrDemo
} from '@/api/screen/merchant'
import { getVisualMockStatus } from '@/api/largeScreen/largeScreen'

const REALTIME_MS = 60000
const MOCK_MS = 5000
const RANK_TABS = ['收入', '电量']
const RANK_PARAM = { 收入: 'income', 电量: 'energy' }
const PAY_COLUMNS = [
  { key: 'name', title: '', width: '1fr' },
  { key: 'amount', title: '金额', width: '110px', align: 'right' },
  { key: 'pct', title: '占比', width: '56px', align: 'right' }
]

export default {
  name: 'ScreenMerchant',
  components: {
    ScreenShell, ScreenPanel, KpiTile, RankList, BarLineChart, DataTable, DonutChart, StatTiles, BarList
  },
  data() {
    return {
      rankTabs: RANK_TABS,
      rankTab: '收入',
      payColumns: PAY_COLUMNS,
      demoEndpoints: [],
      kpi: demo.kpi,
      rank: demo.rank,
      trend: demo.trend,
      composition: demo.composition,
      users: demo.users,
      marketing: demo.marketing,
      health: demo.health,
      timer: null,
      destroyed: false,
      loadSeq: 0
    }
  },
  computed: {
    demoText() {
      const n = this.demoEndpoints.length
      return n ? `DEMO · ${n} 个接口降级` : ''
    },
    /** GMV 走势：后端给的是元，图上按“万元”展示；最近 7 天高亮 */
    trendChart() {
      const days = this.trend.days || []
      const gmv = (this.trend.bars || []).map(Number)
      const active = (this.trend.line || []).map(Number)
      // 金额单位自适应：够 10 万就按“万元”，否则按“元”，避免小数据全是 0.0 万
      const maxGmv = Math.max(0, ...gmv)
      const useWan = maxGmv >= 100000
      const factor = useWan ? 10000 : 1
      return {
        bars: gmv.map((v, i) => ({ value: v / factor, dim: i < gmv.length - 7 })),
        line: active,
        maxBar: this.niceMax(maxGmv / factor),
        maxLine: this.niceMax(Math.max(0, ...active)),
        gmvLabel: `GMV（${useWan ? '万元' : '元'}）`,
        unit: useWan ? '万' : '元',
        tipTitles: days.map(d => d.slice(5)),
        axisLabels: this.pickLabels(days, 6)
      }
    },
    /** 用户增长：柱=活跃、线=新增 */
    usersChart() {
      const days = (this.users.chart && this.users.chart.days) || []
      const active = ((this.users.chart && this.users.chart.bars) || []).map(Number)
      const newUsers = ((this.users.chart && this.users.chart.line) || []).map(Number)
      return {
        bars: active.map(value => ({ value })),
        line: newUsers,
        maxBar: this.niceMax(Math.max(0, ...active)),
        maxLine: this.niceMax(Math.max(0, ...newUsers)),
        axisLabels: this.pickLabels(days, 4),
        tipTitles: days.map(d => d.slice(5))
      }
    }
  },
  created() {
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
    params(extra) {
      return { ...(extra || {}) }
    },
    /** 1/2/5 × 10^n 的轴上限，避免 113/227 这种刻度 */
    niceMax(value) {
      if (!value || value <= 0) return 10
      const exp = Math.pow(10, Math.floor(Math.log10(value)))
      const n = value / exp
      const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
      const step = steps.find(s => n <= s) || 10
      return Math.max(10, step * exp)
    },
    /** 金额展示：千分位，最多 1 位小数 */
    fmtNum(value) {
      return Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 1 })
    },
    /** 从日序列里均匀抽 count 个标签（MM-dd） */
    pickLabels(days, count) {
      if (!days.length) return []
      if (days.length <= count) return days.map(d => d.slice(5))
      const step = (days.length - 1) / (count - 1)
      return Array.from({ length: count }, (_, i) => days[Math.round(i * step)].slice(5))
    },
    /** 点击 GMV 走势某天：GMV + 活跃商户 */
    trendTipLines(index) {
      const chart = this.trendChart
      const bar = chart.bars[index] ? chart.bars[index].value : 0
      const gmvText = chart.unit === '万'
        ? `GMV ¥${this.fmtNum(bar)} 万`
        : `GMV ¥${this.fmtNum(bar)}`
      return [
        { text: gmvText, tone: 'accent' },
        { text: `活跃 ${chart.line[index] || 0} 家`, tone: 'info' }
      ]
    },
    /** 点击用户增长某天：活跃 + 新增 */
    usersTipLines(index) {
      const chart = this.users.chart || {}
      return [
        { text: `活跃 ${(chart.bars || [])[index] || 0} 人`, tone: 'accent' },
        { text: `新增 ${(chart.line || [])[index] || 0} 人`, tone: 'info' }
      ]
    },
    async loadAll() {
      const seq = ++this.loadSeq
      const p = this.params()
      const results = await Promise.all([
        loadOrDemo(() => getKpi(p), demo.kpi),
        loadOrDemo(() => getRank(this.params({ type: RANK_PARAM[this.rankTab] })), demo.rank),
        loadOrDemo(() => getTrend(p), demo.trend),
        loadOrDemo(() => getComposition(p), demo.composition),
        loadOrDemo(() => getUsers(p), demo.users),
        loadOrDemo(() => getMarketing(p), demo.marketing),
        loadOrDemo(() => getHealth(p), demo.health)
      ])
      if (this.destroyed || seq !== this.loadSeq) return
      const names = ['kpi', 'rank', 'trend', 'composition', 'users', 'marketing', 'health']
      this.demoEndpoints = names.filter((_, i) => results[i].demo)
      const [kpi, rank, trend, composition, users, marketing, health] = results
      this.kpi = kpi.data || demo.kpi
      this.rank = rank.data || demo.rank
      this.trend = trend.data || demo.trend
      this.composition = composition.data || demo.composition
      this.users = users.data || demo.users
      this.marketing = marketing.data || demo.marketing
      this.health = health.data || demo.health
    },
    async onRankTab(tab) {
      if (tab === this.rankTab) return
      this.rankTab = tab
      const res = await loadOrDemo(() => getRank(this.params({ type: RANK_PARAM[tab] })), demo.rank)
      if (this.destroyed) return
      this.rank = res.data || demo.rank
    },
    async startTimer() {
      // 截图/自动化环境用 ?refresh=0 关掉轮询，避免定时器把页面一直挂住
      if (window.location && /(?:\?|&)refresh=0(?:&|$)/.test(window.location.search || '')) {
        return
      }

      const mock = await getVisualMockStatus({ silent: true })
        .then(res => (res && res.code === 200 ? res.data : null))
        .catch(() => null)
      if (this.destroyed) return
      const ms = mock && mock.mockEnabled ? (mock.tickIntervalMs || MOCK_MS) : REALTIME_MS
      this.clearTimer()
      this.timer = setInterval(() => {
        if (document.hidden) return
        this.loadAll()
      }, Math.max(3000, ms))
    },
    clearTimer() {
      if (this.timer) clearInterval(this.timer)
      this.timer = null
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
.rank-head {
	display: flex;
	align-items: center;
	gap: 12px;
}
.p-meta {
	font-family: var(--sc-mono);
	font-size: 10px;
	color: var(--sc-text-mute);
}
.rank-tabs {
	display: flex;
	gap: 8px;

	span {
		font-size: 11px;
		color: var(--sc-text-mute);
		cursor: pointer;
		padding: 2px 0;

		&.on {
			color: var(--sc-accent);
			border-bottom: 1px solid var(--sc-accent);
		}
	}
}
.pay-head {
	display: flex;
	justify-content: space-between;
	padding: 8px 14px 0;
	font-size: 11px;
	color: var(--sc-text-dim);

	.mono {
		font-family: var(--sc-mono);
	}
}
.sub-head {
	padding: 8px 14px 2px;
	font-size: 11px;
	color: var(--sc-text-dim);
	letter-spacing: 0.06em;
	border-top: 1px solid var(--sc-hair-soft);
	margin-top: 4px;
}
.mini-chart {
	position: relative;
}
/* 营销面板行高压缩一档，4 行 + 指标块才放得下 */
::v-deep .bl-row {
	padding: 5px 0;
}
/* 排行真数据 10 行时压缩行高，避免面板裁掉最后一行 */
::v-deep .rank-row {
	padding: 3px 0;
}
</style>
