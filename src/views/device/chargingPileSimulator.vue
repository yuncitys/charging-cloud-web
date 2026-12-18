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
                  <el-tag :type="connected ? 'success' : 'info'" size="small">
                    {{ connected ? '已连接' : '未连接' }}
                  </el-tag>
                  <el-tag v-if="connected" type="success" size="small" style="margin-left: 8px;">登录认证成功</el-tag>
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
                <el-form-item>
                  <el-button
                    type="primary"
                    :loading="!!gun.loading"
                    :disabled="!connected"
                    @click="statusNotification(gun)"
                  >
                    状态通知
                  </el-button>
                  <span class="simulator-page__hint" style="margin-left: 10px;">通过云快充 0x13 报文上报枪状态</span>
                </el-form-item>
              </el-form>
            </el-card>
          </el-tab-pane>
        </el-tabs>
      </el-col>

      <!-- 交互日志 -->
      <el-col :xs="24" :lg="10">
        <el-card class="simulator-log" shadow="never">
          <div slot="header" class="simulator-log__header">
            <span>交互日志（设备号：{{ form.chargePointId || '-' }}）</span>
            <div>
              <el-button size="mini" :disabled="!logs.length" @click="clearLogs">清空</el-button>
              <el-button size="mini" :disabled="!logs.length" @click="exportLogs">导出</el-button>
            </div>
          </div>
          <div ref="logBox" class="simulator-log__box">
            <div v-for="(item, index) in logs" :key="index" class="simulator-log__item">
              <div v-if="item.type === 1" class="simulator-log__server">
                <div class="simulator-log__meta">服务器端 {{ item.createTime }}</div>
                <div class="simulator-log__content">{{ item.commandContent }}</div>
                <div class="simulator-log__remarks">
                  <template v-if="item.remarksName">
                    <div>{{ item.remarksName }}</div>
                    <pre class="simulator-log__json">{{ item.remarksText }}</pre>
                  </template>
                  <template v-else>{{ item.remarksText }}</template>
                </div>
              </div>
              <div v-else class="simulator-log__device">
                <div class="simulator-log__meta">设备端 {{ item.createTime }}</div>
                <div class="simulator-log__content">{{ item.commandContent }}</div>
                <div class="simulator-log__remarks">
                  <template v-if="item.remarksName">
                    <div>{{ item.remarksName }}</div>
                    <pre class="simulator-log__json">{{ item.remarksText }}</pre>
                  </template>
                  <template v-else>{{ item.remarksText }}</template>
                </div>
              </div>
            </div>
            <div v-if="!logs.length" class="simulator-log__empty">暂无交互日志</div>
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
  syncGunStatus
} from '@/api/device/chargingPileSimulator.js'
import { parseTime } from '@/utils/index'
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
      statusLoading: false,
      statusError: '',
      deviceDirty: false,
      deviceExists: false,
      deviceIdFromRoute: '',
      savedOnce: false,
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
  created() {
    this._pageDestroyed = false
    this._statusTimer = null
    this._wsReconnectTimer = null
    this._wsReconnectAttempts = 0
    this._wsConnecting = false
    this._stompClient = null
    this._subscription = null
    this._subscribedDeviceCode = ''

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
    this.stompDisconnect()
  },
  methods: {
    gunLabel(gun) {
      return gun.gunName ? `充电枪${gun.gunNumber}·${gun.gunName}` : `充电枪${gun.gunNumber}`
    },
    deviceCode() {
      return (this.form.chargePointId || '').trim()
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
      this.guns = []
      this.applyGuns([])
      this.getDeviceTypeModels()
    },
    onDeviceTypeChange() {
      this.deviceDirty = true
      const selected = this.chargingPointModels.find(item =>
        String(item.deviceTypeId) === String(this.form.chargingPointTypeId))
      const count = selected && Number(selected.portCount) > 0 ? Number(selected.portCount) : 2
      const existingMap = {}
      this.guns.forEach(gun => {
        existingMap[gun.gunNumber] = gun
      })
      const nextGuns = []
      for (let n = 1; n <= count; n++) {
        const old = existingMap[n]
        nextGuns.push({
          gunNumber: n,
          gunName: (old && old.gunName) || '',
          status: old ? old.status : 0,
          loading: false,
          dirty: old ? old.dirty : true
        })
      }
      this.guns = nextGuns
    },
    onChargePointStatusChange() {
      this.deviceDirty = true
    },
    onGunStatusChange(gun) {
      gun.dirty = true
    },
    applyGuns(list) {
      const incoming = Array.isArray(list) ? list : []
      const gunMap = {}
      incoming.forEach(item => {
        if (item && item.gunNumber !== undefined && item.gunNumber !== null) {
          gunMap[Number(item.gunNumber)] = item
        }
      })
      const existingMap = {}
      this.guns.forEach(gun => {
        existingMap[gun.gunNumber] = gun
      })
      const numbers = Object.keys(gunMap).map(n => Number(n)).sort((a, b) => a - b)
      if (!numbers.length) {
        // 未保存的新设备默认展示 2 把枪，保存后由后端按设备类型枪数返回
        if (!this.guns.length) {
          this.guns = [1, 2].map(n => ({ gunNumber: n, gunName: '', status: 0, loading: false, dirty: false }))
        }
        return
      }
      this.guns = numbers.map(n => {
        const item = gunMap[n]
        const old = existingMap[n]
        return {
          gunNumber: n,
          gunName: item.gunName || (old && old.gunName) || '',
          status: old && old.dirty ? old.status : (item.status === undefined || item.status === null ? 0 : item.status),
          loading: old && old.loading ? old.loading : false,
          dirty: old && old.dirty ? old.dirty : false
        }
      })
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
          this.statusError = ''
          this.applyGuns([])
          return
        }
        this.deviceExists = true
        this.connected = !!data.connectStatus
        this.statusError = data.lastError || ''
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
      if (!this.validateForm()) {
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
        return connect({
          chargePointServer: (this.form.chargePointServer || '').trim().replace(/^tcp:\/\//i, ''),
          chargePointId: code,
          chargePointModel: this.form.chargePointModel,
          chargePointVersion: this.form.chargePointVersion,
          firmwareVersion: (this.form.firmwareVersion || '').trim(),
          chargePointAvailability: this.form.chargePointAvailability,
          chargePointStatus: this.chargePointStatus
        }).then(res => {
          if (res.code !== 200) {
            this.statusError = res.msg || '连接失败'
            this.$message.error(this.statusError)
            return
          }
          this.connected = true
          this.statusError = ''
          this.$message.success(res.msg || '连接成功')
          if (res.data) {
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
      const note = this.formatRemarks(data.commandRemarks)
      const item = {
        type: Number(data.type) || 0,
        createTime: this.formatLogTime(data.createTime),
        commandContent: this.splitContent(String(data.commandContent || '')),
        remarksName: note.name,
        remarksText: note.text
      }
      const next = this.logs.concat([item])
      this.logs = next.length > this.maxLogs ? next.slice(next.length - this.maxLogs) : next
      this.$nextTick(() => this.scrollToBottom())
    },
    splitContent(content) {
      if (content.length <= 100) {
        return content
      }
      return content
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
    formatRemarks(remarks) {
      if (remarks === null || remarks === undefined) {
        return { name: '', text: '' }
      }
      if (typeof remarks === 'object') {
        return { name: '', text: this.safePretty(remarks) }
      }
      const text = String(remarks)
      if (text.indexOf('端口状态返回') > -1) {
        const payload = text.replace('端口状态返回:', '').replace('端口状态返回：', '').replace(/\\|\//g, '')
        try {
          const parsed = JSON.parse(payload)
          return { name: '端口状态返回', text: this.safePretty(parsed) }
        } catch (e) {
          return { name: '', text }
        }
      }
      return { name: '', text }
    },
    safePretty(value) {
      try {
        if (typeof value === 'string') {
          return JSON.stringify(JSON.parse(value), null, 2)
        }
        return JSON.stringify(value, null, 2)
      } catch (e) {
        return String(value)
      }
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
      if (!this.logs.length) {
        return
      }
      const lines = this.logs.map(item => {
        const side = item.type === 1 ? '服务器端' : '设备端'
        const remarks = item.remarksName ? `${item.remarksName}: ${item.remarksText}` : item.remarksText
        return `[${item.createTime}] ${side} ${item.commandContent} ${remarks}`
      })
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
}

.simulator-log {
  ::v-deep .el-card__body {
    padding: 12px;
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
}
</style>
