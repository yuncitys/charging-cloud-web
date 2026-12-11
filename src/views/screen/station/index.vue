<template>
  <ScreenShell
    active="station"
    :live-text="streamConnected ? '实时推送' : '轮询同步'"
    :demo="demoText"
    title="电站运营"
    en="station operations"
    :meta="`SHENZHEN · ${stations.length} SITES`"
    :segments="segments"
    :active-segment="segment"
    @segment="onSegment"
  >
    <section class="kpis">
      <KpiTile v-for="item in kpi" :key="item.label" v-bind="item" />
    </section>

    <section class="grid">
      <!-- 站点健康分布 -->
      <ScreenPanel title="站点健康分布" :meta="mapMeta">
        <ScreenMap
          :points="stations"
          :selected-id="selectedId"
          :stats="mapStats"
          @select="onSelectStation"
        />
      </ScreenPanel>

      <!-- 枪位矩阵（跟随地图选中站） -->
      <div class="panel">
        <div class="gun-head">
          <div class="st">
            <b>{{ detail.name || '--' }}</b>
            <em>{{ detail.code || '--' }} / {{ detail.piles || 0 }} PILES / {{ guns.length }} GUNS</em>
          </div>
          <div class="chip lime">跟随地图选中</div>
        </div>
        <div class="p-body">
          <div v-if="detailLoading" class="gun-loading">加载站点详情…</div>
          <GunMatrix v-else :guns="guns" />
          <div class="gun-foot">
            <div class="lg">
              <span><i class="busy" />充电中</span>
              <span><i class="idle" />空闲</span>
              <span><i class="fault" />故障</span>
              <span><i class="off" />离线</span>
            </div>
            <div class="kpis">
              <span>当前功率 <b>{{ summary.power }}</b> kW</span>
              <span>今日单量 <b>{{ summary.orders }}</b></span>
              <span>今日收入 <b>¥{{ summary.income }}</b></span>
            </div>
          </div>
        </div>
      </div>

      <!-- 告警与待办 -->
      <ScreenPanel title="告警与待办" :foot="`查看全部 ${alertTotal} 条告警与待办`" @foot="goFaultMonitor">
        <template #head>
          <div class="chip red">{{ alertTotal }} 待处理</div>
        </template>
        <AlertStream :items="alerts" />
      </ScreenPanel>

      <!-- 站点排行 -->
      <ScreenPanel title="站点排行" meta="">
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

      <!-- 功率 / 收入走势 -->
      <ScreenPanel title="今日功率 / 收入走势" :meta="trendMeta">
        <PowerTrendChart
          :power="trend.power"
          :money="trend.money"
          :avg="trend.avg"
          :max-power="trend.maxPower"
          :max-money="trend.maxMoney"
          :mark-index="trend.markIndex"
          :mark-title="trend.markTitle"
          :mark-power-label="trend.markPowerLabel"
          :mark-money-label="trend.markMoneyLabel"
        />
      </ScreenPanel>

      <!-- 枪状态时长占比 -->
      <ScreenPanel title="枪状态时长占比" :meta="dutyMeta">
        <div class="duty">
          <div class="stackbar">
            <div
              v-for="seg in duty.segments"
              :key="seg.label"
              :style="segStyle(seg)"
            >{{ seg.showText ? seg.pct + '%' : seg.text || '' }}</div>
          </div>
          <div class="legend">
            <span v-for="seg in duty.segments" :key="seg.label">
              <i :style="{ background: segColor(seg) }" />{{ seg.label }}<b>{{ seg.pct }}%</b>
            </span>
          </div>

          <div class="zero">
            <div class="lbl"><span class="chip amber">零收入</span>连续 3 天无订单</div>
            <div class="zero-list">
              <div v-for="z in duty.zero" :key="z.name">
                <span>{{ z.name }}</span><b>{{ z.days }}</b><em>{{ z.loss }}</em>
              </div>
            </div>
          </div>

          <div class="zero">
            <div class="lbl">
              <span class="chip red">故障构成</span>{{ duty.faults.total }} 把离线 / 故障枪
            </div>
            <div class="comp">
              <span v-for="p in duty.faults.parts" :key="p.label" :style="{ width: p.pct + '%' }" />
            </div>
            <div class="comp-legend">
              <span v-for="p in duty.faults.parts" :key="p.label">{{ p.label }} {{ p.count }}</span>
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
import ScreenMap from '../components/ScreenMap'
import GunMatrix from '../components/GunMatrix'
import AlertStream from '../components/AlertStream'
import RankList from '../components/RankList'
import PowerTrendChart from '../components/PowerTrendChart'
import screenStream from '../mixins/screenStream'
import demo from './demo'
import {
  getKpi, getStationMap, getStationDetail, getAlerts, getRank, getTrend, getDuty, loadOrDemo
} from '@/api/screen/station'
import { invalidate } from '@/api/screen/snapshot'
import { getVisualMockStatus } from '@/api/largeScreen/largeScreen'

const REALTIME_MS = 30000
const MOCK_MS = 5000
/** 时间区间 → 接口参数（后端未就绪时字段透传，不参与演示数据计算） */
const RANGE_PARAM = { 今日: 'today', '近 7 天': '7d', '近 30 天': '30d' }
const RANK_TABS = ['收入', '电量', '利用率']
const RANK_PARAM = { 收入: 'income', 电量: 'energy', 利用率: 'utilization' }

const EMPTY_DETAIL = { id: '', name: '', code: '', piles: 0, guns: [], summary: { power: 0, orders: 0, income: 0 }}

export default {
  name: 'ScreenStation',
  components: {
    ScreenShell, ScreenPanel, KpiTile, ScreenMap, GunMatrix, AlertStream, RankList, PowerTrendChart
  },
  mixins: [screenStream],
  data() {
    return {
      segments: ['今日', '近 7 天', '近 30 天'],
      segment: '今日',
      rankTabs: RANK_TABS,
      rankTab: '收入',
      demoEndpoints: [],
      kpi: demo.kpi,
      stations: demo.stations,
      mapStats: demo.mapStats,
      selectedId: demo.detail.id,
      detail: demo.detail,
      detailLoading: false,
      alerts: demo.alerts,
      alertTotal: 9,
      rank: demo.rank,
      trend: demo.trend,
      duty: demo.duty,
      timer: null,
      destroyed: false,
      detailSeq: 0
    }
  },
  computed: {
    guns() {
      return (this.detail && this.detail.guns) || []
    },
    summary() {
      return (this.detail && this.detail.summary) || { power: 0, orders: 0, income: 0 }
    },
    demoMode() {
      return this.demoEndpoints.length > 0
    },
    demoText() {
      const n = this.demoEndpoints.length
      return n ? `DEMO · ${n} 个接口降级` : ''
    },
    mapMeta() {
      if (!this.demoMode) return 'LIVE · 实时同步'
      return this.demoEndpoints.length >= 6 ? 'DEMO · 接口未就绪' : `DEMO · ${this.demoEndpoints.length} 个接口降级`
    },
    /** 趋势锚点日：今日无订单时后端会回退到最近有数据的一天，面板标题要跟着显示日期 */
    trendMeta() {
      const asOf = this.trend && this.trend.asOf
      if (!asOf || asOf === this.todayLabel()) return '24H · 30MIN 粒度'
      return `${String(asOf).slice(5, 10)} · 30MIN 粒度`
    },
    /** 枪状态时长锚点日：状态日表可能滞后，同样把日期标出来 */
    dutyMeta() {
      const asOf = this.duty && this.duty.asOf
      if (!asOf || asOf === this.todayLabel()) return '近 24H'
      return `${String(asOf).slice(5, 10)} · 近 24H`
    }
  },
  created() {
    this.loadAll()
  },
  mounted() {
    this.subscribeAlerts()
    this.startTimer()
    document.addEventListener('visibilitychange', this.onVisibility)
  },
  beforeDestroy() {
    this.destroyed = true
    this.clearTimer()
    document.removeEventListener('visibilitychange', this.onVisibility)
  },
  methods: {
    todayLabel() {
      const now = new Date()
      const month = String(now.getMonth() + 1).padStart(2, '0')
      const day = String(now.getDate()).padStart(2, '0')
      return `${now.getFullYear()}-${month}-${day}`
    },
    params(extra) {
      return { range: RANGE_PARAM[this.segment] || 'today', ...(extra || {}) }
    },
    async loadAll() {
      const p = this.params()
      const results = await Promise.all([
        loadOrDemo(() => getKpi(p), demo.kpi),
        loadOrDemo(() => getStationMap(p), { points: demo.stations, stats: demo.mapStats }),
        loadOrDemo(() => getAlerts(p), { items: demo.alerts, total: 9 }),
        loadOrDemo(() => getRank(this.params({ type: RANK_PARAM[this.rankTab] })), demo.rank),
        loadOrDemo(() => getTrend(p), demo.trend),
        loadOrDemo(() => getDuty(p), demo.duty)
      ])
      if (this.destroyed) return
      const [kpi, map, alerts, rank, trend, duty] = results
      // 只要有一个接口降级就明确标注，避免"KPI 真实、其余演示"还挂着 LIVE 徽标
      this.demoEndpoints = ['kpi', 'map', 'alerts', 'rank', 'trend', 'duty']
        .filter((_, i) => results[i].demo)

      this.kpi = kpi.data || demo.kpi
      this.stations = (map.data && map.data.points) || demo.stations
      this.mapStats = (map.data && map.data.stats) || demo.mapStats
      this.alerts = (alerts.data && alerts.data.items) || demo.alerts
      this.alertTotal = this.resolveTotal(alerts.data, this.alerts.length)
      this.rank = rank.data || demo.rank
      this.trend = trend.data || demo.trend
      this.duty = duty.data || demo.duty
      this.loadDetail(this.selectedId)
    },
    resolveTotal(payload, fallback) {
      // 后端返回 0 是有效值，不能用 || 兜底
      return payload && typeof payload.total === 'number' ? payload.total : fallback
    },
    async loadDetail(stationId) {
      if (!stationId) return
      const seq = ++this.detailSeq
      this.detailLoading = true
      const res = await loadOrDemo(() => getStationDetail(stationId), demo.detail)
      // 快速连点站点时，只认最后一次请求
      if (this.destroyed || seq !== this.detailSeq) return
      this.detailLoading = false
      this.detail = res.data || EMPTY_DETAIL
    },
    onSelectStation(id) {
      if (String(id) === String(this.selectedId)) return
      this.selectedId = id
      const hit = this.stations.find(s => String(s.id) === String(id))
      // 不清空成演示枪位：只占位站点名，枪位矩阵等真实详情返回
      this.detail = { ...EMPTY_DETAIL, id, name: hit ? hit.name : '' }
      this.loadDetail(id)
    },
    onSegment(seg) {
      this.segment = seg
      invalidate('station')
      this.loadAll()
    },
    onRankTab(tab) {
      if (tab === this.rankTab) return
      this.rankTab = tab
      this.loadRank()
    },
    async loadRank() {
      const res = await loadOrDemo(
        () => getRank(this.params({ type: RANK_PARAM[this.rankTab] })),
        demo.rank
      )
      if (this.destroyed) return
      this.rank = res.data || demo.rank
    },
    goFaultMonitor() {
      this.$router.push('/device/faultMonitor').catch(() => {})
    },
    segColor(seg) {
      if (seg.color === 'accent') return 'var(--sc-accent)'
      if (seg.color === 'danger') return 'var(--sc-danger)'
      if (seg.color === 'warn') return 'var(--sc-warn)'
      return seg.color
    },
    segStyle(seg) {
      return {
        width: `${seg.pct}%`,
        background: this.segColor(seg),
        color: seg.textColor || undefined
      }
    },
    async startTimer() {
      // 截图/自动化环境用 ?refresh=0 关掉轮询，避免定时器把页面一直挂住
      if (window.location && /(?:\?|&)refresh=0(?:&|$)/.test(window.location.search || '')) {
        return
      }

      const mock = await getVisualMockStatus({ silent: true })
        .then(res => (res && res.code === 200 ? res.data : null))
        .catch(() => null)
      // await 期间可能已切走页面：此时不能再挂定时器
      if (this.destroyed) return
      const ms = mock && mock.mockEnabled ? (mock.tickIntervalMs || MOCK_MS) : REALTIME_MS
      this.clearTimer()
      this.timer = setInterval(() => {
        if (document.hidden) return
        this.loadAll()
      }, Math.max(3000, ms))
    },
    subscribeAlerts() {
      // SSE 只推告警增量：到达即覆盖面板，定时轮询继续兜底
      this.startScreenStream('station', (event, data) => {
        if (event === 'alerts' && Array.isArray(data)) {
          this.alerts = data
          this.alertTotal = data.length
        }
      })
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

/* ---- 枪位矩阵面板 ---- */
.gun-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 11px 14px;
	border-bottom: 1px solid var(--sc-hair-soft);

	.st {
		display: flex;
		align-items: baseline;
		gap: 10px;
		min-width: 0;

		b {
			font-size: 13px;
			font-weight: 600;
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
		}
		em {
			font-style: normal;
			font-size: 10px;
			color: var(--sc-text-mute);
			font-family: var(--sc-mono);
			letter-spacing: 0.08em;
			white-space: nowrap;
		}
	}
}

.gun-loading {
	position: absolute;
	inset: 0;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 12px;
	color: var(--sc-text-mute);
}

.gun-foot {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 8px 14px;
	border-top: 1px solid var(--sc-hair-soft);
	font-size: 11px;
	color: var(--sc-text-dim);

	.lg {
		display: flex;
		gap: 14px;

		i {
			display: inline-block;
			width: 7px;
			height: 7px;
			border-radius: 1px;
			margin-right: 5px;

			&.busy {
				background: var(--sc-accent);
			}
			&.idle {
				background: #0d1116;
				border: 1px solid var(--sc-hair);
			}
			&.fault {
				background: var(--sc-danger);
			}
			&.off {
				background: #0d1116;
				border: 1px dashed #2c3540;
			}
		}
	}
	.kpis {
		display: flex;
		gap: 16px;
		font-family: var(--sc-mono);
		font-size: 11px;
		margin: 0;

		b {
			color: var(--sc-text);
			font-weight: 500;
		}
	}
}

/* ---- 排行 tab ---- */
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

/* ---- 枪状态时长 ---- */
.duty {
	padding: 12px 14px 0;

	.stackbar {
		display: flex;
		height: 26px;
		border-radius: 2px;
		overflow: hidden;
		gap: 2px;

		div {
			display: flex;
			align-items: center;
			justify-content: center;
			font-family: var(--sc-mono);
			font-size: 10px;
			color: #0a0c0f;
		}
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		margin-top: 10px;
		font-size: 10px;
		color: var(--sc-text-dim);

		i {
			display: inline-block;
			width: 7px;
			height: 7px;
			border-radius: 1px;
			margin-right: 5px;
		}
		b {
			font-family: var(--sc-mono);
			color: var(--sc-text);
			font-weight: 500;
			margin-left: 5px;
		}
	}
}

.zero {
	margin-top: 12px;
	padding-top: 10px;
	border-top: 1px dashed var(--sc-hair-soft);

	&:last-child {
		border-top: 1px solid var(--sc-hair-soft);
	}
	.lbl {
		font-size: 11px;
		color: var(--sc-text-dim);
		display: flex;
		align-items: center;
		gap: 7px;
		margin-bottom: 8px;
	}
	.zero-list {
		display: flex;
		flex-direction: column;
		gap: 7px;

		div {
			display: grid;
			grid-template-columns: 1fr 52px 84px;
			align-items: center;
			font-size: 11px;
			color: var(--sc-text-dim);
		}
		b {
			font-family: var(--sc-mono);
			font-weight: 500;
			color: var(--sc-warn);
		}
		em {
			font-style: normal;
			font-family: var(--sc-mono);
			text-align: right;
			color: var(--sc-text-mute);
		}
	}
	.comp {
		display: flex;
		height: 8px;
		border-radius: 2px;
		overflow: hidden;
		gap: 2px;

		span {
			display: block;
			background: var(--sc-danger);

			&:nth-child(2) {
				opacity: 0.62;
			}
			&:nth-child(3) {
				opacity: 0.42;
			}
			&:nth-child(4) {
				opacity: 0.26;
			}
		}
	}
	.comp-legend {
		display: flex;
		gap: 12px;
		margin-top: 8px;
		font-size: 10px;
		color: var(--sc-text-mute);
		font-family: var(--sc-mono);
	}
}
</style>
