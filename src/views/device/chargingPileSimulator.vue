<template>
  <div class="app-container simulator-page">
    <el-alert
      class="simulator-page__tip"
      type="info"
      :closable="false"
      show-icon
      title="虚拟桩模拟器基于云快充（YKC）汽车桩 TCP 协议；离开页面不会断开模拟设备连接，可在「虚拟设备」列表中手动断开。"
    />
    <el-row :gutter="20">
      <el-col :xs="24" :lg="14">
        <el-tabs v-model="activeTab" type="card">
          <!-- 连接设置 -->
          <el-tab-pane label="连接设置" name="connection">
            <el-card shadow="never">
              <el-form ref="form" :model="form" label-width="110px" size="medium">
                <el-form-item label="连接地址">
                  <el-input
                    v-model="form.chargePointServer"
                    placeholder="例如 127.0.0.1:5003"
                    :disabled="connected || connecting"
                    @input="deviceDirty = true"
                  >
                    <template slot="prepend">tcp://</template>
                  </el-input>
                  <div class="simulator-page__hint">仅允许后端 transport.simulator.allowed-endpoints 白名单内的地址</div>
                </el-form-item>
                <el-form-item label="设备编号">
                  <el-input
                    v-model="form.chargePointId"
                    placeholder="请输入 14 位数字设备号"
                    maxlength="14"
                    :disabled="connected || connecting"
                    @input="deviceDirty = true"
                  />
                </el-form-item>
                <el-form-item label="设备型号">
                  <el-select
                    v-model="form.chargePointModel"
                    placeholder="请选择型号"
                    style="width: 100%"
                    :disabled="connected || connecting"
                    @change="changeType"
                  >
                    <el-option
                      v-for="item in chargePointModelOptions"
                      :key="item.value"
                      :label="item.label"
                      :value="item.value"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item label="设备类型">
                  <el-select
                    v-model="form.chargingPointTypeId"
                    placeholder="请选择类型"
                    style="width: 100%"
                    :disabled="connected || connecting"
                    @change="onDeviceTypeChange"
                  >
                    <el-option
                      v-for="item in chargingPointModels"
                      :key="item.deviceTypeId"
                      :label="item.deviceTypeName"
                      :value="item.deviceTypeId + ''"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item label="通信协议版本">
                  <el-input v-model.number="form.chargePointVersion" disabled>
                    <template slot="prepend">YKC V</template>
                  </el-input>
                </el-form-item>
                <el-form-item label="固件版本">
                  <el-input
                    v-model="form.firmwareVersion"
                    placeholder="最多 8 个 ASCII 字符"
                    maxlength="8"
                    :disabled="connected || connecting"
                    @input="deviceDirty = true"
                  />
                </el-form-item>
                <el-form-item label="模拟参数">
                  <el-row :gutter="10">
                    <el-col :span="12">
                      <el-input v-model.number="simParams.simulatedPowerKw" :disabled="connected || connecting" @input="simParamsDirty = true">
                        <template slot="prepend">功率</template>
                        <template slot="append">kW</template>
                      </el-input>
                    </el-col>
                    <el-col :span="12">
                      <el-input v-model.number="simParams.batteryCapacityKwh" :disabled="connected || connecting" @input="simParamsDirty = true">
                        <template slot="prepend">电池</template>
                        <template slot="append">kWh</template>
                      </el-input>
                    </el-col>
                    <el-col :span="12" style="margin-top: 8px;">
                      <el-input v-model.number="simParams.initialSoc" :disabled="connected || connecting" @input="simParamsDirty = true">
                        <template slot="prepend">初始SOC</template>
                        <template slot="append">%</template>
                      </el-input>
                    </el-col>
                    <el-col :span="12" style="margin-top: 8px;">
                      <el-input v-model.number="simParams.targetSoc" :disabled="connected || connecting" @input="simParamsDirty = true">
                        <template slot="prepend">目标SOC</template>
                        <template slot="append">%</template>
                      </el-input>
                    </el-col>
                    <el-col :span="12" style="margin-top: 8px;">
                      <el-input v-model.number="simParams.unitPrice" :disabled="connected || connecting" @input="simParamsDirty = true">
                        <template slot="prepend">单价</template>
                        <template slot="append">元/kWh</template>
                      </el-input>
                    </el-col>
                  </el-row>
                  <div class="simulator-page__hint">按设备持久化为默认模拟配置（连接成功自动保存）；获取到计费模型 0x0A 后优先按当前时段真实费率计费</div>
                  <div class="simulator-page__sim-actions">
                    <el-button size="mini" type="primary" plain :loading="savingConfig" :disabled="connected || connecting || reconnecting" @click="onSaveDefaultConfig">保存为默认配置</el-button>
                    <el-button size="mini" :loading="resettingConfig" :disabled="connected || connecting || reconnecting" @click="onResetDefaultConfig">恢复默认配置</el-button>
                  </div>
                </el-form-item>
                <el-form-item>
                  <el-button
                    type="primary"
                    :loading="savingDevice"
                    :disabled="connected || connecting"
                    @click="onSaveDevice"
                  >
                    保存设备信息
                  </el-button>
                </el-form-item>
              </el-form>
            </el-card>
          </el-tab-pane>

          <!-- 充电桩 -->
          <el-tab-pane label="充电桩" name="chargingPile">
            <el-card shadow="never">
              <el-form label-width="110px" size="medium">
                <el-form-item label="连接状态">
                  <el-tag :type="connected ? 'success' : (reconnecting ? 'warning' : 'info')" size="small">
                    {{ connected ? '已连接' : (reconnecting ? '自动重连中' : '未连接') }}
                  </el-tag>
                  <el-tag v-if="connected" type="success" size="small" style="margin-left: 8px;">登录认证成功</el-tag>
                  <el-tag v-if="reconnecting" type="warning" size="small" style="margin-left: 8px;">
                    第 {{ reconnectAttempt }}/{{ reconnectMaxAttempts }} 次
                  </el-tag>
                </el-form-item>
                <el-form-item v-if="reconnecting" label="自动重连">
                  <el-alert type="warning" :closable="false" show-icon :title="reconnectMessage" />
                </el-form-item>
                <el-form-item v-if="statusError" label="最近错误">
                  <el-alert type="error" :closable="false" :title="statusError" show-icon />
                </el-form-item>
                <el-form-item label="设备状态">
                  <el-select
                    v-model="chargePointStatus"
                    placeholder="请选择设备状态"
                    style="width: 100%"
                    :disabled="connected || connecting"
                    @change="onChargePointStatusChange"
                  >
                    <el-option
                      v-for="item in chargePointStatusOptions"
                      :key="item.value"
                      :label="item.label"
                      :value="item.value"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item v-if="chargingStates.length" label="模拟充电">
                  <div class="telemetry-list">
                    <el-card v-for="item in chargingStates" :key="item.port" shadow="never" class="telemetry-card">
                      <div class="telemetry-card__header">
                        <span>枪{{ item.port }} · 订单 {{ item.orderCode }}</span>
                        <div>
                          <el-tag v-if="item.paused" type="warning" size="mini">已暂停</el-tag>
                          <el-tag v-else type="success" size="mini">充电中</el-tag>
                          <el-tag type="info" size="mini" style="margin-left: 4px;">目标 {{ item.targetSoc || 100 }}%</el-tag>
                        </div>
                      </div>
                      <el-progress :percentage="Math.min(100, item.soc || 0)" :stroke-width="10" />
                      <div class="telemetry-grid">
                        <div><span>功率</span><b>{{ formatPowerKw(item.powerWatts) }} kW</b></div>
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
                      <el-select v-model="telemetryMetric" size="mini" style="width: 140px" @change="renderTelemetryChart">
                        <el-option v-for="opt in telemetryMetricOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
                      </el-select>
                    </div>
                    <div ref="telemetryChart" class="telemetry-chart__canvas" />
                  </div>
                </el-form-item>
                <el-form-item>
                  <el-button
                    :type="connected ? 'danger' : 'primary'"
                    :loading="connecting"
                    @click="toggleConnection"
                  >
                    {{ connected ? '断开' : '连接' }}
                  </el-button>
                </el-form-item>
              </el-form>
            </el-card>
          </el-tab-pane>

          <!-- 动态充电枪 -->
          <el-tab-pane
            v-for="gun in guns"
            :key="'gun-' + gun.gunNumber"
            :label="gunLabel(gun)"
            :name="'gun-' + gun.gunNumber"
          >
            <el-card shadow="never">
              <el-form label-width="110px" size="medium">
                <el-form-item label="枪号">
                  <span>{{ gun.gunNumber }}{{ gun.gunName ? '（' + gun.gunName + '）' : '' }}</span>
                </el-form-item>
                <el-form-item label="枪状态">
                  <el-select
                    v-model="gun.status"
                    placeholder="请选择枪状态"
                    style="width: 100%"
                    @change="onGunStatusChange(gun)"
                  >
                    <el-option
                      v-for="item in gunStatusOptions"
                      :key="item.value"
                      :label="item.label"
                      :value="item.value"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item v-if="chargingForPort(gun.gunNumber)" label="充电遥测">
                  <div class="telemetry-grid telemetry-grid--compact">
                    <div><span>SOC</span><b>{{ chargingForPort(gun.gunNumber).soc || 0 }}%</b></div>
                    <div><span>电量</span><b>{{ formatNumber(chargingForPort(gun.gunNumber).chargingEle, 4) }} kWh</b></div>
                    <div><span>金额</span><b>{{ formatNumber(chargingForPort(gun.gunNumber).money, 2) }} 元</b></div>
                    <div><span>时长</span><b>{{ chargingForPort(gun.gunNumber).chargingDuration || 0 }} 分钟</b></div>
                  </div>
                </el-form-item>
                <el-form-item>
                  <el-button
                    type="primary"
                    :loading="!!gun.loading"
                    :disabled="!connected"
                    @click="statusNotification(gun)"
                  >
                    状态通知
                  </el-button>
                  <el-button
                    :loading="!!gun.controlLoading"
                    :disabled="!connected"
                    @click="togglePlug(gun)"
                  >
                    {{ gun.inserted === false ? '插枪' : '拔枪' }}
                  </el-button>
                  <template v-if="chargingForPort(gun.gunNumber)">
                    <el-button
                      type="warning"
                      :loading="!!gun.controlLoading"
                      :disabled="!connected"
                      @click="controlGun(gun, chargingForPort(gun.gunNumber).paused ? 'resume' : 'pause')"
                    >
                      {{ chargingForPort(gun.gunNumber).paused ? '恢复充电' : '暂停充电' }}
                    </el-button>
                    <el-button
                      type="danger"
                      :loading="!!gun.controlLoading"
                      :disabled="!connected"
                      @click="controlGun(gun, 'stopCharging')"
                    >
                      停止充电
                    </el-button>
                  </template>
                  <el-button
                    :loading="!!gun.controlLoading"
                    :disabled="!connected"
                    @click="controlGun(gun, 'reportError')"
                  >
                    上报错误
                  </el-button>
                </el-form-item>
                <el-form-item label="主动启充">
                  <el-input
                    v-model="cardNo"
                    placeholder="16位十六进制逻辑卡号"
                    maxlength="16"
                    style="width: 220px; margin-right: 8px;"
                  />
                  <el-button
                    type="primary"
                    plain
                    :loading="!!gun.cardLoading"
                    :disabled="!connected || gun.inserted === false || !!chargingForPort(gun.gunNumber)"
                    @click="cardStart(gun)"
                  >
                    模拟刷卡启充
                  </el-button>
                  <span class="simulator-page__hint" style="margin-left: 10px;">设备上行 0x31 申请，平台 0x32 确认后开始充电</span>
                </el-form-item>
                <div class="simulator-page__hint" style="margin-left: 110px; margin-bottom: 12px;">
                  状态通知通过 0x13 报文上报；拔枪后平台远程启机会返回 0x05 未插枪
                </div>
              </el-form>
            </el-card>
          </el-tab-pane>
        </el-tabs>
      </el-col>

      <!-- 交互日志 -->
      <el-col :xs="24" :lg="10">
        <el-card class="simulator-log" shadow="never">
          <div slot="header" class="simulator-log__header">
            <span>交互日志（设备号：{{ form.chargePointId || '-' }}，{{ filteredLogs.length }}/{{ logs.length }}）</span>
            <div>
              <el-button size="mini" :disabled="!filteredLogs.length" @click="clearLogs">清空</el-button>
              <el-button size="mini" :disabled="!filteredLogs.length" @click="exportLogs">导出</el-button>
            </div>
          </div>
          <div class="simulator-log__filters">
            <el-select v-model="logFilterDirection" size="mini" style="width: 96px">
              <el-option label="全部方向" value="all" />
              <el-option label="服务器端" value="server" />
              <el-option label="设备端" value="device" />
            </el-select>
            <el-select v-model="logFilterCommand" size="mini" clearable placeholder="全部指令" style="width: 150px">
              <el-option
                v-for="opt in logCommandOptions"
                :key="opt.code"
                :label="opt.name"
                :value="opt.code"
              />
            </el-select>
            <el-input v-model="logKeyword" size="mini" clearable placeholder="搜索内容/说明" style="width: 130px" />
            <el-checkbox v-model="logAutoScroll" class="simulator-log__autoscroll">自动滚动</el-checkbox>
          </div>
          <div ref="logBox" class="simulator-log__box">
            <div v-for="(item, index) in filteredLogs" :key="index" class="simulator-log__item">
              <div v-if="item.type === 1" class="simulator-log__server">
                <div class="simulator-log__meta">
                  服务器端 {{ item.createTime }}
                  <el-tag v-if="item.commandCode" size="mini" type="info" class="simulator-log__cmd">{{ item.commandName }}</el-tag>
                </div>
                <div class="simulator-log__content">{{ item.commandContent }}</div>
                <div class="simulator-log__remarks">
                  <template v-if="item.remarksName">
                    <div>{{ item.remarksName }}</div>
                    <pre class="simulator-log__json">{{ item.remarksText }}</pre>
                  </template>
                  <template v-else>{{ item.remarksText }}</template>
                </div>
                <details v-if="item.decodedLines && item.decodedLines.length" class="simulator-log__decoded">
                  <summary>字段解码（{{ item.decodedLines.length }}）</summary>
                  <div v-for="(line, lineIndex) in item.decodedLines" :key="lineIndex">{{ line }}</div>
                </details>
              </div>
              <div v-else class="simulator-log__device">
                <div class="simulator-log__meta">
                  设备端 {{ item.createTime }}
                  <el-tag v-if="item.commandCode" size="mini" type="info" class="simulator-log__cmd">{{ item.commandName }}</el-tag>
                </div>
                <div class="simulator-log__content">{{ item.commandContent }}</div>
                <div class="simulator-log__remarks">
                  <template v-if="item.remarksName">
                    <div>{{ item.remarksName }}</div>
                    <pre class="simulator-log__json">{{ item.remarksText }}</pre>
                  </template>
                  <template v-else>{{ item.remarksText }}</template>
                </div>
                <details v-if="item.decodedLines && item.decodedLines.length" class="simulator-log__decoded">
                  <summary>字段解码（{{ item.decodedLines.length }}）</summary>
                  <div v-for="(line, lineIndex) in item.decodedLines" :key="lineIndex">{{ line }}</div>
                </details>
              </div>
            </div>
            <div v-if="!filteredLogs.length" class="simulator-log__empty">暂无交互日志</div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script>
import {
  saveOrUpdate,
  listDeviceTypeSelectOptions,
  findDeviceInfoById
} from '@/api/device/deviceList.js'
import {
  connect,
  disconnect,
  connectStatus,
  trigger,
  syncGunStatus,
  controlSimulator,
  saveSimulatorConfig,
  resetSimulatorConfig,
  cardStartSimulator
} from '@/api/device/chargingPileSimulator.js'
import { parseTime } from '@/utils/index'
import {
  buildGunsByCount,
  mergeGunList,
  parseYkcCommand,
  parseRemarksText,
  filterLogs,
  formatLogLine,
  decodeYkcMessage
} from './chargingPileSimulatorHelpers'
import Stomp from 'stompjs'
import SockJS from 'sockjs-client'

const DEVICE_CODE_REGEX = /^\d{14}$/
const DEFAULT_SERVER = process.env.VUE_APP_SIMULATOR_SERVER || '127.0.0.1:5003'

export default {
  name: 'ChargingPileSimulator',
  data() {
    return {
      activeTab: 'connection',
      connected: false,
      connecting: false,
      savingDevice: false,
      savingConfig: false,
      resettingConfig: false,
      reconnecting: false,
      reconnectAttempt: 0,
      reconnectMaxAttempts: 0,
      nextReconnectTime: null,
      statusLoading: false,
      statusError: '',
      deviceDirty: false,
      deviceExists: false,
      deviceIdFromRoute: '',
      savedOnce: false,
      simParamsDirty: false,
      chargingStates: [],
      logFilterDirection: 'all',
      logFilterCommand: '',
      logKeyword: '',
      logAutoScroll: true,
      telemetryMetric: 'soc',
      telemetryMetricOptions: [
        { label: 'SOC (%)', value: 'soc' },
        { label: '电量 (kWh)', value: 'chargingEle' },
        { label: '金额 (元)', value: 'money' },
        { label: '功率 (kW)', value: 'powerKw' },
        { label: '电压 (V)', value: 'outVoltage' },
        { label: '电流 (A)', value: 'outCurrent' }
      ],
      telemetryHistory: {},
      cardNo: '00000000E2E00001',
      simParams: {
        simulatedPowerKw: 7,
        batteryCapacityKwh: 20,
        initialSoc: 30,
        targetSoc: 100,
        unitPrice: 1.00
      },
      form: {
        chargePointServer: DEFAULT_SERVER,
        chargePointId: '',
        chargePointModel: 1,
        chargingPointTypeId: '',
        chargePointVersion: 1.6,
        firmwareVersion: 'J1.9M107',
        chargePointAvailability: 'Operative'
      },
      chargePointStatus: 0,
      chargePointModelOptions: [
        { label: '直流电', value: 1 },
        { label: '交流电', value: 0 }
      ],
      chargePointStatusOptions: [
        { label: '可用', value: 0 },
        { label: '不可用', value: 1 },
        { label: '故障', value: 2 }
      ],
      gunStatusOptions: [
        { label: '空闲', value: 0 },
        { label: '充电中', value: 1 },
        { label: '不可用', value: 2 },
        { label: '故障', value: 3 }
      ],
      chargingPointModels: [],
      guns: [],
      logs: [],
      maxLogs: 500
    }
  },
  computed: {
    filteredLogs() {
      return filterLogs(this.logs, {
        direction: this.logFilterDirection,
        command: this.logFilterCommand,
        keyword: this.logKeyword
      })
    },
    reconnectMessage() {
      const total = this.reconnectMaxAttempts || 0
      let message = '连接已断开，正在自动重连'
      if (total > 0) {
        message += '（第 ' + this.reconnectAttempt + '/' + total + ' 次）'
      }
      if (this.nextReconnectTime) {
        message += '，下次重试 ' + this.formatClock(this.nextReconnectTime)
      }
      return message
    },
    logCommandOptions() {
      const map = {}
      this.logs.forEach(item => {
        if (item && item.commandCode) {
          map[item.commandCode] = {
            code: item.commandCode,
            name: item.commandName || ('指令 0x' + item.commandCode)
          }
        }
      })
      return Object.keys(map).sort().map(code => map[code])
    }
  },
  watch: {
    activeTab(val) {
      if (val === 'chargingPile') {
        this.$nextTick(() => this.renderTelemetryChart())
      }
    }
  },
  created() {
    this._pageDestroyed = false
    this._statusTimer = null
    this._wsReconnectTimer = null
    this._wsReconnectAttempts = 0
    this._wsConnecting = false
    this._stompClient = null
    this._subscription = null
    this._subscribedDeviceCode = ''
    this._telemetryChart = null
    this._handleWindowResize = () => {
      if (this._telemetryChart) {
        this._telemetryChart.resize()
      }
    }
    window.addEventListener('resize', this._handleWindowResize)

    this.deviceIdFromRoute = this.$route.query.id ? String(this.$route.query.id) : ''
    const routeDeviceCode = this.$route.query.deviceCode ? String(this.$route.query.deviceCode).trim() : ''
    if (routeDeviceCode) {
      this.form.chargePointId = routeDeviceCode
    }
    this.applyGuns([])
    this.getDeviceTypeModels()
    this.loadDeviceInfo()
    this.getConnectStatus()
    this.initStatusPolling()
    this.stompConnection()
  },
  beforeDestroy() {
    this._pageDestroyed = true
    if (this._statusTimer) {
      clearInterval(this._statusTimer)
      this._statusTimer = null
    }
    if (this._wsReconnectTimer) {
      clearTimeout(this._wsReconnectTimer)
      this._wsReconnectTimer = null
    }
    window.removeEventListener('resize', this._handleWindowResize)
    if (this._telemetryChart) {
      this._telemetryChart.dispose()
      this._telemetryChart = null
    }
    this.stompDisconnect()
  },
  methods: {
    gunLabel(gun) {
      return gun.gunName ? `充电枪${gun.gunNumber}·${gun.gunName}` : `充电枪${gun.gunNumber}`
    },
    deviceCode() {
      return (this.form.chargePointId || '').trim()
    },
    formatClock(epochMillis) {
      if (!epochMillis) {
        return ''
      }
      const date = new Date(Number(epochMillis))
      if (isNaN(date.getTime())) {
        return ''
      }
      return date.toTimeString().slice(0, 8)
    },
    formatNumber(value, digits) {
      const num = Number(value || 0)
      return isNaN(num) ? '0' : num.toFixed(digits)
    },
    formatPowerKw(watts) {
      const num = Number(watts || 0)
      return isNaN(num) ? '0.00' : (num / 1000).toFixed(2)
    },
    chargingForPort(port) {
      if (!Array.isArray(this.chargingStates)) {
        return null
      }
      for (let i = 0; i < this.chargingStates.length; i++) {
        if (Number(this.chargingStates[i].port) === Number(port)) {
          return this.chargingStates[i]
        }
      }
      return null
    },
    validateSimParams() {
      const powerKw = Number(this.simParams.simulatedPowerKw)
      if (isNaN(powerKw) || powerKw < 1 || powerKw > 500) {
        this.$message.error('模拟功率需在 1~500 kW 之间')
        return false
      }
      const battery = Number(this.simParams.batteryCapacityKwh)
      if (isNaN(battery) || battery < 1 || battery > 1000) {
        this.$message.error('模拟电池容量需在 1~1000 kWh 之间')
        return false
      }
      const soc = Number(this.simParams.initialSoc)
      if (isNaN(soc) || soc < 0 || soc > 99) {
        this.$message.error('模拟初始 SOC 需在 0~99% 之间')
        return false
      }
      const targetSoc = Number(this.simParams.targetSoc)
      if (isNaN(targetSoc) || targetSoc < 1 || targetSoc > 100) {
        this.$message.error('模拟目标 SOC 需在 1~100% 之间')
        return false
      }
      if (targetSoc <= soc) {
        this.$message.error('模拟目标 SOC 需大于初始 SOC')
        return false
      }
      const price = Number(this.simParams.unitPrice)
      if (isNaN(price) || price < 0 || price > 100) {
        this.$message.error('模拟单价需在 0~100 元/kWh 之间')
        return false
      }
      return true
    },
    buildSimParamsPayload() {
      return {
        simulatedPowerWatts: Math.round(Number(this.simParams.simulatedPowerKw) * 1000),
        batteryCapacityKwh: Math.round(Number(this.simParams.batteryCapacityKwh)),
        initialSoc: Math.round(Number(this.simParams.initialSoc)),
        targetSoc: Math.round(Number(this.simParams.targetSoc)),
        unitPrice: Number(this.simParams.unitPrice)
      }
    },
    validateForm() {
      const code = this.deviceCode()
      if (!DEVICE_CODE_REGEX.test(code)) {
        this.$message.error('设备号必须为 14 位数字')
        return false
      }
      if (this.form.chargingPointTypeId === '' || this.form.chargingPointTypeId === undefined || this.form.chargingPointTypeId === null) {
        this.$message.error('请选择设备类型')
        return false
      }
      const firmware = (this.form.firmwareVersion || '').trim()
      if (!firmware || firmware.length > 8) {
        this.$message.error('固件版本不能为空且不超过 8 个字符')
        return false
      }
      const server = (this.form.chargePointServer || '').trim().replace(/^tcp:\/\//i, '')
      if (!/^[^\s:]+:\d+$/.test(server)) {
        this.$message.error('连接地址格式应为 ip:port')
        return false
      }
      return true
    },
    loadDeviceInfo() {
      if (!this.deviceIdFromRoute) {
        return
      }
      findDeviceInfoById({ deviceId: this.deviceIdFromRoute }).then(res => {
        if (res.code !== 200 || !res.data) {
          return
        }
        const device = res.data
        this.deviceExists = true
        if (device.deviceCode) {
          this.form.chargePointId = device.deviceCode
        }
        if (device.deviceTypeId) {
          this.form.chargingPointTypeId = String(device.deviceTypeId)
        }
        if (device.deviceVersion) {
          this.form.firmwareVersion = device.deviceVersion
        }
        if (device.operationState !== undefined && device.operationState !== null) {
          this.chargePointStatus = device.operationState
        }
        this.deviceDirty = false
        this.getDeviceTypeModels()
      }).catch(() => {})
    },
    getDeviceTypeModels() {
      listDeviceTypeSelectOptions({
        ruleId: 2,
        electricOut: this.form.chargePointModel
      }).then(res => {
        if (res.code === 200) {
          this.chargingPointModels = res.data || []
          const exists = this.chargingPointModels.some(item => (item.deviceTypeId + '') === (this.form.chargingPointTypeId + ''))
          if (!exists && this.deviceDirty) {
            this.form.chargingPointTypeId = ''
          }
        } else {
          this.$message.error(res.msg || '获取设备类型失败')
        }
      }).catch(() => {})
    },
    changeType() {
      this.form.chargingPointTypeId = ''
      this.deviceDirty = true
      this.guns = buildGunsByCount(2, [], false)
      this.getDeviceTypeModels()
    },
    onDeviceTypeChange() {
      this.deviceDirty = true
      const selected = this.chargingPointModels.find(item =>
        String(item.deviceTypeId) === String(this.form.chargingPointTypeId))
      const count = selected && Number(selected.portCount) > 0 ? Number(selected.portCount) : 2
      this.guns = buildGunsByCount(count, this.guns, true)
    },
    onChargePointStatusChange() {
      this.deviceDirty = true
    },
    onGunStatusChange(gun) {
      gun.dirty = true
    },
    applyGuns(list) {
      const merged = mergeGunList(list, this.guns)
      if (merged) {
        this.guns = merged
        return
      }
      // 未保存的新设备默认展示 2 把枪，保存后由后端按设备类型枪数返回
      if (!this.guns.length) {
        this.guns = buildGunsByCount(2, [], false)
      }
    },
    applySimParamsFromStatus(data) {
      if (!data) {
        return
      }
      // 在线/已连接时优先当前会话参数；离线且无会话参数时读取按设备保存的默认配置
      const hasSessionParams = data.simulatedPowerWatts !== undefined && data.simulatedPowerWatts !== null
      const source = hasSessionParams
        ? {
          simulatedPowerWatts: data.simulatedPowerWatts,
          batteryCapacityKwh: data.batteryCapacityKwh,
          initialSoc: data.initialSoc,
          targetSoc: data.targetSoc,
          unitPrice: data.configuredUnitPrice
        }
        : (data.savedConfig || null)
      if (!source) {
        return
      }
      this.applySimConfigMap(source)
    },
    applySimConfigMap(config) {
      if (!config) {
        return
      }
      if (config.simulatedPowerWatts !== undefined && config.simulatedPowerWatts !== null) {
        this.simParams.simulatedPowerKw = Number((Number(config.simulatedPowerWatts) / 1000).toFixed(2))
      } else if (config.simulatedPowerKw !== undefined && config.simulatedPowerKw !== null) {
        this.simParams.simulatedPowerKw = Number(config.simulatedPowerKw)
      }
      if (config.batteryCapacityKwh !== undefined && config.batteryCapacityKwh !== null) {
        this.simParams.batteryCapacityKwh = Number(config.batteryCapacityKwh)
      }
      if (config.initialSoc !== undefined && config.initialSoc !== null) {
        this.simParams.initialSoc = Number(config.initialSoc)
      }
      if (config.targetSoc !== undefined && config.targetSoc !== null) {
        this.simParams.targetSoc = Number(config.targetSoc)
      }
      if (config.unitPrice !== undefined && config.unitPrice !== null) {
        this.simParams.unitPrice = Number(config.unitPrice)
      } else if (config.configuredUnitPrice !== undefined && config.configuredUnitPrice !== null) {
        this.simParams.unitPrice = Number(config.configuredUnitPrice)
      }
    },
    onSaveDefaultConfig() {
      if (this.savingConfig) {
        return
      }
      if (!this.validateSimParams()) {
        return
      }
      const code = this.deviceCode()
      if (!DEVICE_CODE_REGEX.test(code)) {
        this.$message.error('设备号必须为 14 位数字')
        return
      }
      this.savingConfig = true
      saveSimulatorConfig({
        chargePointId: code,
        ...this.buildSimParamsPayload()
      }).then(res => {
        if (res.code !== 200) {
          this.$message.error(res.msg || '保存默认配置失败')
          return
        }
        if (res.data) {
          this.applySimConfigMap(res.data)
        }
        this.simParamsDirty = false
        this.$message.success(res.msg || '已保存默认配置')
      }).catch(() => {}).finally(() => {
        this.savingConfig = false
      })
    },
    onResetDefaultConfig() {
      if (this.resettingConfig) {
        return
      }
      const code = this.deviceCode()
      if (!DEVICE_CODE_REGEX.test(code)) {
        this.$message.error('设备号必须为 14 位数字')
        return
      }
      this.$confirm('确认恢复该设备的默认模拟配置吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        this.resettingConfig = true
        resetSimulatorConfig({ chargePointId: code }).then(res => {
          if (res.code !== 200) {
            this.$message.error(res.msg || '恢复默认配置失败')
            return
          }
          if (res.data) {
            this.applySimConfigMap(res.data)
          }
          this.simParamsDirty = false
          this.$message.success(res.msg || '已恢复默认配置')
        }).catch(() => {}).finally(() => {
          this.resettingConfig = false
        })
      }).catch(() => {})
    },
    refreshGunsFromServer(code) {
      return connectStatus(code).then(res => {
        if (this.deviceCode() !== code) {
          return
        }
        if (res.code === 200 && res.data && Array.isArray(res.data.guns)) {
          this.applyGuns(res.data.guns)
        }
      }).catch(() => {})
    },
    getConnectStatus() {
      const code = this.deviceCode()
      if (!DEVICE_CODE_REGEX.test(code)) {
        return
      }
      connectStatus(code).then(res => {
        if (this.deviceCode() !== code) {
          return
        }
        if (res.code !== 200) {
          this.statusError = res.msg || '获取连接状态失败'
          return
        }
        const data = res.data
        if (!data) {
          this.connected = false
          this.reconnecting = false
          this.reconnectAttempt = 0
          this.reconnectMaxAttempts = 0
          this.nextReconnectTime = null
          this.statusError = ''
          this.updateChargingStates([])
          this.applyGuns([])
          return
        }
        this.deviceExists = true
        this.connected = !!data.connectStatus
        this.statusError = data.lastError || ''
        this.reconnecting = !!data.reconnecting
        this.reconnectAttempt = data.reconnectAttempt || 0
        this.reconnectMaxAttempts = data.reconnectMaxAttempts || 0
        this.nextReconnectTime = data.nextReconnectTime || null
        this.updateChargingStates(Array.isArray(data.chargingStates) ? data.chargingStates : [])
        if (!this.simParamsDirty) {
          this.applySimParamsFromStatus(data)
        }
        if (this.connected || !this.deviceDirty) {
          if (data.chargePointServer) {
            this.form.chargePointServer = data.chargePointServer
          }
          if (data.chargePointModel !== undefined && data.chargePointModel !== null && data.chargePointModel !== '') {
            const model = parseInt(data.chargePointModel, 10)
            if (!isNaN(model)) {
              this.form.chargePointModel = model
            }
          }
          if (data.firmwareVersion) {
            this.form.firmwareVersion = data.firmwareVersion
          }
          if (data.chargePointVersion) {
            this.form.chargePointVersion = data.chargePointVersion
          }
          if (data.deviceTypeId !== undefined && data.deviceTypeId !== null) {
            this.form.chargingPointTypeId = String(data.deviceTypeId)
          }
          if (data.chargePointStatus !== undefined && data.chargePointStatus !== null) {
            this.chargePointStatus = data.chargePointStatus
          }
        }
        this.applyGuns(data.guns)
      }).catch(() => {
        // 轮询失败保持静默（transport 重启中），避免重复 toast
      })
    },
    initStatusPolling() {
      if (this._statusTimer) {
        clearInterval(this._statusTimer)
      }
      this._statusTimer = setInterval(() => {
        if (!this._pageDestroyed) {
          this.getConnectStatus()
        }
      }, 5000)
    },
    onSaveDevice() {
      if (this.savingDevice) {
        return Promise.resolve(false)
      }
      if (!this.validateForm()) {
        return Promise.resolve(false)
      }
      this.savingDevice = true
      const code = this.deviceCode()
      return saveOrUpdate({
        ruleId: 2,
        deviceCode: code,
        deviceTypeId: this.form.chargingPointTypeId,
        deviceVersion: this.form.firmwareVersion,
        operationState: this.chargePointStatus,
        devicePurpose: 'VIRTUAL_CONNECTION'
      }).then(res => {
        if (res.code !== 200) {
          this.$message.error(res.msg || '保存失败')
          return false
        }
        // 保存后按后端实际枪数刷新枪列表，避免设备类型切换后携带越界枪号
        return this.refreshGunsFromServer(code).then(() => {
          const gunsPayload = this.guns.map(gun => ({ gunNumber: gun.gunNumber, status: gun.status }))
          if (!gunsPayload.length) {
            return true
          }
          return syncGunStatus({ chargePointId: code, guns: gunsPayload }).then(gunRes => {
            if (gunRes.code !== 200) {
              this.$message.error(gunRes.msg || '枪口状态同步失败')
              return false
            }
            return true
          })
        })
      }).then(saved => {
        if (saved) {
          this.deviceDirty = false
          this.deviceExists = true
          this.savedOnce = true
          this.guns.forEach(gun => { gun.dirty = false })
          this.$message.success('保存成功')
        }
        return saved
      }).catch(err => {
        this.$message.error((err && err.message) || '保存失败')
        return false
      }).finally(() => {
        this.savingDevice = false
      })
    },
    toggleConnection() {
      if (this.connected) {
        this.$confirm('确认要断开模拟器连接吗？断开后将无法继续使用该模拟器！', '警告', {
          confirmButtonText: '是',
          cancelButtonText: '否',
          type: 'warning'
        }).then(() => {
          this.disconnectDevice()
        }).catch(() => {})
        return
      }
      this.connectDevice()
    },
    connectDevice() {
      if (this.connecting) {
        return
      }
      if (!this.validateForm() || !this.validateSimParams()) {
        return
      }
      this.connecting = true
      const needSave = !this.deviceExists || this.deviceDirty
      const prepare = needSave ? this.onSaveDevice() : Promise.resolve(true)
      prepare.then(saved => {
        if (!saved) {
          return Promise.reject(new Error('请先完成设备信息保存'))
        }
        const code = this.deviceCode()
        const simPayload = this.buildSimParamsPayload()
        return connect({
          chargePointServer: (this.form.chargePointServer || '').trim().replace(/^tcp:\/\//i, ''),
          chargePointId: code,
          chargePointModel: this.form.chargePointModel,
          chargePointVersion: this.form.chargePointVersion,
          firmwareVersion: (this.form.firmwareVersion || '').trim(),
          chargePointAvailability: this.form.chargePointAvailability,
          chargePointStatus: this.chargePointStatus,
          simulatedPowerWatts: simPayload.simulatedPowerWatts,
          batteryCapacityKwh: simPayload.batteryCapacityKwh,
          initialSoc: simPayload.initialSoc,
          targetSoc: simPayload.targetSoc,
          unitPrice: simPayload.unitPrice
        }).then(res => {
          if (res.code !== 200) {
            this.statusError = res.msg || '连接失败'
            this.$message.error(this.statusError)
            return
          }
          this.connected = true
          this.reconnecting = false
          this.nextReconnectTime = null
          this.statusError = ''
          this.simParamsDirty = false
          this.$message.success(res.msg || '连接成功')
          if (res.data) {
            this.applySimParamsFromStatus(res.data)
            this.updateChargingStates(Array.isArray(res.data.chargingStates) ? res.data.chargingStates : [])
            this.applyGuns(res.data.guns)
          }
          this.subscribeCurrentDevice()
        })
      }).catch(err => {
        if (err && err.message && err.message !== '请先完成设备信息保存') {
          this.statusError = err.message
        }
      }).finally(() => {
        this.connecting = false
      })
    },
    disconnectDevice() {
      const data = { chargePointId: this.deviceCode() }
      disconnect(data).then(res => {
        if (res.code === 200) {
          this.connected = false
          this.statusError = ''
          this.$message.success(res.msg || '断开成功')
          this.getConnectStatus()
        } else {
          this.$message.error(res.msg || '断开失败')
        }
      }).catch(() => {})
    },
    updateChargingStates(list) {
      const states = Array.isArray(list) ? list : []
      this.chargingStates = states
      this.recordTelemetry(states)
      if (!states.length) {
        this.telemetryHistory = {}
        if (this._telemetryChart) {
          this._telemetryChart.dispose()
          this._telemetryChart = null
        }
        return
      }
      this.$nextTick(() => this.renderTelemetryChart())
    },
    recordTelemetry(states) {
      const nextHistory = {}
      states.forEach(item => {
        if (!item || item.port === undefined || item.port === null) {
          return
        }
        const key = String(item.port)
        const history = (this.telemetryHistory[key] || []).slice()
        const point = {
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
      this.telemetryHistory = nextHistory
    },
    renderTelemetryChart() {
      if (!this.chargingStates.length || !this.$refs.telemetryChart) {
        return
      }
      const optionDef = this.telemetryMetricOptions.find(opt => opt.value === this.telemetryMetric) ||
        { value: 'soc', label: 'SOC (%)' }
      if (this._telemetryChart && this._telemetryChart.getDom() !== this.$refs.telemetryChart) {
        this._telemetryChart.dispose()
        this._telemetryChart = null
      }
      if (!this._telemetryChart) {
        this._telemetryChart = this.$echarts.init(this.$refs.telemetryChart)
      }
      const series = Object.keys(this.telemetryHistory).sort().map(port => ({
        name: '枪' + port,
        type: 'line',
        smooth: true,
        showSymbol: false,
        data: (this.telemetryHistory[port] || []).map(point => [
          point.elapsedSeconds,
          Number(point[this.telemetryMetric] || 0)
        ])
      }))
      this._telemetryChart.setOption({
        tooltip: {
          trigger: 'axis',
          formatter: params => {
            if (!params || !params.length) {
              return ''
            }
            const item = params[0]
            return item.seriesName + ' · ' + item.value[0] + 's<br/>' + optionDef.label + ': ' + Number(item.value[1]).toFixed(4)
          }
        },
        legend: { show: series.length > 1, top: 0 },
        grid: { left: 45, right: 15, top: 30, bottom: 25 },
        xAxis: { type: 'value', name: '秒', min: 0 },
        yAxis: { type: 'value', name: optionDef.label },
        series
      }, true)
      this._telemetryChart.resize()
    },
    togglePlug(gun) {
      const action = gun.inserted === false ? 'plug' : 'unplug'
      this.controlGun(gun, action)
    },
    controlGun(gun, action) {
      if (!this.connected) {
        this.$message.error('请先建立连接')
        return
      }
      if (!gun || gun.controlLoading) {
        return
      }
      gun.controlLoading = true
      controlSimulator({
        chargePointId: this.deviceCode(),
        connector: gun.gunNumber,
        action
      }).then(res => {
        if (res.code !== 200) {
          this.$message.error(res.msg || '控制失败')
          return
        }
        this.$message.success(res.msg || '操作成功')
        this.getConnectStatus()
      }).catch(() => {}).finally(() => {
        gun.controlLoading = false
      })
    },
    cardStart(gun) {
      if (!this.connected) {
        this.$message.error('请先建立连接')
        return
      }
      if (gun.cardLoading) {
        return
      }
      const cardNo = (this.cardNo || '').trim().toUpperCase()
      if (!/^[0-9A-F]{16}$/.test(cardNo)) {
        this.$message.error('卡号必须为 16 位十六进制字符')
        return
      }
      gun.cardLoading = true
      cardStartSimulator({
        chargePointId: this.deviceCode(),
        connector: gun.gunNumber,
        startType: 1,
        cardNo
      }).then(res => {
        if (res.code !== 200) {
          this.$message.error(res.msg || '刷卡启充失败')
          return
        }
        this.$message.success(res.msg || '刷卡启充成功')
        this.getConnectStatus()
      }).catch(err => {
        if (err && err.message) {
          this.$message.error(err.message)
        }
      }).finally(() => {
        gun.cardLoading = false
      })
    },
    statusNotification(gun) {
      if (!this.connected) {
        this.$message.error('请先建立连接')
        return
      }
      if (gun.loading) {
        return
      }
      gun.loading = true
      const code = this.deviceCode()
      trigger({
        chargePointId: code,
        connector: gun.gunNumber,
        status: gun.status,
        triggerType: 'Monitor'
      }).then(res => {
        if (res.code !== 200) {
          this.$message.error(res.msg || '状态通知失败')
          return Promise.reject(new Error(res.msg || '状态通知失败'))
        }
        return syncGunStatus({
          chargePointId: code,
          guns: [{ gunNumber: gun.gunNumber, status: gun.status }]
        }).then(syncRes => {
          if (syncRes.code !== 200) {
            this.$message.error(syncRes.msg || '枪口状态同步失败')
            return
          }
          gun.dirty = false
          this.$message.success('状态通知成功')
        })
      }).catch(() => {}).finally(() => {
        gun.loading = false
      })
    },
    // ---------------- WebSocket 日志 ----------------
    stompConnection() {
      if (this._pageDestroyed || this._wsConnecting) {
        return
      }
      this._wsConnecting = true
      try {
        if (this._stompClient) {
          try {
            this._stompClient.disconnect()
          } catch (e) {
            // ignore
          }
          this._stompClient = null
        }
        const base = process.env.VUE_APP_BASE_API || ''
        const sockJS = new SockJS(`${base}/api/message/websocket`)
        const client = Stomp.over(sockJS)
        client.debug = null
        this._stompClient = client
        client.connect({}, () => {
          this._wsConnecting = false
          this._wsReconnectAttempts = 0
          this.subscribeCurrentDevice()
        }, () => {
          this._wsConnecting = false
          this.scheduleReconnect()
        })
      } catch (e) {
        this._wsConnecting = false
        this.scheduleReconnect()
      }
    },
    scheduleReconnect() {
      if (this._pageDestroyed || this._wsReconnectTimer) {
        return
      }
      const delay = Math.min(30000, 3000 * Math.pow(2, Math.min(this._wsReconnectAttempts, 3)))
      this._wsReconnectAttempts += 1
      this._wsReconnectTimer = setTimeout(() => {
        this._wsReconnectTimer = null
        this.stompConnection()
      }, delay)
    },
    subscribeCurrentDevice() {
      const code = this.deviceCode()
      if (!DEVICE_CODE_REGEX.test(code) || !this._stompClient || !this._stompClient.connected) {
        return
      }
      if (this._subscription) {
        try {
          this._subscription.unsubscribe()
        } catch (e) {
          // ignore
        }
        this._subscription = null
      }
      this._subscribedDeviceCode = code
      this._subscription = this._stompClient.subscribe(`/up/${code}`, msg => {
        this.handleWsMessage(msg)
      }, {})
    },
    handleWsMessage(msg) {
      let jsonData
      try {
        jsonData = JSON.parse(msg.body)
      } catch (e) {
        return
      }
      if (!jsonData || parseInt(jsonData.messageType, 10) !== 1 || !jsonData.messageData) {
        return
      }
      const data = jsonData.messageData
      const note = parseRemarksText(data.commandRemarks)
      const item = {
        type: Number(data.type) || 0,
        createTime: this.formatLogTime(data.createTime),
        commandContent: String(data.commandContent || ''),
        remarksName: note.name,
        remarksText: note.text
      }
      const cmd = parseYkcCommand(item)
      item.commandCode = cmd.code
      item.commandName = cmd.name
      item.decodedLines = decodeYkcMessage(item)
      const next = this.logs.concat([item])
      this.logs = next.length > this.maxLogs ? next.slice(next.length - this.maxLogs) : next
      if (this.logAutoScroll) {
        this.$nextTick(() => this.scrollToBottom())
      }
    },
    formatLogTime(value) {
      if (!value) {
        return ''
      }
      try {
        const formatted = parseTime(value)
        if (formatted && String(formatted).length >= 19) {
          return String(formatted).slice(11, 19)
        }
      } catch (e) {
        // ignore
      }
      return String(value)
    },
    scrollToBottom() {
      if (!this.$refs.logBox) {
        return
      }
      this.$refs.logBox.scrollTop = this.$refs.logBox.scrollHeight
    },
    clearLogs() {
      this.logs = []
    },
    exportLogs() {
      if (!this.filteredLogs.length) {
        return
      }
      const lines = this.filteredLogs.map(item => formatLogLine(item))
      const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `simulator-log-${this.deviceCode() || 'device'}.txt`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    },
    stompDisconnect() {
      if (this._wsReconnectTimer) {
        clearTimeout(this._wsReconnectTimer)
        this._wsReconnectTimer = null
      }
      if (this._subscription) {
        try {
          this._subscription.unsubscribe()
        } catch (e) {
          // ignore
        }
        this._subscription = null
      }
      if (this._stompClient) {
        try {
          this._stompClient.disconnect()
        } catch (e) {
          // ignore
        }
        this._stompClient = null
      }
      this._subscribedDeviceCode = ''
    }
  }
}
</script>

<style lang="scss" scoped>
.simulator-page {
  &__tip {
    margin-bottom: 15px;
  }
  &__hint {
    color: #909399;
    font-size: 12px;
    line-height: 1.6;
  }
  &__sim-actions {
    margin-top: 6px;
  }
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
  &--compact {
    margin-top: 0;
    grid-template-columns: repeat(2, minmax(0, 1fr));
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

.simulator-log {
  ::v-deep .el-card__body {
    padding: 12px;
  }
  &__filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-bottom: 8px;
  }
  &__autoscroll {
    margin-left: auto;
  }
  &__cmd {
    margin-left: 6px;
  }
  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  &__box {
    height: 540px;
    overflow-y: auto;
    padding: 10px;
    background-color: #f5f5f5;
    border: 1px solid #dcdfe6;
    border-radius: 5px;
  }
  &__item {
    margin-bottom: 12px;
    font-size: 13px;
  }
  &__server {
    text-align: right;
    padding-right: 10px;
  }
  &__device {
    text-align: left;
    padding-left: 10px;
  }
  &__meta {
    color: #666;
    margin-bottom: 4px;
  }
  &__content {
    color: #303133;
    word-break: break-all;
    line-height: 1.5;
  }
  &__remarks {
    color: #909399;
    margin-top: 4px;
    white-space: pre-wrap;
    word-break: break-all;
  }
  &__json {
    margin: 6px 0 0;
    font-size: 12px;
    color: #606266;
    white-space: pre-wrap;
    word-break: break-all;
  }
  &__empty {
    color: #909399;
    text-align: center;
    padding-top: 30px;
  }
  &__decoded {
    margin-top: 6px;
    padding: 6px 8px;
    background: #eef5ff;
    border-radius: 3px;
    color: #606266;
    font-size: 12px;
    line-height: 1.6;
    summary {
      cursor: pointer;
      color: #409eff;
    }
  }
}
</style>
