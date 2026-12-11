<template>
  <ScreenShell
    active="merchant"
    :demo="demoText"
    title="商户经营"
    en="merchant operations"
    :meta="`${kpi[0] ? kpi[0].value : '--'} MERCHANTS`"
    :segments="segments"
    :active-segment="segment"
    @segment="onSegment"
  >
    <section class="kpis">
      <KpiTile v-for="item in kpi" :key="item.label" v-bind="item" />
    </section>

    <section class="grid">
      <!-- 商户收入排行 -->
      <ScreenPanel title="商户收入排行" meta="">
        <template #head>
          <div class="rank-tabs">
            <span
              v-for="tab in rankTabs"
              :key="tab"
              :class="{ on: tab === rankTab }"
              @click="onRankTab(tab)"
            >{{ tab }}</span>
          </div>
        </template>
        <RankList :rows="rank.rows" />
      </ScreenPanel>

      <!-- GMV 与活跃商户走势 -->
      <ScreenPanel title="GMV 与活跃商户走势" meta="近 30 天 · 日粒度">
        <BarLineChart
          :bars="barSeries"
          :line="trend.line"
          :max-bar="trend.maxBar"
          :max-line="trend.maxLine"
          :legend="[
            { label: 'GMV', type: 'bar' },
            { label: '活跃商户', type: 'line' }
          ]"
          :axis-labels="trend.axisLabels"
          :mark-index="trend.markIndex"
          :mark-title="trend.markTitle"
          :mark-value="trend.markValue"
          :mark-sub="trend.markSub"
          :width="686"
          :height="376"
        />
      </ScreenPanel>

      <!-- 待对账 / 待开票 -->
      <ScreenPanel title="待对账 / 待开票" :foot="footText" @foot="goReconcile">
        <template #head>
          <div class="chip amber">{{ todo.total }} 项待处理</div>
        </template>
        <DataTable :columns="todo.columns" :rows="todo.rows" />
      </ScreenPanel>

      <!-- 结算漏斗 -->
      <ScreenPanel title="结算漏斗" meta="本月累计">
        <FunnelChart :segments="composition.funnel" :notes="composition.funnelNotes" />
      </ScreenPanel>

      <!-- 收入构成 · 支付方式 -->
      <ScreenPanel title="收入构成 · 支付方式" meta="本月">
        <DonutChart
          :data="composition.donut"
          :center-value="composition.donutCenter"
          :center-label="composition.donutCenterLabel"
        />
        <div class="pay-head"><span>支付渠道</span><span class="mono">金额 / 占比</span></div>
        <DataTable :columns="composition.payColumns" :rows="composition.pay" />
      </ScreenPanel>

      <!-- 营销效果 · 异常商户 -->
      <ScreenPanel title="营销效果 · 异常商户" meta="本月">
        <StatTiles :items="marketing.tiles" />
        <div class="abn-head">异常商户</div>
        <div class="abn-list">
          <div v-for="item in marketing.abnormal" :key="item.name" class="abn-row">
            <span :class="['chip', item.tone]">{{ item.tag }}</span>
            <div>
              <div class="nm">{{ item.name }}</div>
              <div class="rs">{{ item.reason }}</div>
            </div>
          </div>
        </div>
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
import FunnelChart from '../components/FunnelChart'
import DonutChart from '../components/DonutChart'
import StatTiles from '../components/StatTiles'
import demo from './demo'
import { getKpi, getRank, getTrend, getTodo, getComposition, getMarketing, loadOrDemo } from '@/api/screen/merchant'
import { getVisualMockStatus } from '@/api/largeScreen/largeScreen'

const REALTIME_MS = 60000
const MOCK_MS = 5000
const RANGE_PARAM = { 今日: 'today', 本月: 'month', '近 30 天': '30d' }
const RANK_TABS = ['收入', '电量', '环比']
const RANK_PARAM = { 收入: 'income', 电量: 'energy', 环比: 'mom' }

export default {
  name: 'ScreenMerchant',
  components: {
    ScreenShell, ScreenPanel, KpiTile, RankList, BarLineChart, DataTable, FunnelChart, DonutChart, StatTiles
  },
  data() {
    return {
      segments: ['今日', '本月', '近 30 天'],
      segment: '本月',
      rankTabs: RANK_TABS,
      rankTab: '收入',
      demoEndpoints: [],
      kpi: demo.kpi,
      rank: demo.rank,
      trend: demo.trend,
      todo: demo.todo,
      composition: demo.composition,
      marketing: demo.marketing,
      timer: null,
      destroyed: false,
      loadSeq: 0
    }
  },
  computed: {
    barSeries() {
      const list = (this.trend.bars || []).map((v, i) => ({
        value: v,
        dim: i < (this.trend.bars.length || 0) - 4
      }))
      return list
    },
    demoMode() {
      return this.demoEndpoints.length > 0
    },
    demoText() {
      const n = this.demoEndpoints.length
      return n ? `DEMO · ${n} 个接口降级` : ''
    },
    footText() {
      return `查看全部 ${this.todo.total} 项待对账与开票`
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
      return { range: RANGE_PARAM[this.segment] || 'month', ...(extra || {}) }
    },
    async loadAll() {
      const seq = ++this.loadSeq
      const p = this.params()
      const results = await Promise.all([
        loadOrDemo(() => getKpi(p), demo.kpi),
        loadOrDemo(() => getRank(this.params({ type: RANK_PARAM[this.rankTab] })), demo.rank),
        loadOrDemo(() => getTrend(p), demo.trend),
        loadOrDemo(() => getTodo(p), demo.todo),
        loadOrDemo(() => getComposition(p), demo.composition),
        loadOrDemo(() => getMarketing(p), demo.marketing)
      ])
      if (this.destroyed || seq !== this.loadSeq) return
      const names = ['kpi', 'rank', 'trend', 'todo', 'composition', 'marketing']
      this.demoEndpoints = names.filter((_, i) => results[i].demo)
      const [kpi, rank, trend, todo, composition, marketing] = results
      this.kpi = kpi.data || demo.kpi
      this.rank = rank.data || demo.rank
      this.trend = trend.data || demo.trend
      this.todo = todo.data || demo.todo
      this.composition = composition.data || demo.composition
      this.marketing = marketing.data || demo.marketing
    },
    onSegment(seg) {
      this.segment = seg
      this.loadAll()
    },
    async onRankTab(tab) {
      if (tab === this.rankTab) return
      this.rankTab = tab
      const res = await loadOrDemo(() => getRank(this.params({ type: RANK_PARAM[tab] })), demo.rank)
      if (this.destroyed) return
      this.rank = res.data || demo.rank
    },
    goReconcile() {
      this.$router.push('/finance/settlementAccount').catch(() => {})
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
.abn-head {
	padding: 12px 14px 6px;
	font-size: 11px;
	color: var(--sc-text-dim);
	letter-spacing: 0.06em;
	border-top: 1px solid var(--sc-hair-soft);
	margin-top: 10px;
}
.abn-list {
	padding: 0 14px;
}
.abn-row {
	display: grid;
	grid-template-columns: 58px 1fr;
	gap: 10px;
	align-items: center;
	padding: 8px 0;
	border-bottom: 1px solid var(--sc-hair-soft);

	&:last-child {
		border-bottom: 0;
	}
	.nm {
		font-size: 12px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.rs {
		font-size: 10px;
		color: var(--sc-text-mute);
		font-family: var(--sc-mono);
		margin-top: 2px;
	}
}
</style>
