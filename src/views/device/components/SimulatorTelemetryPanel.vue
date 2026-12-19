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
        <el-progress :percentage="Math.min(100, item.soc || 0)" :stroke-width="10" />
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
        <span>遥测趋势</span>
        <el-select v-model="metric" size="mini" style="width: 140px" @change="renderChart">
          <el-option v-for="opt in metricOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
        </el-select>
      </div>
      <div ref="chart" class="telemetry-chart__canvas" />
    </div>
  </div>
</template>

<script>
export default {
  name: 'SimulatorTelemetryPanel',
  props: {
    chargingStates: {
      type: Array,
      default: () => []
    }
  },
  data() {
    return {
      metric: 'soc',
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
  watch: {
    chargingStates: {
      immediate: true,
      handler(list) {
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
    formatNumber(value, digits) {
      const num = Number(value || 0)
      return isNaN(num) ? '0' : num.toFixed(digits)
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
      const series = Object.keys(this.history).sort().map(key => {
        const points = this.history[key] || []
        const port = points.length && points[0].port !== undefined ? points[0].port : key.split(':')[0]
        return {
          name: '枪' + port,
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: points.map(point => [
            point.elapsedSeconds,
            Number(point[this.metric] || 0)
          ])
        }
      }).filter(item => item.data.length > 0)
      this._chart.setOption({
        tooltip: {
          trigger: 'axis',
          formatter: params => {
            if (!params || !params.length) {
              return ''
            }
            const header = params[0].value[0] + 's'
            const lines = params.map(item =>
              item.marker + item.seriesName + ' ' + optionDef.label + ': ' + Number(item.value[1]).toFixed(4))
            return [header].concat(lines).join('<br/>')
          }
        },
        legend: { show: series.length > 1, top: 0 },
        grid: { left: 50, right: 15, top: 30, bottom: 25 },
        xAxis: { type: 'value', name: '秒', min: 0 },
        yAxis: { type: 'value', name: optionDef.label },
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
}
.telemetry-card {
  margin-bottom: 10px;
  border-color: #e4e7ed;
  ::v-deep .el-card__body {
    padding: 12px;
  }
  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
    font-size: 13px;
    color: #303133;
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
  padding: 10px;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  &__toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 6px;
    font-size: 13px;
    color: #606266;
  }
  &__canvas {
    width: 100%;
    height: 240px;
  }
}
</style>
