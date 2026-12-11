<template>
  <ScreenShell
    active="station"
    :live-text="streamConnected ? '实时推送' : '轮询同步'"
    :demo="demoText"
    title="电站运营"
    en="station operations"
    :meta="`SHENZHEN · ${stations.length} SITES`"
  >
    <section class="kpis">
      <KpiTile v-for="item in kpi" :key="item.label" v-bind="item" />
    </section>

    <!-- 地图做主背景，排行/告警/枪状态悬浮在两侧，中间留出地图 -->
    <section class="stage">
      <ScreenMap
        class="stage-map"
        :points="stations"
        :selected-id="selectedId"
        :stats="mapStats"
        :show-card="false"
        :show-stats="false"
        :show-legend="false"
        @select="onSelectStation"
      />

      <!-- 地图自带的统计/图例交给页面渲染，摆在中轴，给两侧悬浮卡片让位 -->
      <div class="stage-stats">
        <div v-for="s in mapStats" :key="s.label">
          <span>{{ s.label }}</span>
          <b :style="s.tone ? { color: `var(--sc-${s.tone})` } : null">{{ s.value }}</b>
        </div>
      </div>

      <div class="stage-legend">
        <span><i class="ok" />正常</span>
        <span><i class="warn" />预警 · 零收入/掉量</span>
        <span><i class="fault" />故障</span>
      </div>

      <div class="stage-overlay">
        <div class="col left">
          <ScreenPanel title="站点排行" class="glass">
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
        </div>

        <div class="col right">
          <ScreenPanel
            title="告警与待办"
            :foot="`查看全部 ${alertTotal} 条告警与待办`"
            class="glass alerts-panel"
            @foot="goFaultMonitor"
          >
            <template #head>
              <div class="chip red">{{ alertTotal }} 待处理</div>
            </template>
            <div class="alerts-scroll">
              <AlertStream :items="alerts" />
            </div>
          </ScreenPanel>

          <ScreenPanel title="枪状态时长占比" :meta="dutyMeta" class="glass duty-panel">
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
        </div>
      </div>

      <div class="map-note">
        <b>站点健康分布</b>
        <span>点击站点查看枪位</span>
      </div>
    </section>

    <!-- 站点枪位弹窗：点地图站点时弹出，不再常驻占屏 -->
    <div v-if="detailOpen" class="gun-modal" @click.self="closeDetail">
      <div class="gun-dialog">
        <header class="gun-head">
          <div class="st">
            <b>{{ detail.name || '--' }}</b>
            <em>{{ detail.code || '--' }} / {{ detail.piles || 0 }} PILES / {{ guns.length }} GUNS</em>
          </div>
          <button class="gun-close" type="button" @click="closeDetail">✕</button>
        </header>
        <div class="gun-sum">
          <span>当前功率 <b>{{ summary.power }}</b> kW</span>
          <span>枪位 <b>{{ guns.length }}</b> 把</span>
          <div class="lg">
            <span><i class="busy" />充电中 <b>{{ gunCounts.busy }}</b></span>
            <span><i class="idle" />空闲 <b>{{ gunCounts.idle }}</b></span>
            <span><i class="fault" />故障 <b>{{ gunCounts.fault }}</b></span>
            <span><i class="off" />离线 <b>{{ gunCounts.off }}</b></span>
          </div>
        </div>
        <div class="gun-body">
          <div v-if="detailLoading && !guns.length" class="gun-loading">加载站点详情…</div>
          <GunMatrix v-else :guns="guns" />
        </div>
      </div>
    </div>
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
import screenStream from '../mixins/screenStream'
import demo from './demo'
import {
  getKpi, getStationMap, getStationDetail, getAlerts, getRank, getDuty, loadOrDemo
} from '@/api/screen/station'
import { getVisualMockStatus } from '@/api/largeScreen/largeScreen'

const REALTIME_MS = 30000
const MOCK_MS = 5000
/** 大屏不给区间选择：固定今日口径（原来切 7/30 天只换缓存 key，数值口径仍是当日） */
const RANGE_TODAY = 'today'
const RANK_TABS = ['收入', '电量', '利用率']
const RANK_PARAM = { 收入: 'income', 电量: 'energy', 利用率: 'utilization' }
const DEMO_KEYS = ['kpi', 'map', 'alerts', 'rank', 'duty']

const EMPTY_DETAIL = { id: '', name: '', code: '', piles: 0, guns: [], summary: { power: 0, orders: 0, income: 0 }}

export default {
  name: 'ScreenStation',
  components: {
    ScreenShell, ScreenPanel, KpiTile, ScreenMap, GunMatrix, AlertStream, RankList
  },
  mixins: [screenStream],
  data() {
    return {
      rankTabs: RANK_TABS,
      rankTab: '收入',
      demoEndpoints: [],
      kpi: demo.kpi,
      stations: demo.stations,
      mapStats: demo.mapStats,
      selectedId: demo.detail.id,
      detail: demo.detail,
      detailOpen: false,
      detailLoading: false,
      alerts: demo.alerts,
      alertTotal: 9,
      rank: demo.rank,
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
    /** 枪位按状态计数：弹窗顶部直接给出四态分布，比列一堆“0”更有用 */
    gunCounts() {
      const counts = { busy: 0, idle: 0, fault: 0, off: 0 }
      this.guns.forEach(gun => {
        if (counts[gun.status] !== undefined) counts[gun.status]++
      })
      return counts
    },
    summary() {
      return (this.detail && this.detail.summary) || { power: 0, orders: 0, income: 0 }
    },
    demoText() {
      const n = this.demoEndpoints.length
      return n ? `DEMO · ${n} 个接口降级` : ''
    },
    /** 枪状态时长锚点日：状态日表可能滞后，把实际日期标在标题上 */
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
    document.addEventListener('keydown', this.onKeydown)
  },
  beforeDestroy() {
    this.destroyed = true
    this.clearTimer()
    document.removeEventListener('visibilitychange', this.onVisibility)
    document.removeEventListener('keydown', this.onKeydown)
  },
  methods: {
    todayLabel() {
      const now = new Date()
      const month = String(now.getMonth() + 1).padStart(2, '0')
      const day = String(now.getDate()).padStart(2, '0')
      return `${now.getFullYear()}-${month}-${day}`
    },
    params(extra) {
      return { range: RANGE_TODAY, ...(extra || {}) }
    },
    async loadAll() {
      const p = this.params()
      const results = await Promise.all([
        loadOrDemo(() => getKpi(p), demo.kpi),
        loadOrDemo(() => getStationMap(p), { points: demo.stations, stats: demo.mapStats }),
        loadOrDemo(() => getAlerts(p), { items: demo.alerts, total: 9 }),
        loadOrDemo(() => getRank(this.params({ type: RANK_PARAM[this.rankTab] })), demo.rank),
        loadOrDemo(() => getDuty(p), demo.duty)
      ])
      if (this.destroyed) return
      const [kpi, map, alerts, rank, duty] = results
      // 只要有一个接口降级就明确标注，避免"KPI 真实、其余演示"还挂着 LIVE 徽标
      this.demoEndpoints = DEMO_KEYS.filter((_, i) => results[i].demo)

      this.kpi = kpi.data || demo.kpi
      this.stations = (map.data && map.data.points) || demo.stations
      this.mapStats = (map.data && map.data.stats) || demo.mapStats
      this.alerts = (alerts.data && alerts.data.items) || demo.alerts
      this.alertTotal = this.resolveTotal(alerts.data, this.alerts.length)
      this.rank = rank.data || demo.rank
      this.duty = duty.data || demo.duty
      // 弹窗开着才需要刷新选中站枪位，别为看不见的弹窗多打一次接口
      if (this.detailOpen) this.loadDetail(this.selectedId)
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
      const hit = this.stations.find(s => String(s.id) === String(id))
      this.selectedId = id
      // 弹窗先占位站点名，枪位等真实详情返回
      this.detail = { ...EMPTY_DETAIL, id, name: hit ? hit.name : '' }
      this.detailOpen = true
      this.loadDetail(id)
    },
    closeDetail() {
      this.detailOpen = false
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
    },
    /** 弹窗支持 ESC 关闭（大屏常配遥控/键盘，别强制去点 ✕） */
    onKeydown(e) {
      if (e.key === 'Escape' && this.detailOpen) {
        this.closeDetail()
      }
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

/* ---- 地图主舞台 ---- */
.stage {
	position: relative;
	flex: 1;
	min-height: 0;
	border: 1px solid var(--sc-hair-soft);
	border-radius: 3px;
	overflow: hidden;
	background: #0c1218;
}

.stage-overlay {
	position: absolute;
	inset: 0;
	display: grid;
	grid-template-columns: 320px 1fr 372px;
	gap: 12px;
	padding: 12px;
	pointer-events: none;

	.col {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-height: 0;
		pointer-events: auto;
	}

	.left {
		grid-column: 1;
		height: 100%;
	}

	.right {
		grid-column: 3;
		height: 100%;
	}

	.alerts-panel {
		flex: 1 1 auto;
		min-height: 0;
	}

	.duty-panel {
		flex: 0 0 424px;
	}
}

/* 玻璃面板：左右两侧半透明，中间完整露出地图 */
.stage ::v-deep .panel {
	background: rgba(9, 12, 16, 0.72);
	backdrop-filter: blur(7px);
	-webkit-backdrop-filter: blur(7px);
	border-color: rgba(255, 255, 255, 0.09);
	box-shadow: 0 12px 32px rgba(0, 0, 0, 0.42);
}

.stage ::v-deep .left .panel {
	flex: 1;
}

.alerts-scroll {
	position: absolute;
	inset: 0;
	overflow-y: auto;

	&::-webkit-scrollbar {
		width: 0;
	}
}

.stage-stats {
	position: absolute;
	left: 50%;
	top: 12px;
	transform: translateX(-50%);
	display: flex;
	gap: 22px;
	padding: 8px 16px;
	background: rgba(10, 12, 15, 0.78);
	border: 1px solid var(--sc-hair);
	border-radius: 3px;
	pointer-events: none;

	div {
		display: flex;
		align-items: baseline;
		gap: 8px;
		font-size: 11px;
		color: var(--sc-text-dim);
	}

	b {
		font-family: var(--sc-mono);
		font-weight: 500;
		color: var(--sc-text);
	}
}

.stage-legend {
	position: absolute;
	left: 50%;
	bottom: 14px;
	transform: translateX(-50%);
	display: flex;
	gap: 14px;
	font-size: 10px;
	color: var(--sc-text-dim);
	pointer-events: none;

	i {
		display: inline-block;
		width: 6px;
		height: 6px;
		border-radius: 50%;
		margin-right: 5px;
		vertical-align: 1px;

		&.ok {
			background: var(--sc-accent);
		}
		&.warn {
			background: var(--sc-warn);
		}
		&.fault {
			background: var(--sc-danger);
		}
	}
}

.map-note {
	position: absolute;
	left: 50%;
	bottom: 40px;
	transform: translateX(-50%);
	display: flex;
	align-items: baseline;
	gap: 10px;
	pointer-events: none;

	b {
		font-size: 13px;
		letter-spacing: 0.08em;
		color: #d5dde5;
	}

	span {
		font-size: 10px;
		color: var(--sc-text-mute);
	}
}

/* ---- 枪位弹窗 ---- */
.gun-modal {
	position: absolute;
	inset: 0;
	z-index: 30;
	display: flex;
	align-items: center;
	justify-content: center;
	background: rgba(4, 6, 8, 0.62);
	backdrop-filter: blur(3px);
}

.gun-dialog {
	width: 780px;
	max-height: 76%;
	display: flex;
	flex-direction: column;
	background: rgba(12, 16, 20, 0.97);
	border: 1px solid rgba(47, 203, 119, 0.32);
	border-radius: 4px;
	box-shadow: 0 24px 64px rgba(0, 0, 0, 0.6);
	overflow: hidden;
}

.gun-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 14px 16px;
	border-bottom: 1px solid var(--sc-hair-soft);

	.st {
		display: flex;
		align-items: baseline;
		gap: 10px;
		min-width: 0;

		b {
			font-size: 15px;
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

.gun-close {
	width: 26px;
	height: 26px;
	border: 1px solid var(--sc-hair);
	border-radius: 2px;
	background: transparent;
	color: var(--sc-text-dim);
	cursor: pointer;
	font-size: 12px;
	line-height: 1;

	&:hover {
		color: var(--sc-text);
		border-color: var(--sc-accent);
	}
}

.gun-sum {
	display: flex;
	align-items: center;
	gap: 22px;
	padding: 10px 16px;
	border-bottom: 1px solid var(--sc-hair-soft);
	font-family: var(--sc-mono);
	font-size: 11px;
	color: var(--sc-text-dim);

	b {
		color: var(--sc-text);
		font-weight: 500;
	}

	.lg {
		display: flex;
		gap: 14px;
		margin-left: auto;

		b {
			color: var(--sc-text);
			font-weight: 500;
			margin-left: 2px;
		}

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
}

.gun-body {
	flex: 1;
	min-height: 0;
	position: relative;
	overflow-y: auto;

	&::-webkit-scrollbar {
		width: 0;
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
		}
	}
	.comp-legend {
		display: flex;
		justify-content: space-between;
		margin-top: 6px;
		font-size: 10px;
		color: var(--sc-text-mute);
		font-family: var(--sc-mono);
	}
}
</style>
