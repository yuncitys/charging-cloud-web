<template>
  <div v-if="chargingStates.length" class="telemetry-panel">
    <div class="telemetry-list">
      <el-card v-for="item in chargingStates" :key="item.port" shadow="never" class="telemetry-card">
        <div class="telemetry-card__header">
          <span>枪{{ item.port }} · 订单 {{ item.orderCode }}</span>
          <div>
            <el-tag v-if="item.paused" type="warning" size="mini">已暂停</el-tag>
            <el-tag v-else type="success" size="mini">充电中</el-tag>
            <el-tag type="info" size="mini" style="margin-left: 4px;">目标 {{ item.targetSoc || 100 }}%</el-tag>
            <el-tag v-if="item.faultHex && item.faultHex !== '0000'" type="danger" size="mini" style="margin-left: 4px;">
              故障 {{ item.faultHex }}
            </el-tag>
          </div>
        </div>
        <el-progress
          :percentage="Math.min(100, item.soc || 0)"
          :stroke-width="10"
          :color="socProgressColor(item.soc)"
        />
        <div class="telemetry-grid">
          <div><span>功率</span><b>{{ formatNumber((item.powerWatts || 0) / 1000, 2) }} kW</b></div>
          <div><span>SOC</span><b>{{ item.soc || 0 }}%</b></div>
          <div><span>电压</span><b>{{ formatNumber(item.outVoltage, 1) }} V</b></div>
          <div><span>电流</span><b>{{ formatNumber(item.outCurrent, 1) }} A</b></div>
          <div><span>电量</span><b>{{ formatNumber(item.chargingEle, 4) }} kWh</b></div>
          <div><span>金额</span><b>{{ formatNumber(item.money, 2) }} 元</b></div>
          <div><span>已充时长</span><b>{{ item.chargingDuration || 0 }} 分钟</b></div>
          <div><span>剩余时间</span><b>{{ item.remainDuration || 0 }} 分钟</b></div>
          <div><span>当前单价</span><b>{{ formatNumber(item.unitPrice, 4) }} 元/kWh</b></div>
        </div>
      </el-card>
    </div>
    <div class="telemetry-chart">
      <div class="telemetry-chart__toolbar">
        <div class="telemetry-chart__title">
          遥测趋势
          <el-tag v-if="paused" type="warning" size="mini" style="margin-left: 6px;">已暂停刷新</el-tag>
        </div>
        <div class="telemetry-chart__controls">
          <el-select v-model="metric" size="mini" style="width: 140px" @change="renderChart">
            <el-option v-for="opt in metricOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
          </el-select>
          <el-select v-model="timeWindow" size="mini" style="width: 116px" @change="onTimeWindowChange">
            <el-option label="全部时间" value="all" />
            <el-option label="近1分钟" value="60" />
            <el-option label="近5分钟" value="300" />
          </el-select>
          <el-button size="mini" :type="paused ? 'success' : 'default'" @click="togglePause">
            {{ paused ? '继续刷新' : '暂停刷新' }}
          </el-button>
          <el-button size="mini" :disabled="!hasHistory" @click="exportCsv">导出CSV</el-button>
        </div>
      </div>
      <div ref="chart" class="telemetry-chart__canvas" />
    </div>
  </div>
</template>

<script>
import {
  filterTelemetryHistory,
  formatTelemetryCsv,
  getTelemetryMaxElapsed
} from '../chargingPileSimulatorHelpers'

export default {
  name: 'SimulatorTelemetryPanel',
  props: {
    chargingStates: {
      type: Array,
      default: () => []
    },
    deviceCode: {
      type: String,
      default: ''
    }
  },
  data() {
    return {
      metric: 'soc',
      paused: false,
      timeWindow: 'all',
      metricOptions: [
        { label: 'SOC (%)', value: 'soc' },
        { label: '电量 (kWh)', value: 'chargingEle' },
        { label: '金额 (元)', value: 'money' },
        { label: '功率 (kW)', value: 'powerKw' },
        { label: '电压 (V)', value: 'outVoltage' },
        { label: '电流 (A)', value: 'outCurrent' }
      ],
      history: {}
    }
  },
  computed: {
    hasHistory() {
      return Object.keys(this.history || {}).some(key => (this.history[key] || []).length > 0)
    }
  },
  watch: {
    chargingStates: {
      immediate: true,
      handler(list) {
        if (this.paused) {
          return
        }
        this.recordHistory(list)
        this.$nextTick(() => this.renderChart())
      }
    }
  },
  created() {
    this._chart = null
    this._resizeHandler = () => {
      if (this._chart) {
        this._chart.resize()
      }
    }
    window.addEventListener('resize', this._resizeHandler)
  },
  mounted() {
    this.$nextTick(() => this.renderChart())
    if (typeof ResizeObserver !== 'undefined' && this.$refs.chart) {
      this._resizeObserver = new ResizeObserver(() => {
        if (this._chart) {
          this._chart.resize()
        }
      })
      this._resizeObserver.observe(this.$refs.chart)
    }
  },
  beforeDestroy() {
    window.removeEventListener('resize', this._resizeHandler)
    if (this._resizeObserver) {
      this._resizeObserver.disconnect()
      this._resizeObserver = null
    }
    if (this._chart) {
      this._chart.dispose()
      this._chart = null
    }
  },
  methods: {
    resizeChart() {
      this.renderChart()
      if (this._chart) {
        this._chart.resize()
      }
    },
    onTimeWindowChange() {
      this.$nextTick(() => this.renderChart())
    },
    togglePause() {
      this.paused = !this.paused
      if (!this.paused) {
        this.recordHistory(this.chargingStates)
        this.$nextTick(() => {
          this.renderChart()
          if (this._chart) {
            this._chart.resize()
          }
        })
      } else if (this._chart) {
        this._chart.resize()
      }
    },
    exportCsv() {
      if (!this.hasHistory) {
        return
      }
      const content = formatTelemetryCsv(this.history, this.timeWindow)
      const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `simulator-telemetry-${this.deviceCode || 'device'}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    },
    formatNumber(value, digits) {
      const num = Number(value || 0)
      return isNaN(num) ? '0' : num.toFixed(digits)
    },
    socProgressColor(soc) {
      const value = Number(soc || 0)
      if (value >= 80) {
        return '#67c23a'
      }
      if (value >= 40) {
        return '#409eff'
      }
      return '#e6a23c'
    },
    formatElapsed(seconds) {
      const total = Math.max(0, Math.round(Number(seconds || 0)))
      const min = Math.floor(total / 60)
      const sec = total % 60
      return String(min).padStart(2, '0') + ':' + String(sec).padStart(2, '0')
    },
    recordHistory(list) {
      const states = Array.isArray(list) ? list : []
      const nextHistory = {}
      states.forEach(item => {
        if (!item || item.port === undefined || item.port === null) {
          return
        }
        // 按 枪号+订单号 缓存，避免同一枪新订单从 0 秒重新计时后与旧订单曲线穿插
        const key = String(item.port) + ':' + String(item.orderCode || '')
        const history = (this.history[key] || []).slice()
        const point = {
          port: Number(item.port),
          orderCode: String(item.orderCode || ''),
          elapsedSeconds: Number(item.elapsedSeconds || 0),
          soc: Number(item.soc || 0),
          chargingEle: Number(item.chargingEle || 0),
          money: Number(item.money || 0),
          powerKw: Number(item.powerWatts || 0) / 1000,
          outVoltage: Number(item.outVoltage || 0),
          outCurrent: Number(item.outCurrent || 0),
          paused: !!item.paused
        }
        const last = history[history.length - 1]
        if (!last || last.elapsedSeconds !== point.elapsedSeconds || last.paused !== point.paused) {
          history.push(point)
        } else {
          history[history.length - 1] = point
        }
        nextHistory[key] = history.length > 120 ? history.slice(history.length - 120) : history
      })
      this.history = nextHistory
    },
    renderChart() {
      if (!this.chargingStates.length || !this.$refs.chart) {
        if (this._chart) {
          this._chart.dispose()
          this._chart = null
        }
        return
      }
      const optionDef = this.metricOptions.find(opt => opt.value === this.metric) || this.metricOptions[0]
      if (this._chart && this._chart.getDom() !== this.$refs.chart) {
        this._chart.dispose()
        this._chart = null
      }
      if (!this._chart) {
        this._chart = this.$echarts.init(this.$refs.chart)
      }
      const windowedHistory = filterTelemetryHistory(this.history, this.timeWindow)
      const maxElapsed = getTelemetryMaxElapsed(windowedHistory)
      const series = Object.keys(windowedHistory).sort().map(key => {
        const points = windowedHistory[key] || []
        const port = points.length && points[0].port !== undefined ? points[0].port : key.split(':')[0]
        return {
          name: '枪' + port,
          type: 'line',
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 2 },
          data: points.map(point => [
            point.elapsedSeconds,
            Number(point[this.metric] || 0)
          ])
        }
      }).filter(item => item.data.length > 0)
      if (!series.length) {
        this._chart.clear()
        return
      }
      const xMin = this.timeWindow !== 'all' ? Math.max(0, maxElapsed - Number(this.timeWindow)) : 0
      this._chart.setOption({
        color: ['#409eff', '#67c23a', '#e6a23c', '#f56c6c'],
        animationDuration: 300,
        tooltip: {
          trigger: 'axis',
          confine: true,
          backgroundColor: 'rgba(48, 49, 51, 0.92)',
          borderWidth: 0,
          textStyle: { color: '#fff', fontSize: 12 },
          formatter: params => {
            if (!params || !params.length) {
              return ''
            }
            const header = '已充时长 ' + this.formatElapsed(params[0].value[0])
            const lines = params.map(item =>
              item.marker + item.seriesName + ' ' + optionDef.label + ': ' + Number(item.value[1]).toFixed(4))
            return [header].concat(lines).join('<br/>')
          }
        },
        legend: {
          show: series.length > 1,
          top: 0,
          icon: 'roundRect',
          itemWidth: 12,
          itemHeight: 8,
          textStyle: { color: '#606266', fontSize: 12 }
        },
        grid: { left: 55, right: 18, top: 34, bottom: 30 },
        xAxis: {
          type: 'value',
          name: '时间',
          min: xMin,
          axisLabel: { formatter: value => this.formatElapsed(value) },
          axisLine: { lineStyle: { color: '#dcdfe6' }},
          splitLine: { show: false }
        },
        yAxis: {
          type: 'value',
          name: optionDef.label,
          nameTextStyle: { color: '#909399', fontSize: 11 },
          axisLabel: { color: '#909399' },
          axisLine: { show: false },
          splitLine: { lineStyle: { color: '#ebeef5', type: 'dashed' }}
        },
        series
      }, true)
      this._chart.resize()
    }
  }
}
</script>

<style lang="scss" scoped>
.telemetry-panel {
  width: 100%;
}
.telemetry-list {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 10px;
}
.telemetry-card {
  margin-bottom: 0;
  border-color: #e4e7ed;
  border-radius: 8px;
  transition: box-shadow 0.15s;
  &:hover {
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  }
  ::v-deep .el-card__body {
    padding: 12px 14px;
  }
  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    flex-wrap: wrap;
    margin-bottom: 10px;
    font-size: 13px;
    font-weight: 500;
    color: #303133;
  }
  ::v-deep .el-progress-bar__outer {
    background-color: #f0f2f5;
  }
}
.telemetry-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px 12px;
  margin-top: 10px;
  font-size: 12px;
  div {
    display: flex;
    justify-content: space-between;
    gap: 6px;
    padding: 4px 6px;
    background: #f7f8fa;
    border-radius: 3px;
  }
  span {
    color: #909399;
  }
  b {
    color: #303133;
    font-weight: 500;
  }
}
.telemetry-chart {
  margin-top: 12px;
  padding: 12px;
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  &__toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 6px;
    font-size: 13px;
    color: #606266;
  }
  &__title {
    display: flex;
    align-items: center;
    font-weight: 600;
    color: #303133;
  }
  &__controls {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
  }
  &__canvas {
    width: 100%;
    height: 260px;
  }
}
@media (max-width: 768px) {
  .telemetry-list {
    grid-template-columns: 1fr;
  }
  .telemetry-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .telemetry-chart {
    &__controls {
      width: 100%;
    }
    &__canvas {
      height: 210px;
    }
  }
}
</style>
