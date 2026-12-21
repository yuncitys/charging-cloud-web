<template>
  <ScreenShell
    :live-text="streamConnected ? '实时推送' : '轮询同步'"
    title="电站运营"
    en="station operations"
    :meta="`${dataDate} · ${stations.length} SITES`"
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
            <div
              ref="alertsScroll"
              class="alerts-scroll"
              @mouseenter="alertsPaused = true"
              @mouseleave="alertsPaused = false"
            >
              <AlertStream :items="alerts" />
            </div>
          </ScreenPanel>

          <ScreenPanel title="枪状态时长占比" :meta="dutyMeta" class="glass duty-panel">
            <div v-if="duty" class="duty">
              <DonutChart
                :data="dutyDonut"
                :size="152"
                :thickness="18"
                :center-value="gunTotal"
                center-label="枪位"
              />
              <div class="duty-chips">
                <span class="chip amber">零收入 {{ dutyZeroTotal }} 站</span>
                <span class="chip red">故障+离线 {{ (duty && duty.faults && duty.faults.total) || 0 }} 把</span>
              </div>
            </div>
            <div v-else class="duty-empty">今日暂无枪状态时长数据</div>
          </ScreenPanel>
        </div>
      </div>

      <div class="map-note">
        <b>站点健康分布</b>
        <span>点击站点查看枪位</span>
      </div>
    </section>

    <!-- 站点详情弹窗：点地图站点时弹出，不做毛玻璃，直接展示数据 -->
    <div v-if="detailOpen" class="station-modal" @click.self="closeDetail">
      <div class="station-dialog">
        <header class="sd-head">
          <div class="st">
            <b>{{ detail.name || '--' }}</b>
            <em>{{ detail.piles || 0 }} PILES · {{ guns.length }} GUNS</em>
          </div>
          <button class="sd-close" type="button" @click="closeDetail">✕</button>
        </header>

        <div class="sd-body">
          <div class="sd-sum">
            <span>当前功率 <b>{{ summary.power }}</b> kW</span>
            <span>枪位 <b>{{ guns.length }}</b> 把</span>
          </div>

          <!-- 快充 / 慢充 / 超充：每类四态计数 -->
          <section class="sd-groups">
            <div v-for="g in detailGroups" :key="g.key" class="sd-group">
              <div class="sd-group-name">{{ g.label }}<b>{{ g.total }}</b></div>
              <div class="sd-states">
                <div class="st charging"><span>充电</span><b>{{ g.charging }}</b></div>
                <div class="st fault"><span>故障</span><b>{{ g.fault }}</b></div>
                <div class="st idle"><span>空闲</span><b>{{ g.idle }}</b></div>
                <div class="st off"><span>离线</span><b>{{ g.offline }}</b></div>
              </div>
            </div>
          </section>

          <!-- 近 7 日电量 / 金额 -->
          <section class="sd-trend">
            <div class="sd-t">近 7 日充电数据<em>点击日期查看单日</em></div>
            <svg
              v-if="trendChart.hasData"
              class="sd-trend-svg"
              :viewBox="`0 0 ${trendChart.W} ${trendChart.H}`"
              preserveAspectRatio="none"
            >
              <g v-for="(tick, ti) in trendChart.ticks" :key="`tick-${ti}`">
                <line
                  :x1="trendChart.PL"
                  :y1="tick.y"
                  :x2="trendChart.PL + trendChart.IW"
                  :y2="tick.y"
                  stroke="var(--sc-hair-soft)"
                />
                <text :x="trendChart.PL - 8" :y="tick.y + 3" text-anchor="end" class="tick">{{ tick.v }}</text>
              </g>
              <path :d="trendChart.kwhPath" fill="none" stroke="var(--sc-chart-kwh)" stroke-width="1.8" />
              <path :d="trendChart.moneyPath" fill="none" stroke="var(--sc-chart-money)" stroke-width="1.8" />
              <circle
                v-for="(p, pi) in trendChart.kwhPoints"
                :key="`k-${pi}`"
                :cx="p.x"
                :cy="p.y"
                r="2.6"
                fill="var(--sc-bg)"
                stroke="var(--sc-chart-kwh)"
                stroke-width="1.6"
              />
              <circle
                v-for="(p, pi) in trendChart.moneyPoints"
                :key="`m-${pi}`"
                :cx="p.x"
                :cy="p.y"
                r="2.6"
                fill="var(--sc-bg)"
                stroke="var(--sc-chart-money)"
                stroke-width="1.6"
              />
              <!-- 日期画在 SVG 里，与数据点用同一个 x 公式，首尾也对齐 -->
              <text
                v-for="(item, xi) in trendChart.xLabels"
                :key="`x-${xi}`"
                :x="item.x"
                :y="trendChart.H - 8"
                text-anchor="middle"
                class="tick"
              >{{ item.text }}</text>

              <!-- 选中某天：竖线 + 高亮点 + 数值提示 -->
              <g v-if="trendTip" style="pointer-events: all" @click.stop>
                <line
                  :x1="trendTip.xPoint"
                  :y1="trendChart.PT"
                  :x2="trendTip.xPoint"
                  :y2="trendChart.PT + trendChart.IH"
                  stroke="var(--sc-chart-kwh)"
                  stroke-opacity="0.45"
                  stroke-dasharray="3 4"
                />
                <circle
                  :cx="trendTip.xPoint"
                  :cy="trendChart.kwhPoints[trendActive].y"
                  r="4"
                  fill="var(--sc-bg)"
                  stroke="var(--sc-chart-kwh)"
                  stroke-width="2"
                />
                <circle
                  :cx="trendTip.xPoint"
                  :cy="trendTip.moneyY"
                  r="4"
                  fill="var(--sc-bg)"
                  stroke="var(--sc-chart-money)"
                  stroke-width="2"
                />
                <rect
                  :x="trendTip.x"
                  :y="trendTip.y"
                  :width="trendTip.width"
                  :height="trendTip.height"
                  rx="3"
                  class="sd-tip-box"
                />
                <text :x="trendTip.x + 10" :y="trendTip.y + 17" class="sd-tip-day">{{ trendTip.day }}</text>
                <text :x="trendTip.x + 10" :y="trendTip.y + 36" class="sd-tip-kwh">电量 {{ trendTip.kwh }} kWh</text>
                <text :x="trendTip.x + 10" :y="trendTip.y + 53" class="sd-tip-money">金额 ¥{{ trendTip.money }}</text>
              </g>

              <!-- 命中区：每天一条竖带，点击切换选中日 -->
              <g class="sd-hit">
                <rect
                  v-for="(band, bi) in trendChart.bands"
                  :key="`hit-${bi}`"
                  :x="band.x"
                  :y="0"
                  :width="band.w"
                  :height="trendChart.H"
                  fill="transparent"
                  style="pointer-events: all"
                  @click="selectTrendDay(bi)"
                />
              </g>
            </svg>
            <div v-else class="sd-empty">近 7 日暂无充电数据</div>
            <div v-if="trendChart.hasData" class="sd-legend">
              <span><i class="kwh" />电量 kWh</span>
              <span><i class="money" />金额 ¥</span>
            </div>
          </section>

          <!-- 枪位明细：按设备分组，一眼看清枪属于哪台桩 -->
          <section class="sd-guns">
            <div class="sd-t">枪位明细<em>按设备分组</em></div>
            <div v-for="(dev, di) in deviceRows" :key="`dev-${di}`" class="sd-device">
              <div class="sd-device-head">
                <b>{{ dev.code }}</b>
                <span class="chip">{{ dev.typeLabel }}</span>
                <em>{{ dev.powerKw }} kW · {{ dev.guns.length }} 枪</em>
              </div>
              <div class="sd-device-guns">
                <span v-for="gun in dev.guns" :key="gun.code" :class="['sd-gun', gun.status]">
                  <b>{{ gun.code }}</b>
                  <span>{{ gun.value }}</span>
                  <em>{{ gun.note }}</em>
                </span>
              </div>
            </div>
            <div v-if="!deviceRows.length && !detailLoading" class="sd-empty">暂无枪位数据</div>
          </section>

          <div v-if="detailLoading && !guns.length" class="sd-loading">加载站点详情…</div>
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
import AlertStream from '../components/AlertStream'
import RankList from '../components/RankList'
import DonutChart from '../components/DonutChart'
import screenStream from '../mixins/screenStream'
import {
  getKpi, getStationMap, getStationDetail, getAlerts, getRank, getDuty, loadField
} from '@/api/screen/station'

const REALTIME_MS = 30000
/** 大屏不给区间选择：固定今日口径（原来切 7/30 天只换缓存 key，数值口径仍是当日） */
const RANGE_TODAY = 'today'
const RANK_TABS = ['收入', '电量', '利用率']
const RANK_PARAM = { 收入: 'income', 电量: 'energy', 利用率: 'utilization' }

const EMPTY_DETAIL = { id: '', name: '', code: '', piles: 0, guns: [], summary: { power: 0, orders: 0, income: 0 }}

export default {
  name: 'ScreenStation',
  components: {
    ScreenShell, ScreenPanel, KpiTile, ScreenMap, AlertStream, RankList, DonutChart
  },
  mixins: [screenStream],
  data() {
    return {
      rankTabs: RANK_TABS,
      rankTab: '收入',
      kpi: [],
      stations: [],
      mapStats: [],
      selectedId: '',
      detail: EMPTY_DETAIL,
      detailOpen: false,
      detailLoading: false,
      trendActive: -1,
      alerts: [],
      alertTotal: 0,
      rank: { tabs: RANK_TABS, rows: [] },
      duty: null,
      timer: null,
      alertsTimer: null,
      alertsPaused: false,
      destroyed: false,
      detailSeq: 0
    }
  },
  computed: {
    dataDate() {
      const sub = (this.kpi[0] && this.kpi[0].sub) || ''
      const matched = sub.match(/\d{1,2}-\d{1,2}/)
      if (matched) return matched[0]
      const asOf = this.duty && this.duty.asOf
      return asOf ? String(asOf).slice(5, 10) : '—'
    },
    guns() {
      return (this.detail && this.detail.guns) || []
    },
    /** 枪状态时长饼图：只给 label + pct，别在面板里堆文字 */
    dutyDonut() {
      // 空闲用可见的灰蓝：深色背景上 #2b3540 的 100% 饼图几乎看不见
      const colors = { accent: '#2FCB77', danger: '#FF5C3D', warn: '#FFC24B' }
      const idleColor = '#58697A'
      return ((this.duty && this.duty.segments) || []).map(seg => ({
        label: seg.label,
        value: '',
        pct: seg.pct,
        color: seg.color === '#2b3540' ? idleColor : (colors[seg.color] || seg.color || idleColor)
      }))
    },
    dutyZeroTotal() {
      if (this.duty && typeof this.duty.zeroTotal === 'number') return this.duty.zeroTotal
      return ((this.duty && this.duty.zero) || []).length
    },
    /** 饼图中心的总枪数取地图统计里的「枪数」，拿不到再退回当前站点枪数 */
    gunTotal() {
      const hit = (this.mapStats || []).find(stat => stat.label === '枪数')
      return hit ? String(hit.value) : String(this.guns.length || '—')
    },
    detailGroups() {
      return (this.detail && this.detail.groups) || []
    },
    trendDays() {
      return (this.detail && this.detail.trend7d && this.detail.trend7d.days) || []
    },
    /** 枪位明细按「设备 + 充电类型」合并：同一台桩的快充/超充枪分开成行，归属一眼可见 */
    deviceRows() {
      const rows = new Map()
      this.detailGroups.forEach(group => {
        (group.devices || []).forEach(dev => {
          const key = `${dev.code}|${dev.typeLabel}`
          if (!rows.has(key)) {
            rows.set(key, {
              code: dev.code,
              typeLabel: dev.typeLabel,
              powerKw: dev.powerKw,
              guns: []
            })
          }
          rows.get(key).guns.push(...(dev.guns || []))
        })
      })
      if (!rows.size && this.guns.length) {
        // 后端旧版/局部降级时没有 groups：退回 flat guns，别显示「24 GUNS + 暂无枪位数据」
        return [{ code: '枪位', typeLabel: '', powerKw: '--', guns: this.guns }]
      }
      return Array.from(rows.values())
    },
    /** 近 7 日双折线：电量 + 金额共用一个 Y 轴（对不上单位时看趋势，不求精确比例） */
    trendChart() {
      const W = 884
      const H = 172
      const PL = 46
      const PR = 12
      const PT = 12
      const PB = 30
      const IW = W - PL - PR
      const IH = H - PT - PB
      const trend = (this.detail && this.detail.trend7d) || {}
      const days = trend.days || []
      const kwh = (trend.kwh || []).map(Number)
      const money = (trend.money || []).map(Number)
      const max = Math.max(0, ...kwh, ...money)
      const hasData = max > 0
      // 刻度步长取「1/2/5 × 10^n」，5 等分；避免 118/235/353 这种怪刻度和 0/3/5/8/10 的不均匀
      const niceStep = raw => {
        if (raw <= 0) return 1
        const exp = Math.pow(10, Math.floor(Math.log10(raw)))
        const n = raw / exp
        const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10
        return step * exp
      }
      const tickStep = niceStep((max * 1.15) / 5)
      const axisMax = tickStep * 5
      const xOf = index => PL + (kwh.length <= 1 ? IW / 2 : (index / (kwh.length - 1)) * IW)
      // 点击命中带：每个数据点占一格，首尾按图表区裁剪
      const spacing = kwh.length > 1 ? IW / (kwh.length - 1) : IW
      const bands = kwh.map((value, index) => ({
        x: Math.max(PL, xOf(index) - spacing / 2),
        w: Math.max(1, Math.min(PL + IW, xOf(index) + spacing / 2) - Math.max(PL, xOf(index) - spacing / 2))
      }))
      const yOf = value => PT + IH - (Number(value) / axisMax) * IH
      const pathOf = series => series
        .map((value, index) => `${index ? 'L' : 'M'}${xOf(index).toFixed(1)} ${yOf(value).toFixed(1)}`)
        .join(' ')
      const ticks = [0, 1, 2, 3, 4, 5].map(i => ({
        v: tickStep * i,
        y: PT + IH - (i / 5) * IH
      }))
      return {
        W,
        H,
        PL,
        PT,
        IW,
        IH,
        hasData,
        kwh,
        money,
        bands,
        ticks,
        kwhPath: hasData ? pathOf(kwh) : '',
        moneyPath: hasData ? pathOf(money) : '',
        kwhPoints: kwh.map((value, index) => ({ x: xOf(index), y: yOf(value) })),
        moneyPoints: money.map((value, index) => ({ x: xOf(index), y: yOf(value) })),
        xLabels: kwh.map((value, index) => ({ x: xOf(index), text: days[index] || '' }))
      }
    },
    /** 点击某天的提示框：日期 + 电量 + 金额，位置贴着数据点并夹在图表内 */
    trendTip() {
      const chart = this.trendChart
      const index = this.trendActive
      if (index < 0 || !chart.hasData || !chart.kwhPoints[index]) return null
      const width = 158
      const height = 62
      const point = chart.kwhPoints[index]
      // 右侧放不下就翻到点左侧，避免提示框盖住高亮点/竖线
      const rightX = point.x + 12
      const x = rightX + width <= chart.W - 4
        ? rightX
        : Math.max(chart.PL, point.x - width - 12)
      return {
        x,
        y: Math.max(6, Math.min(chart.H - height - 6, point.y - 56)),
        width,
        height,
        xPoint: point.x,
        moneyY: chart.moneyPoints[index] ? chart.moneyPoints[index].y : point.y,
        day: this.trendDays[index] || '',
        kwh: Number(chart.kwh[index] || 0),
        money: Number(chart.money[index] || 0)
      }
    },

    summary() {
      return (this.detail && this.detail.summary) || { power: 0, orders: 0, income: 0 }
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
    this.startAlertsScroll()
    document.addEventListener('visibilitychange', this.onVisibility)
    document.addEventListener('keydown', this.onKeydown)
  },
  beforeDestroy() {
    this.destroyed = true
    this.clearTimer()
    this.clearAlertsScroll()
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
      const [kpi, map, alerts, rank, duty] = await Promise.all([
        loadField(() => getKpi(p)),
        loadField(() => getStationMap(p)),
        loadField(() => getAlerts(p)),
        loadField(() => getRank(this.params({ type: RANK_PARAM[this.rankTab] }))),
        loadField(() => getDuty(p))
      ])
      if (this.destroyed) return
      this.kpi = kpi || []
      this.stations = (map && map.points) || []
      this.mapStats = (map && map.stats) || []
      this.alerts = (alerts && alerts.items) || []
      this.alertTotal = this.resolveTotal(alerts, this.alerts.length)
      this.rank = rank || { tabs: RANK_TABS, rows: [] }
      this.duty = duty || null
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
      const res = await loadField(() => getStationDetail(stationId))
      // 快速连点站点时，只认最后一次请求
      if (this.destroyed || seq !== this.detailSeq) return
      this.detailLoading = false
      this.detail = res || EMPTY_DETAIL
    },
    onSelectStation(id) {
      this.trendActive = -1
      const hit = this.stations.find(s => String(s.id) === String(id))
      this.selectedId = id
      // 弹窗先占位站点名，枪位等真实详情返回
      this.detail = { ...EMPTY_DETAIL, id, name: hit ? hit.name : '' }
      this.detailOpen = true
      this.loadDetail(id)
    },
    closeDetail() {
      this.detailOpen = false
      this.trendActive = -1
    },
    /** 点击日期切换选中（再点一次取消） */
    selectTrendDay(index) {
      this.trendActive = this.trendActive === index ? -1 : index
    },
    onRankTab(tab) {
      if (tab === this.rankTab) return
      this.rankTab = tab
      this.loadRank()
    },
    async loadRank() {
      const res = await loadField(
        () => getRank(this.params({ type: RANK_PARAM[this.rankTab] }))
      )
      if (this.destroyed) return
      this.rank = res || { tabs: RANK_TABS, rows: [] }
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
    startTimer() {
      // 截图/自动化环境用 ?refresh=0 关掉轮询，避免定时器把页面一直挂住
      if (window.location && /(?:\?|&)refresh=0(?:&|$)/.test(window.location.search || '')) {
        return
      }
      this.clearTimer()
      this.timer = setInterval(() => {
        if (document.hidden) return
        this.loadAll()
      }, REALTIME_MS)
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
  background: var(--sc-map-bg);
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
    flex: 0 0 306px;
  }

  .duty-empty {
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    color: var(--sc-text-mute);
  }
}

/* 玻璃面板：左右两侧半透明，中间完整露出地图 */
.stage ::v-deep .panel {
  background: var(--sc-glass);
  backdrop-filter: blur(7px);
  -webkit-backdrop-filter: blur(7px);
  border-color: var(--sc-glass-border);
  box-shadow: 0 12px 32px var(--sc-shadow);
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
  background: var(--sc-map-overlay);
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
      /* 与 ScreenMap 的预警点同色（高饱和橙，深色地图上更清楚） */
      background: var(--sc-warn-map);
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
    color: var(--sc-text);
  }

  span {
    font-size: 10px;
    color: var(--sc-text-mute);
  }
}

/* ---- 站点详情弹窗（实底，不做毛玻璃） ---- */
.station-modal {
  position: absolute;
  inset: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(4, 6, 8, 0.6);
}

.station-dialog {
  width: 920px;
  max-height: 84%;
  display: flex;
  flex-direction: column;
  background: var(--sc-panel);
  border: 1px solid rgba(47, 203, 119, 0.3);
  border-radius: 4px;
  box-shadow: 0 24px 64px var(--sc-shadow-lg);
  overflow: hidden;
}

.sd-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  border-bottom: 1px solid var(--sc-hair-soft);

  .st {
    display: flex;
    align-items: baseline;
    gap: 10px;
    min-width: 0;

    b {
      font-size: 16px;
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

.sd-close {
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

.sd-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 18px 18px;

  &::-webkit-scrollbar {
    width: 0;
  }
}

.sd-sum {
  display: flex;
  align-items: center;
  gap: 22px;
  font-family: var(--sc-mono);
  font-size: 11px;
  color: var(--sc-text-dim);

  b {
    color: var(--sc-text);
    font-weight: 500;
  }
}

.sd-groups {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-top: 12px;
}

.sd-group {
  border: 1px solid var(--sc-hair-soft);
  background: var(--sc-fill-softer);
  border-radius: 3px;
  padding: 10px 12px;
}

.sd-group-name {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 12px;
  color: var(--sc-text);

  b {
    font-family: var(--sc-mono);
    font-size: 16px;
    color: var(--sc-text);
  }
}

.sd-states {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;

  .st {
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding: 6px 8px;
    border: 1px solid var(--sc-hair-soft);
    border-radius: 2px;
    background: var(--sc-fill-soft);

    span {
      font-size: 10px;
      color: var(--sc-text-mute);
    }
    b {
      font-family: var(--sc-mono);
      font-size: 15px;
      color: var(--sc-text);
    }
    &.charging b {
      color: var(--sc-accent);
    }
    &.fault b {
      color: var(--sc-danger);
    }
    &.idle b {
      color: var(--sc-info);
    }
    &.off b {
      color: var(--sc-text-mute);
    }
  }
}

.sd-trend {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed var(--sc-hair-soft);
}

.sd-t {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 6px;
  font-size: 12px;
  color: var(--sc-text);

  em {
    font-style: normal;
    font-size: 10px;
    font-family: var(--sc-mono);
    color: var(--sc-text-mute);
  }
}

.sd-trend-svg {
  display: block;
  width: 100%;
  height: 172px;
}

.tick {
  font-size: 9px;
  fill: var(--sc-text-mute);
  font-family: var(--sc-mono);
}

.sd-hit rect {
  cursor: pointer;
}

.sd-tip-box {
  fill: var(--sc-sunken);
  stroke: var(--sc-hair);
}

.sd-tip-day {
  fill: var(--sc-text-dim);
  font-size: 10px;
  font-family: var(--sc-mono);
}

.sd-tip-kwh {
  fill: var(--sc-chart-kwh);
  font-size: 11px;
  font-family: var(--sc-mono);
}

.sd-tip-money {
  fill: var(--sc-chart-money);
  font-size: 11px;
  font-family: var(--sc-mono);
}

.sd-legend {
  display: flex;
  justify-content: center;
  gap: 18px;
  margin-top: 6px;
  font-size: 10px;
  color: var(--sc-text-dim);

  i {
    display: inline-block;
    width: 12px;
    height: 2px;
    margin-right: 5px;
    vertical-align: 3px;

    &.kwh {
      background: var(--sc-chart-kwh);
    }
    &.money {
      background: var(--sc-chart-money);
    }
  }
}

.sd-guns {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed var(--sc-hair-soft);
}

.sd-device {
  margin-bottom: 8px;
  border: 1px solid var(--sc-hair-soft);
  border-radius: 3px;
  overflow: hidden;
}

.sd-device-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 12px;
  background: var(--sc-fill-soft);
  border-bottom: 1px solid var(--sc-hair-soft);

  b {
    font-family: var(--sc-mono);
    font-size: 12px;
  }

  em {
    margin-left: auto;
    font-style: normal;
    font-family: var(--sc-mono);
    font-size: 10px;
    color: var(--sc-text-mute);
  }
}

.sd-device-guns {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 9px 12px;
}

.sd-gun {
  display: flex;
  align-items: baseline;
  gap: 6px;
  padding: 4px 8px;
  border: 1px solid var(--sc-hair-soft);
  border-radius: 2px;
  background: var(--sc-sunken);

  b {
    font-family: var(--sc-mono);
    font-size: 10px;
  }
  span {
    font-size: 10px;
  }
  em {
    font-style: normal;
    font-family: var(--sc-mono);
    font-size: 9px;
    color: var(--sc-text-mute);
  }

  &.busy {
    border-color: var(--sc-accent-line);
    background: var(--sc-accent-soft);

    b,
    span {
      color: var(--sc-accent);
    }
  }
  &.fault {
    border-color: var(--sc-danger-line);
    background: var(--sc-danger-soft);

    span {
      color: var(--sc-danger);
    }
  }
  &.off {
    border-style: dashed;
    border-color: var(--sc-hair);

    span {
      color: var(--sc-text-mute);
    }
  }
  &.idle span {
    color: var(--sc-text-dim);
  }
}

.sd-empty {
  padding: 24px 0;
  text-align: center;
  font-size: 12px;
  color: var(--sc-text-mute);
}

.sd-loading {
  padding: 18px 0;
  text-align: center;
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

/* ---- 枪状态时长（饼图） ---- */
.duty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 6px 12px 10px;
}

.duty-chips {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 6px;
}
</style>
