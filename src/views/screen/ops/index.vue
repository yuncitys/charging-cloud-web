<template>
  <ScreenShell
    active="ops"
    live-text="轮询同步"
    :demo="demoText"
    title="运维值班"
    en="ops duty · 7×24"
    :meta="`值班 ${dutyName} · ${dutyShift}`"
  >
    <section class="kpis">
      <KpiTile v-for="item in kpi" :key="item.label" v-bind="item" />
    </section>

    <section class="grid">
      <!-- 工单流转 -->
      <ScreenPanel
        title="工单流转"
        :meta="`${tickets.asOf || '当日'} · 新增 ${tickets.openedToday || 0} · 关闭 ${tickets.closedToday || 0}`"
      >
        <KanbanBoard :columns="tickets.columns" />
      </ScreenPanel>

      <!-- 故障站点分布（地图放中间） -->
      <ScreenPanel title="故障站点分布" meta="点大小 = 故障枪数">
        <ScreenMap
          :points="mapPoints"
          :selected-id="selectedId"
          :stats="mapStats"
          @select="selectedId = $event"
        />
      </ScreenPanel>

      <!-- 超时 / 高风险工单 -->
      <ScreenPanel title="超时 / 高风险工单" meta="SLA 4h">
        <BarList :rows="slaRows" />
      </ScreenPanel>

      <!-- 告警实时流 -->
      <ScreenPanel title="告警实时流" :foot="`进入告警监控 · 共 ${alertTotal} 条告警`" @foot="goFaultMonitor">
        <template #head>
          <div class="chip red">{{ alertTotal }} 条告警</div>
        </template>
        <div
          ref="alertsScroll"
          class="alerts-scroll"
          @mouseenter="alertsPaused = true"
          @mouseleave="alertsPaused = false"
        >
          <AlertStream :items="alerts" />
        </div>
      </ScreenPanel>

      <!-- 告警类型分布 + 24h 趋势 -->
      <ScreenPanel title="告警类型分布" :meta="alarmMeta">
        <BarList :rows="typeRows" />
        <div class="trend-head">
          <span>24H 告警量</span><span>{{ alarmStat.peak }}</span>
        </div>
        <div class="mini-chart">
          <BarLineChart
            :line="alarmStat.hourly"
            :max-line="hourlyScale.max"
            :y-ticks-config="hourlyScale.ticks"
            :axis-labels="hourAxisLabels"
            area
            line-color="#FF5C3D"
            :clickable="hourly.length > 1"
            :tip-titles="hourTitles"
            :tip-lines="alarmTipLines"
            :width="686"
            :height="140"
          />
        </div>
      </ScreenPanel>

      <!-- 故障影响面 -->
      <ScreenPanel title="故障影响面" :meta="impactMeta">
        <StatTiles :items="impact.tiles" />
        <div class="mini-chart" style="height: 168px">
          <BarLineChart
            :bars="impactBars"
            :max-bar="impact.maxBar"
            :axis-labels="impact.axisLabels"
            clickable
            :tip-titles="impactTipTitles"
            :tip-lines="impactTipLines"
            :width="514"
            :height="168"
          />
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
import AlertStream from '../components/AlertStream'
import KanbanBoard from '../components/KanbanBoard'
import BarList from '../components/BarList'
import BarLineChart from '../components/BarLineChart'
import StatTiles from '../components/StatTiles'
import demo from './demo'
import { getKpi, getStationMap, getAlerts, getTickets, getSla, getAlarmStat, getImpact, loadOrDemo } from '@/api/screen/ops'
import { getVisualMockStatus } from '@/api/largeScreen/largeScreen'

const REALTIME_MS = 20000
const MOCK_MS = 5000

export default {
  name: 'ScreenOps',
  components: {
    ScreenShell, ScreenPanel, KpiTile, ScreenMap, AlertStream, KanbanBoard, BarList, BarLineChart, StatTiles
  },
  data() {
    return {
      dutyName: '张伟',
      dutyShift: '早班 08:00-20:00',
      demoEndpoints: [],
      kpi: demo.kpi,
      stations: demo.stations,
      mapStats: demo.mapStats,
      selectedId: '',
      alerts: demo.alerts,
      alertTotal: demo.alerts.length,
      alertsPaused: false,
      alertsTimer: null,
      tickets: demo.tickets,
      sla: demo.sla,
      alarmStat: demo.alarmStat,
      impact: demo.impact,
      timer: null,
      destroyed: false,
      loadSeq: 0
    }
  },
  computed: {
    slaRows() {
      return (this.sla.rows || []).map(r => ({
        label: r.label,
        meta: r.meta,
        value: r.pct,
        pct: r.pct,
        display: r.display,
        tone: r.tone
      }))
    },
    typeRows() {
      return this.alarmStat.types || []
    },
    hourly() {
      return this.alarmStat.hourly || []
    },
    /** 24 小时标题（00:00 ~ 23:00），给点击提示用 */
    hourTitles() {
      return Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`)
    },
    impactTipTitles() {
      return this.impact.axisLabels || []
    },
    alarmMeta() {
      const total = this.alarmStat.total != null ? this.alarmStat.total : this.alarmTotal
      const asOf = this.alarmStat.asOf ? this.alarmStat.asOf.slice(5) : '今日'
      return `${asOf} · 共 ${total} 条`
    },
    impactMeta() {
      const asOf = this.impact.asOf ? ` · ${this.impact.asOf.slice(5)}` : ''
      return `近 7 日${asOf}`
    },
    demoText() {
      const n = this.demoEndpoints.length
      return n ? `DEMO · ${n} 个接口降级` : ''
    },
    alarmTotal() {
      return this.alarmStat.total != null
        ? this.alarmStat.total
        : (this.alarmStat.types || []).reduce((sum, t) => sum + Number(t.value || 0), 0)
    },
    mapPoints() {
      // 运维屏点大小按故障枪数，不是总枪数
      return (this.stations || []).map(p => ({ ...p, weight: p.faults != null ? p.faults : p.guns }))
    },
    /** 24 小时 X 轴：0~23 每小时一个刻度，和 24 个数据点一一对齐 */
    hourAxisLabels() {
      return (this.alarmStat.hourly || []).map((_, i) => String(i).padStart(2, '0'))
    },
    /** Y 轴按“条数”取整数刻度（0/2/4/…），上限取整到刻度整数倍 */
    hourlyScale() {
      const values = (this.alarmStat.hourly || []).map(Number)
      const max = Math.max(0, ...values)
      const rawStep = Math.max(1, max / 4)
      const pow = Math.pow(10, Math.floor(Math.log10(rawStep)))
      const n = rawStep / pow
      const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
      const step = Math.max(1, Math.ceil((steps.find(s => n <= s) || 10) * pow))
      const top = Math.max(step, Math.ceil(max / step) * step)
      const ticks = []
      for (let value = 0; value <= top; value += step) {
        ticks.push(value)
      }
      return { max: top, ticks }
    },
    impactBars() {
      const bars = this.impact.bars || []
      return bars.map((v, i) => ({ value: v, dim: i < bars.length - 1 }))
    }
  },
  created() {
    this.loadAll()
  },
  mounted() {
    this.startTimer()
    this.startAlertsScroll()
    document.addEventListener('visibilitychange', this.onVisibility)
  },
  beforeDestroy() {
    this.destroyed = true
    this.clearTimer()
    this.clearAlertsScroll()
    document.removeEventListener('visibilitychange', this.onVisibility)
  },
  methods: {
    params() {
      return { range: 'today' }
    },
    async loadAll() {
      const seq = ++this.loadSeq
      const p = this.params()
      const results = await Promise.all([
        loadOrDemo(() => getKpi(p), demo.kpi),
        loadOrDemo(() => getStationMap(p), { points: demo.stations, stats: demo.mapStats }),
        loadOrDemo(() => getAlerts(p), { items: demo.alerts, total: demo.alerts.length }),
        loadOrDemo(() => getTickets(p), demo.tickets),
        loadOrDemo(() => getSla(p), demo.sla),
        loadOrDemo(() => getAlarmStat(p), demo.alarmStat),
        loadOrDemo(() => getImpact(p), demo.impact)
      ])
      if (this.destroyed || seq !== this.loadSeq) return
      const names = ['kpi', 'map', 'alerts', 'tickets', 'sla', 'alarmStat', 'impact']
      this.demoEndpoints = names.filter((_, i) => results[i].demo)
      const [kpi, map, alerts, tickets, sla, alarmStat, impact] = results
      this.kpi = kpi.data || demo.kpi
      this.stations = (map.data && map.data.points) || demo.stations
      this.mapStats = (map.data && map.data.stats) || demo.mapStats
      this.alerts = (alerts.data && alerts.data.items) || demo.alerts
      this.tickets = tickets.data || demo.tickets
      this.sla = sla.data || demo.sla
      this.alarmStat = alarmStat.data || demo.alarmStat
      this.impact = impact.data || demo.impact
      this.alertTotal = this.alarmTotal
    },
    /** 点击 24H 告警某个小时 */
    alarmTipLines(index) {
      return [
        { text: `告警 ${Number((this.hourly || [])[index] || 0)} 条`, tone: 'accent' },
        { text: this.alarmStat.asOf ? `数据日 ${this.alarmStat.asOf.slice(5)}` : '', tone: 'info' }
      ].filter(item => item.text)
    },
    /** 点击影响面某一天 */
    impactTipLines(index) {
      return [
        { text: `故障工单 ${Number((this.impact.bars || [])[index] || 0)} 单`, tone: 'accent' },
        { text: '近 7 日窗口', tone: 'info' }
      ]
    },
    goFaultMonitor() {
      this.$router.push('/device/faultMonitor').catch(() => {})
    },
    /** 告警面板缓慢自动滚动：滚到底回顶部，鼠标悬停暂停 */
    startAlertsScroll() {
      this.clearAlertsScroll()
      this.alertsTimer = setInterval(() => {
        const el = this.$refs.alertsScroll
        if (!el || this.alertsPaused || document.hidden) return
        if (el.scrollHeight <= el.clientHeight + 1) return
        const next = el.scrollTop + 1
        el.scrollTop = next + el.clientHeight >= el.scrollHeight - 1 ? 0 : next
      }, 60)
    },
    clearAlertsScroll() {
      if (this.alertsTimer) clearInterval(this.alertsTimer)
      this.alertsTimer = null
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
.trend-head {
	display: flex;
	justify-content: space-between;
	padding: 6px 14px;
	font-size: 10px;
	color: var(--sc-text-mute);
	font-family: var(--sc-mono);
	border-top: 1px solid var(--sc-hair-soft);
	margin-top: 6px;
}
.mini-chart {
	position: relative;
	height: 140px;
}
.alerts-scroll {
	position: absolute;
	inset: 0;
	overflow-y: auto;

	&::-webkit-scrollbar {
		width: 0;
	}
}
</style>
