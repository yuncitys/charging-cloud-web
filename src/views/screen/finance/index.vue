<template>
  <ScreenShell
    active="finance"
    :demo="demoText"
    title="收益结算"
    en="settlement &amp; revenue"
    :meta="`${periodLabel} · 账期 12-01 ~ 12-31`"
    :segments="segments"
    :active-segment="segment"
    @segment="onSegment"
  >
    <section class="kpis">
      <KpiTile v-for="item in kpi" :key="item.label" v-bind="item" />
    </section>

    <section class="grid">
      <!-- 收入趋势 -->
      <ScreenPanel title="收入趋势" meta="近 30 天 · 日收入 / 累计达成">
        <BarLineChart
          :bars="barSeries"
          :line2="trend.line2"
          :max-bar="trend.maxBar"
          :max-line="trend.maxLine"
          :legend="[
            { label: '日收入', type: 'bar' },
            { label: '累计达成', type: 'dash' }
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

      <!-- 收入构成 · 支付渠道 -->
      <ScreenPanel title="收入构成 · 支付渠道" meta="本月">
        <DonutChart
          :data="composition.donut"
          :center-value="composition.center"
          :center-label="composition.centerLabel"
        />
        <div class="pay-head"><span>支付渠道</span><span class="mono">金额 / 占比</span></div>
        <DataTable :columns="composition.payColumns" :rows="composition.pay" />
      </ScreenPanel>

      <!-- 对账期次 · 开票 -->
      <ScreenPanel title="对账期次 · 开票" :foot="'进入收益中心 · 对账单'" @foot="goSettlement">
        <template #head>
          <div class="chip amber">{{ periodTotal }} 期待处理</div>
        </template>
        <DataTable :columns="periods.columns" :rows="visiblePeriods" />
      </ScreenPanel>

      <!-- 分账流向 -->
      <ScreenPanel title="分账流向" meta="本月 · 用户实付拆解">
        <FlowBar :total-label="split.totalLabel" :total="split.total" :segments="split.segments" />
      </ScreenPanel>

      <!-- 站点收益 · 电损 -->
      <ScreenPanel title="站点收益 · 电损" meta="">
        <template #head>
          <div class="rank-tabs">
            <span class="on">收入</span><span>电损率</span>
          </div>
        </template>
        <DataTable :columns="stationProfit.columns" :rows="stationProfit.rows" />
      </ScreenPanel>

      <!-- 退款与异常 -->
      <ScreenPanel title="退款与异常" :meta="`待处理 ${riskTotal} 笔`">
        <div class="risk">
          <div class="sec">退款待处理</div>
          <div v-for="item in risk.refunds" :key="item.name" class="rr">
            <div>
              <div class="nm">{{ item.name }}</div>
              <div class="dim">{{ item.time }}</div>
            </div>
            <div class="dim">{{ item.type }}</div>
            <div class="v red">{{ item.amount }}</div>
          </div>
          <div class="sec">电损率异常</div>
          <div v-for="item in risk.lossTop" :key="item.name" class="rr">
            <div>
              <div class="nm">{{ item.name }}</div>
              <div class="dim">{{ item.meta }}</div>
            </div>
            <div class="dim">电损率</div>
            <div class="v warn">{{ item.value }}</div>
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
import BarLineChart from '../components/BarLineChart'
import DonutChart from '../components/DonutChart'
import DataTable from '../components/DataTable'
import FlowBar from '../components/FlowBar'
import demo from './demo'
import {
  getKpi, getTrend, getComposition, getPeriods, getSplit, getStationProfit, getRisk, loadOrDemo
} from '@/api/screen/finance'
import { getVisualMockStatus } from '@/api/largeScreen/largeScreen'

const REALTIME_MS = 60000
const MOCK_MS = 5000
const RANGE_PARAM = { 今日: 'today', 本月: 'month', '近 30 天': '30d' }

export default {
  name: 'ScreenFinance',
  components: {
    ScreenShell, ScreenPanel, KpiTile, BarLineChart, DonutChart, DataTable, FlowBar
  },
  data() {
    return {
      segments: ['今日', '本月', '近 30 天'],
      segment: '本月',
      demoEndpoints: [],
      kpi: demo.kpi,
      trend: demo.trend,
      composition: demo.composition,
      periods: demo.periods,
      split: demo.split,
      stationProfit: demo.stationProfit,
      risk: demo.risk,
      timer: null,
      destroyed: false,
      loadSeq: 0
    }
  },
  computed: {
    barSeries() {
      const bars = this.trend.bars || []
      return bars.map((v, i) => ({ value: v, dim: i < bars.length - 1 }))
    },
    demoText() {
      const n = this.demoEndpoints.length
      return n ? `DEMO · ${n} 个接口降级` : ''
    },
    periodLabel() {
      const d = new Date()
      const pad = v => String(v).padStart(2, '0')
      if (this.segment === '今日') return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
    },
    periodTotal() {
      return this.periods && typeof this.periods.total === 'number' ? this.periods.total : 0
    },
    riskTotal() {
      return (this.risk.refunds || []).length + (this.risk.lossTop || []).length
    },
    visiblePeriods() {
      // 面板高度固定只铺 5 行：异常（红）优先，避免"已逾期"被切掉
      const weight = { red: 0, amber: 1, lime: 2 }
      return [...(this.periods.rows || [])]
        .sort((a, b) => (weight[a.statusTone] ?? 3) - (weight[b.statusTone] ?? 3))
        .slice(0, 5)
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
    params() {
      return { range: RANGE_PARAM[this.segment] || 'month' }
    },
    async loadAll() {
      const seq = ++this.loadSeq
      const p = this.params()
      const results = await Promise.all([
        loadOrDemo(() => getKpi(p), demo.kpi),
        loadOrDemo(() => getTrend(p), demo.trend),
        loadOrDemo(() => getComposition(p), demo.composition),
        loadOrDemo(() => getPeriods(p), demo.periods),
        loadOrDemo(() => getSplit(p), demo.split),
        loadOrDemo(() => getStationProfit(p), demo.stationProfit),
        loadOrDemo(() => getRisk(p), demo.risk)
      ])
      if (this.destroyed || seq !== this.loadSeq) return
      const names = ['kpi', 'trend', 'composition', 'periods', 'split', 'stationProfit', 'risk']
      this.demoEndpoints = names.filter((_, i) => results[i].demo)
      const [kpi, trend, composition, periods, split, stationProfit, risk] = results
      this.kpi = kpi.data || demo.kpi
      this.trend = trend.data || demo.trend
      this.composition = composition.data || demo.composition
      this.periods = periods.data || demo.periods
      this.split = split.data || demo.split
      this.stationProfit = stationProfit.data || demo.stationProfit
      this.risk = risk.data || demo.risk
    },
    onSegment(seg) {
      this.segment = seg
      this.loadAll()
    },
    goSettlement() {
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
.risk {
	padding: 2px 14px 8px;

	.sec {
		font-size: 11px;
		color: var(--sc-text-dim);
		letter-spacing: 0.06em;
		padding: 6px 0;
	}
	.rr {
		display: grid;
		grid-template-columns: 1fr 78px 82px;
		gap: 9px;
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
		.dim {
			font-size: 10px;
			color: var(--sc-text-mute);
			font-family: var(--sc-mono);
			margin-top: 2px;
		}
		.v {
			text-align: right;
			font-family: var(--sc-mono);
			font-size: 12px;

			&.red {
				color: var(--sc-danger);
			}
			&.warn {
				color: var(--sc-warn);
			}
		}
	}
}
</style>
