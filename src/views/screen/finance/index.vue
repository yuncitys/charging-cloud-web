<template>
  <ScreenShell
    active="finance"
    :demo="demoText"
    title="收益结算"
    en="settlement &amp; revenue"
    :meta="`${asOf} · 近 30 天用户实付口径`"
  >
    <section class="kpis">
      <KpiTile v-for="item in kpi" :key="item.label" v-bind="item" />
    </section>

    <section class="grid">
      <!-- 收入与抽成趋势 -->
      <ScreenPanel title="收入与抽成趋势" meta="近 30 天 · 日粒度">
        <BarLineChart
          :bars="trendChart.bars"
          :line="trendChart.line"
          :max-bar="trendChart.maxBar"
          :max-line="trendChart.maxLine"
          :legend="[
            { label: trendChart.incomeLabel, type: 'bar' },
            { label: '平台抽成', type: 'line' }
          ]"
          :axis-labels="trendChart.axisLabels"
          clickable
          :tip-titles="trendChart.tipTitles"
          :tip-lines="trendTipLines"
          :width="686"
          :height="376"
        />
      </ScreenPanel>

      <!-- 收入构成 · 支付渠道 -->
      <ScreenPanel title="收入构成 · 支付渠道" meta="近 30 天">
        <DonutChart
          :data="composition.donut"
          :center-value="composition.centerValue"
          :center-label="composition.centerLabel"
          :size="148"
        />
        <div class="pay-head"><span>支付渠道</span><span class="mono">金额 / 占比</span></div>
        <DataTable :columns="payColumns" :rows="composition.pay" />
      </ScreenPanel>

      <!-- 分账构成 -->
      <ScreenPanel title="分账构成" meta="近 30 天 · 用户实付拆解">
        <DonutChart
          :data="split.donut"
          :center-value="split.centerValue"
          :center-label="split.centerLabel"
          :size="220"
        />
      </ScreenPanel>

      <!-- 结算进度 -->
      <ScreenPanel title="结算进度" meta="近 30 天 · 实收 → 已分账">
        <FlowBar
          total-label="用户实付"
          :total="settlementTotal"
          :segments="settlementSegments"
        />
        <div class="settlement-tiles"><StatTiles :items="settlement.tiles" /></div>
      </ScreenPanel>

      <!-- 站点收益榜 -->
      <ScreenPanel title="站点收益榜">
        <template #head>
          <div class="rank-head">
            <span class="p-meta">{{ rankMeta }}</span>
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

      <!-- 电损与成本 -->
      <ScreenPanel title="电损与成本" :meta="`月账期 ${cost.periodKey || '--'} · 非近 30 天`">
        <div class="cost-tiles"><StatTiles :items="cost.tiles" /></div>
        <div class="sub-head">电损金额 Top 站点</div>
        <div class="cost-loss">
          <BarList :rows="(cost.lossStations || []).slice(0, 5)" />
        </div>
      </ScreenPanel>
    </section>
  </ScreenShell>
</template>

<script>
import ScreenShell from '../components/ScreenShell'
import ScreenPanel from '../components/ScreenPanel'
import KpiTile from '../components/KpiTile'
import BarLineChart from '../components/BarLineChart'
import DonutChart from '../components/DonutChart'
import DataTable from '../components/DataTable'
import FlowBar from '../components/FlowBar'
import StatTiles from '../components/StatTiles'
import RankList from '../components/RankList'
import BarList from '../components/BarList'
import demo from './demo'
import {
  getKpi, getRank, getTrend, getComposition, getSplit, getSettlement, getCost, loadOrDemo
} from '@/api/screen/finance'
import { getVisualMockStatus } from '@/api/largeScreen/largeScreen'

const REALTIME_MS = 60000
const MOCK_MS = 5000
const RANK_TABS = ['收入', '平台抽成']
const RANK_PARAM = { 收入: 'income', 平台抽成: 'commission' }
const PAY_COLUMNS = [
  { key: 'name', title: '', width: '1fr' },
  { key: 'amount', title: '金额', width: '110px', align: 'right' },
  { key: 'pct', title: '占比', width: '56px', align: 'right' }
]

export default {
  name: 'ScreenFinance',
  components: {
    ScreenShell, ScreenPanel, KpiTile, BarLineChart, DonutChart, DataTable,
    FlowBar, StatTiles, RankList, BarList
  },
  data() {
    return {
      rankTabs: RANK_TABS,
      rankTab: '收入',
      payColumns: PAY_COLUMNS,
      demoEndpoints: [],
      kpi: demo.kpi,
      trend: demo.trend,
      composition: demo.composition,
      split: demo.split,
      settlement: demo.settlement,
      cost: demo.cost,
      rank: demo.rank,
      timer: null,
      destroyed: false,
      loadSeq: 0
    }
  },
  computed: {
    asOf() {
      return (this.settlement && this.settlement.asOf) || '近 30 天'
    },
    rankMeta() {
      return this.rankTab === '平台抽成'
        ? '近 30 天 · 平台抽成'
        : '近 30 天 · 用户实付'
    },
    settlementTotal() {
      return this.settlement.totalValue || '--'
    },
    settlementSegments() {
      return (this.settlement.segments || []).map(seg => ({
        ...seg,
        pct: Number(seg.pct) || 0
      }))
    },
    demoText() {
      const n = this.demoEndpoints.length
      return n ? `DEMO · ${n} 个接口降级` : ''
    },
    /** 收入/抽成同为金额：够 10 万按万元，二者共用倍数 */
    trendChart() {
      const days = this.trend.days || []
      const income = (this.trend.bars || []).map(Number)
      const commission = (this.trend.line || []).map(Number)
      const maxIncome = Math.max(0, ...income)
      const maxCommission = Math.max(0, ...commission)
      const useWan = maxIncome >= 100000
      const factor = useWan ? 10000 : 1
      const axisMax = this.niceMax(Math.max(maxIncome, maxCommission) / factor)
      return {
        bars: income.map((v, i) => ({ value: v / factor, dim: i < income.length - 7 })),
        line: commission.map(v => v / factor),
        maxBar: axisMax,
        maxLine: axisMax,
        incomeLabel: `收入（${useWan ? '万元' : '元'}）`,
        unit: useWan ? '万' : '元',
        tipTitles: days.map(d => d.slice(5)),
        axisLabels: this.pickLabels(days, 6)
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
    niceMax(value) {
      if (!value || value <= 0) return 10
      const exp = Math.pow(10, Math.floor(Math.log10(value)))
      const n = value / exp
      const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
      const step = steps.find(s => n <= s) || 10
      return Math.max(10, step * exp)
    },
    fmtNum(value) {
      return Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 1 })
    },
    pickLabels(days, count) {
      if (!days.length) return []
      if (days.length <= count) return days.map(d => d.slice(5))
      const step = (days.length - 1) / (count - 1)
      return Array.from({ length: count }, (_, i) => days[Math.round(i * step)].slice(5))
    },
    trendTipLines(index) {
      const chart = this.trendChart
      const income = chart.bars[index] ? chart.bars[index].value : 0
      const commission = chart.line[index] || 0
      const unit = chart.unit
      const money = v => unit === '万' ? `¥${this.fmtNum(v)} 万` : `¥${this.fmtNum(v)}`
      return [
        { text: `收入 ${money(income)}`, tone: 'accent' },
        { text: `抽成 ${money(commission)}`, tone: 'info' }
      ]
    },
    async loadAll() {
      const seq = ++this.loadSeq
      const p = this.params()
      const rankTabAtLoad = this.rankTab
      const rankFallback = rankTabAtLoad === '平台抽成' ? demo.rankCommission : demo.rank
      // 收入榜就是默认分块，不额外带 type，避免同一轮刷新算两份整快照
      const rankParams = rankTabAtLoad === '收入'
        ? p
        : this.params({ type: RANK_PARAM[rankTabAtLoad] })
      const results = await Promise.all([
        loadOrDemo(() => getKpi(p), demo.kpi),
        loadOrDemo(() => getRank(rankParams), rankFallback),
        loadOrDemo(() => getTrend(p), demo.trend),
        loadOrDemo(() => getComposition(p), demo.composition),
        loadOrDemo(() => getSplit(p), demo.split),
        loadOrDemo(() => getSettlement(p), demo.settlement),
        loadOrDemo(() => getCost(p), demo.cost)
      ])
      if (this.destroyed || seq !== this.loadSeq) return
      const names = ['kpi', 'rank', 'trend', 'composition', 'split', 'settlement', 'cost']
      this.demoEndpoints = names.filter((_, i) => results[i].demo)
      const [kpi, rank, trend, composition, split, settlement, cost] = results
      this.kpi = kpi.data || demo.kpi
      if (this.rankTab === rankTabAtLoad) {
        this.rank = rank.data || rankFallback
      }
      this.trend = trend.data || demo.trend
      this.composition = composition.data || demo.composition
      this.split = split.data || demo.split
      this.settlement = settlement.data || demo.settlement
      this.cost = cost.data || demo.cost
    },
    async onRankTab(tab) {
      if (tab === this.rankTab) return
      this.rankTab = tab
      const fallback = tab === '平台抽成' ? demo.rankCommission : demo.rank
      const res = await loadOrDemo(
        () => getRank(this.params({ type: RANK_PARAM[tab] })),
        fallback
      )
      if (this.destroyed || tab !== this.rankTab) return
      this.rank = res.data || fallback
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
.sub-head {
	padding: 8px 14px 2px;
	font-size: 11px;
	color: var(--sc-text-dim);
	letter-spacing: 0.06em;
	border-top: 1px solid var(--sc-hair-soft);
	margin-top: 4px;
}
.settlement-tiles ::v-deep .stat-tiles {
	gap: 8px;
	padding: 8px 14px 2px;

	.tile {
		padding: 8px;

		span {
			font-size: 9px;
		}
		b {
			font-size: 18px;
			margin-top: 3px;
			white-space: nowrap;
		}
		em {
			font-size: 9px;
			margin-top: 1px;
		}
	}
}
.cost-loss ::v-deep .bl {
	padding: 3px 14px 0;
}
.cost-loss ::v-deep .bl-row {
	grid-template-columns: 112px 1fr 68px;
	padding: 0;
}
.cost-tiles ::v-deep .stat-tiles {
	grid-template-columns: repeat(2, 1fr) !important;
	gap: 8px;
	padding: 10px 14px 2px;

	.tile {
		padding: 8px;

		span {
			font-size: 9px;
		}
		b {
			font-size: 16px;
			margin-top: 3px;
			white-space: nowrap;
		}
		em {
			font-size: 9px;
			margin-top: 1px;
		}
	}
}
/* 排行真数据 10 行时压缩行高，避免面板裁掉最后一行 */
::v-deep .rank-list {
	padding: 2px 14px 0;
}
::v-deep .rank-row {
	padding: 1px 0;
}
/* 分账构成与收入构成都放环形图，压缩支付表行高 */
::v-deep .dt-row {
	padding: 4px 0;
}
</style>
