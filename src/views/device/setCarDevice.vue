<template>
  <div class="app-container">
    <div class="filter-container">
      <el-row :gutter="20">
        <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12">
          <div @mouseenter="enter" @mouseleave="leave">
            <el-card class="box-card">
              <div slot="header" class="clearfix">
                <span>设备通讯，设备号:{{ deviceInfo.deviceCode }}</span>
              </div>
              <div class="commedBox">
                <div v-for="(item,index) in CommandDetails" :key="index">
                  <div v-if="Number(item.type) === 1" class="commedBox_top flex">
                    <div />
                    <div class="commedBox_topR">
                      <div style="color: #666666;">服务器端 {{ item.createTime }}</div>
                      <div style="color: #666666;">{{ item.commandContent }}</div>
                      <div style="color: #999999;">
                        {{ item.commandRemarks }}
                      </div>
                    </div>
                  </div>
                  <div v-if="Number(item.type) === 0" class="commedBox_bottom">
                    <div>
                      <div>设备端 {{ item.createTime }}</div>
                      <div
                        v-for="(line, lineIndex) in item.commandContentArr"
                        :key="lineIndex"
                        style="color: #666666;margin:5px 0"
                      >{{ line }}
                      </div>
                      <div v-if="!item.commandRemarks.name" style="color: #999999;">
                        {{ item.commandRemarks }}
                      </div>
                      <div v-if="item.commandRemarks.name" style="color: #999999;">
                        <div>
                          {{ item.commandRemarks.name }}:
                        </div>
                        <div style="margin-top: 10px;">
                          <JsonView :json="item.commandRemarks.commandRemarks" :closed="true" />
                        </div>
                      </div>
                    </div>
                    <div style="height: 20px;" />
                  </div>
                </div>
                <div style="height: 40px;" />
              </div>
            </el-card>
          </div>
          <div style="margin-top: 50px;">
            <el-card class="box-card">
              <div slot="header" class="clearfix">
                <span>控制端口，设备号:{{ deviceInfo.deviceCode }}</span>
              </div>
              <div>
                <div :class="['flex', gunList.length === 10 ? 'partBox' : 'partBox1']">
                  <div
                    v-for="(gun, index) in gunList"
                    :key="gun.gunNumber || index"
                    :class="['partItem', gunList.length === 10 ? 'width10' : 'width20']"
                  >
                    <div
                      :class="[partIndex === index ? 'active' : '', isPortSelectable(gun.status) ? '' : 'partItem-disabled']"
                      style="width: 100%;height: 100%;"
                      @click="choosePart(index)"
                    >
                      <div
                        style="text-align: center;width: 100%;height: 100%;align-items: center;justify-content: center;"
                        class="flex"
                      >
                        <div>
                          <div :style="portStatusStyle(gun.status)">{{ gun.gunNumber }}</div>
                          <div :style="portStatusStyle(gun.status)">{{ $dict.formatConnectorStatus(gun.status) }}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div class="port-control-panel">
                  <div class="port-control-time">
                    <span class="port-control-time__label">测试时间</span>
                    <el-input-number
                      v-model="time"
                      class="port-control-time__input"
                      size="small"
                      controls-position="right"
                      :min="1"
                      :max="65535"
                      @change="handleChangeTime"
                    />
                    <span class="port-control-time__hint">单位：分钟（正整数，如 20 表示 20 分钟）</span>
                  </div>
                  <div class="port-control-actions">
                    <div class="port-control-group">
                      <div class="port-control-group__title">充电控制</div>
                      <div class="port-control-group__buttons">
                        <el-button
                          v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:controller:openPort', 2))"
                          type="primary"
                          size="small"
                          icon="el-icon-video-play"
                          @click="onOpenDevice"
                        >启动充电</el-button>
                        <el-button
                          v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:controller:closePort', 2))"
                          type="warning"
                          size="small"
                          plain
                          icon="el-icon-video-pause"
                          @click="onCloseDevice"
                        >停止充电</el-button>
                      </div>
                    </div>
                    <div class="port-control-group">
                      <div class="port-control-group__title">检测与维护</div>
                      <div class="port-control-group__buttons">
                        <el-button
                          v-if="isYkcPile && btnAuthen.permsVerifAuthention(rulePerm(':device:controller:query', 2))"
                          size="small"
                          icon="el-icon-search"
                          @click="onPortDetect"
                        >端口检测</el-button>
                        <el-button
                          v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:controller:restart', 2))"
                          size="small"
                          icon="el-icon-refresh-right"
                          @click="onRestartDevice"
                        >远程重启</el-button>
                        <el-button
                          v-if="isYkcPile && btnAuthen.permsVerifAuthention(rulePerm(':device:controller:set', 2))"
                          size="small"
                          icon="el-icon-s-operation"
                          @click="onOpenWorkParams"
                        >工作参数</el-button>
                        <el-button
                          v-if="isYkcPile && btnAuthen.permsVerifAuthention(rulePerm(':device:controller:set', 2))"
                          size="small"
                          icon="el-icon-time"
                          @click="onSyncTime"
                        >同步时间</el-button>
                        <el-button
                          v-if="isYkcPile && btnAuthen.permsVerifAuthention(':device:car:ykcRemoteUpdate:send')"
                          size="small"
                          icon="el-icon-upload"
                          @click="onYkcRemoteUpdate"
                        >远程升级</el-button>
                      </div>
                    </div>
                    <div v-if="showWjQueryButtons" class="port-control-group">
                      <div class="port-control-group__title">参数查询</div>
                      <div class="port-control-group__buttons">
                        <el-button
                          v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:controller:query', 2))"
                          size="small"
                          icon="el-icon-money"
                          @click="onQueryRate"
                        >查询费率</el-button>
                        <el-button
                          v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:controller:query', 2))"
                          size="small"
                          icon="el-icon-bank-card"
                          @click="onQuerySwipeCard"
                        >查询刷卡模式</el-button>
                        <el-button
                          v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:controller:query', 2))"
                          size="small"
                          icon="el-icon-setting"
                          @click="onQueryDevice"
                        >查询设备参数</el-button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </el-card>
          </div>
        </el-col>
        <el-col :xs="24" :sm="12" :md="12" :lg="12" :xl="12">
          <div>
            <el-card class="box-card">
              <div slot="header" class="clearfix">
                <span>计费模型设置，设备号:{{ deviceInfo.deviceCode }}</span>
              </div>
              <div>
                <el-form label-width="125px" class="demo-form-inline" style="width: 400px;">
                  <el-form-item label="收费方案：" prop="devicePriceName">
                    <el-select
                      v-model="devicePriceId"
                      style="margin-right: 20px ;width: 100%;"
                      class="filter-item"
                      placeholder="请选择类型收费方案"
                      clearable
                      @change="changeDevicePrice"
                    >
                      <el-option v-for="item in devicePriceList" :key="item.id" :label="item.feeName" :value="item.id" />
                    </el-select>
                  </el-form-item>
                  <el-form-item label=" ">
                    <el-button
                      v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:controller:set', 2))"
                      type="primary"
                      size="mini"
                      @click="onSetDeviceChargeModel"
                    >设置计费方案
                    </el-button>
                  </el-form-item>
                </el-form>
              </div>
            </el-card>
          </div>
          <div style="margin-top: 50px;">
            <el-card class="box-card">
              <div slot="header" class="clearfix">
                <span>设备详情，在线状态：<el-tag :type="Number(deviceInfo.deviceStatus) === 1 ? 'success' : 'danger'">{{ $dict.formatDeviceStatus(deviceInfo.deviceStatus) }}</el-tag>
                </span>
              </div>
            </el-card>
          </div>
        </el-col>
      </el-row>
    </div>
    <el-dialog
      :visible.sync="workParamsVisible"
      width="480px"
      append-to-body
    >
      <span slot="title">
        工作参数
        <el-tooltip effect="dark" placement="top" content="下发成功仅表示指令已发出，结果以通讯日志为准。">
          <i class="el-icon-warning-outline hint-icon" />
        </el-tooltip>
      </span>
      <div v-if="workParamsHint" class="work-params-note" style="margin-bottom: 12px;">{{ workParamsHint }}</div>
      <el-form v-loading="workParamsLoading" label-width="120px">
        <el-form-item label="是否允许工作">
          <template slot="label">
            是否允许工作
            <el-tooltip effect="dark" placement="top" content="允许工作表示桩可正常充电；锁定后桩停止使用。平台停用与桩锁定是两件事，本操作不改列表停用状态。">
              <i class="el-icon-warning-outline hint-icon" />
            </el-tooltip>
          </template>
          <el-radio-group v-model="workParamsForm.isWork">
            <el-radio :label="0">允许工作</el-radio>
            <el-radio :label="1">锁定充电桩</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="功率上限">
          <template slot="label">
            功率上限
            <el-tooltip effect="dark" placement="top" content="单位：%，范围 30–100。">
              <i class="el-icon-warning-outline hint-icon" />
            </el-tooltip>
          </template>
          <el-input-number
            v-model="workParamsForm.maxPower"
            :min="30"
            :max="100"
            :step="1"
            controls-position="right"
            placeholder="30–100"
          />
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button size="small" @click="workParamsVisible = false">取消</el-button>
        <el-button type="primary" size="small" :loading="workParamsSaving" @click="onSubmitWorkParams">下发</el-button>
      </div>
    </el-dialog>
    <el-dialog
      title="远程重启"
      :visible.sync="restartDialogVisible"
      width="420px"
      append-to-body
    >
      <el-form label-width="100px">
        <el-form-item label="执行方式">
          <template slot="label">
            执行方式
            <el-tooltip effect="dark" placement="top" content="有枪正在充电时默认空闲执行。立即重启会中断当前充电。">
              <i class="el-icon-warning-outline hint-icon" />
            </el-tooltip>
          </template>
          <el-radio-group v-model="restartExeType">
            <el-radio :label="1">立即执行</el-radio>
            <el-radio :label="2">空闲执行</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button size="small" @click="restartDialogVisible = false">取消</el-button>
        <el-button type="primary" size="small" @click="onConfirmRestart">确定</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import {
  findDeviceInfoById,
  queryParams,
  readData as readPortData,
  closeDevice,
  openDevice,
  setDeviceChargeModel,
  restartDevice,
  findDevicePriceByPriceType,
  setCarWorkParams,
  getCarWorkParams,
  syncDeviceTime
} from '@/api/device/deviceList.js'
import devicePortControlMixin from '@/components/DevicePortControl/mixin'
import { parseTime } from '@/utils/index'
import SockJS from 'sockjs-client'
import Stomp from 'stompjs'
import JsonView from '@/components/JsonView/JsonView'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'setCarDevice',
  components: {
    JsonView
  },
  mixins: [devicePortControlMixin],
  data() {
    return {
      isToBottom: true,
      stompClient: '',
      timer: null,
      CommandDetails: [],
      deviceInfo: {},
      partIndex: -1,
      time: 1,
      deviceId: '',
      deviceCode: '',
      setInt: null,
      gunList: [],
      devicePriceList: [],
      devicePriceId: '',
      devicePriceName: '',
      workParamsVisible: false,
      workParamsSaving: false,
      workParamsLoading: false,
      workParamsHint: '',
      workParamsForm: {
        isWork: null,
        maxPower: undefined
      },
      restartDialogVisible: false,
      restartExeType: 1
    }
  },
  computed: {
    isYkcPile() {
      return this.deviceInfo && this.deviceInfo.deviceSender === 'YKC_CAR_TCP_CLIENT'
    },
    showWjQueryButtons() {
      if (!this.deviceInfo || !this.deviceInfo.id) {
        return false
      }
      if (this.deviceInfo.deviceSender === 'YKC_CAR_TCP_CLIENT') {
        return false
      }
      return this.btnAuthen.permsVerifAuthention(this.rulePerm(':device:controller:query', 2))
    },
    hasChargingGun() {
      return (this.gunList || []).some(gun => Number(gun.status) === 1)
    }
  },
  mounted() {
    this.$dict.getSelector('device_status')
    this.$dict.getSelector('connector_status')
  },
  created() {
    this.deviceId = this.$route.query.id
    this.deviceCode = this.$route.query.deviceCode
    this.initWebSocket()
    this.onfindDeviceInfoById()
    this.setInt = setInterval(() => {
      this.onfindDeviceInfoById()
    }, 5000)
    this.onFindDevicePriceByPriceType()
  },
  destroyed() {
    this.disconnect()
    clearInterval(this.timer)
    clearInterval(this.setInt)
  },
  methods: {
    changeDevicePrice(priceId) {
      const item = this.devicePriceList.find(p => Number(p.id) === Number(priceId))
      this.devicePriceName = item ? item.feeName : ''
    },
    onSetDeviceChargeModel() {
      if (!this.devicePriceId) {
        this.$message.error('请选择计费方案')
        return
      }
      setDeviceChargeModel({
        deviceCode: this.deviceCode,
        devicePriceId: this.devicePriceId
      }).then(res => {
        if (res.code === 200) {
          this.$message.success(res.msg)
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    onFindDevicePriceByPriceType() {
      findDevicePriceByPriceType({ ruleId: 2, priceType: 1 }).then(res => {
        if (res.code === 200) {
          this.devicePriceList = res.data || []
          this.changeDevicePrice(this.devicePriceId)
        }
      })
    },
    onOpenDevice() {
      if (!this.ensureIdlePortSelected()) {
        return
      }
      if (!this.time) {
        this.$message.error('请输入测试时间')
        return
      }
      openDevice({
        deviceCode: this.deviceCode,
        port: this.getSelectedPortNumber(),
        mod: 1,
        value: this.time,
        totalPrice: 100
      }).then(res => {
        if (res.code === 200) {
          this.$message.success(res.msg)
          this.onfindDeviceInfoById()
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    onCloseDevice() {
      if (!this.ensurePortSelected()) {
        return
      }
      closeDevice({
        deviceCode: this.deviceCode,
        port: this.getSelectedPortNumber()
      }).then(res => {
        if (res.code === 200) {
          this.$message.success(res.msg)
          this.onfindDeviceInfoById()
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    onRestartDevice() {
      if (!this.isYkcPile) {
        this.submitRestart()
        return
      }
      this.restartExeType = this.hasChargingGun ? 2 : 1
      this.restartDialogVisible = true
    },
    onConfirmRestart() {
      if (Number(this.restartExeType) === 1 && this.hasChargingGun) {
        this.$confirm('当前有枪在充电，立即重启会中断充电，是否继续？', '提示', { type: 'warning' }).then(() => {
          this.submitRestart(1)
        }).catch(() => {})
        return
      }
      this.submitRestart(this.restartExeType)
    },
    submitRestart(exeType) {
      const payload = { deviceCode: this.deviceCode }
      if (this.isYkcPile && exeType) {
        payload.exeType = exeType
      }
      restartDevice(payload).then(res => {
        if (res.code === 200) {
          this.restartDialogVisible = false
          this.$message.success(res.msg)
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    onOpenWorkParams() {
      this.workParamsForm = {
        isWork: null,
        maxPower: undefined
      }
      this.workParamsHint = '正在查询平台上次下发成功值…'
      this.workParamsVisible = true
      this.workParamsLoading = true
      getCarWorkParams({ deviceCode: this.deviceCode }).then(res => {
        if (res.code !== 200) {
          this.workParamsHint = res.msg || '查询上次成功值失败，请确认后再下发。'
          this.$message.error(this.workParamsHint)
          return
        }
        const data = res.data || {}
        if (data.hasLastSuccess) {
          this.workParamsForm = {
            isWork: Number(data.isWork),
            maxPower: Number(data.maxPower)
          }
          const timeText = data.lastSuccessTime ? `，时间 ${data.lastSuccessTime}` : ''
          this.workParamsHint = `以下为平台上次下发成功值${timeText}。协议无法回读桩上当前值。`
        } else {
          this.workParamsHint = '尚无平台成功下发记录，请确认后再下发。'
        }
      }).catch(() => {
        this.workParamsHint = '查询上次成功值失败，请确认后再下发。'
      }).finally(() => {
        this.workParamsLoading = false
      })
    },
    onSubmitWorkParams() {
      if (this.workParamsForm.isWork !== 0 && this.workParamsForm.isWork !== 1) {
        this.$message.error('请选择是否允许工作')
        return
      }
      const maxPower = Number(this.workParamsForm.maxPower)
      if (!maxPower || maxPower < 30 || maxPower > 100) {
        this.$message.error('功率上限须在 30–100%')
        return
      }
      this.workParamsSaving = true
      setCarWorkParams({
        deviceCode: this.deviceCode,
        isWork: this.workParamsForm.isWork,
        maxPower
      }).then(res => {
        if (res.code === 200) {
          this.workParamsVisible = false
          this.$message.success(res.msg)
        } else {
          this.$message.error(res.msg)
        }
      }).finally(() => {
        this.workParamsSaving = false
      })
    },
    onSyncTime() {
      syncDeviceTime({ deviceCode: this.deviceCode }).then(res => {
        if (res.code === 200) {
          this.$message.success(res.msg)
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    onYkcRemoteUpdate() {
      this.$router.push({
        path: '/device/carYkcRemoteUpdate',
        query: { deviceCode: this.deviceCode }
      })
    },
    queryDeviceParams(cmd) {
      queryParams({
        deviceCode: this.deviceCode,
        cmd
      }).then(res => {
        if (res.code === 200) {
          this.$message.success(res.msg)
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    onQueryRate() {
      this.queryDeviceParams('85')
    },
    onQuerySwipeCard() {
      this.queryDeviceParams('92')
    },
    onQueryDevice() {
      this.queryDeviceParams('93')
    },
    onPortDetect() {
      if (!this.ensurePortSelected()) {
        return
      }
      readPortData({
        deviceCode: this.deviceCode,
        port: this.getSelectedPortNumber(),
        cmd: '12'
      }).then(res => {
        if (res.code === 200) {
          this.$message.success(res.msg)
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    handleChangeTime(value) {
      this.time = value
    },
    onfindDeviceInfoById() {
      findDeviceInfoById({ deviceId: this.deviceId }).then(res => {
        if (res.code === 200) {
          this.deviceInfo = res.data
          this.devicePriceId = this.deviceInfo.devicePriceId
          this.loadGunList()
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    parsePortStatusRemarks(item) {
      if (typeof item.commandRemarks !== 'string' || item.commandRemarks.indexOf('端口状态返回') === -1) {
        return
      }
      try {
        const raw = item.commandRemarks.replace('端口状态返回:', '').replace(/\\|\//g, '')
        item.commandRemarks = {
          name: '端口状态返回',
          commandRemarks: JSON.parse(raw)
        }
      } catch (e) {
        // 保留原始文本，避免 WebSocket 消息解析失败中断展示
      }
    },
    initWebSocket() {
      this.connection()
      this.timer = setInterval(() => {
        try {
          if (!this.stompClient || !this.stompClient.connected) {
            this.connection()
          }
        } catch (err) {
          this.connection()
        }
      }, 5000)
    },
    connection() {
      const sockJS = new SockJS('/api/message/websocket')
      this.stompClient = Stomp.over(sockJS)
      const headers = { Authorization: '' }
      this.stompClient.connect(headers, () => {
        this.stompClient.subscribe(`/up/${this.deviceCode}`, (msg) => {
          const jsonData = JSON.parse(msg.body)
          if (parseInt(jsonData.messageType) !== 1) {
            return
          }
          const messageData = jsonData.messageData
          messageData.commandContentArr = this.lengthCutting(messageData.commandContent, 100)
          if (messageData.createTime) {
            const createTime = parseTime(messageData.createTime)
            messageData.createTime = createTime ? createTime.slice(11, 19) : String(messageData.createTime)
          }
          this.parsePortStatusRemarks(messageData)
          this.CommandDetails = this.CommandDetails.concat([messageData])
          this.scrollToBottom()
        }, headers)
      }, () => {
        clearInterval(this.timer)
        clearInterval(this.setInt)
      })
    },
    disconnect() {
      if (this.stompClient) {
        this.stompClient.disconnect()
      }
    }
  }
}
</script>

<style scoped="scoped">
  * {
    font-size: 14px;
  }

  .flex {
    display: flex;
  }

  .commedBox {
    height: 640px;
    overflow-y: scroll;
  }

  .commedBox_top {
    justify-content: space-between;
  }

  .commedBox_topR {
    margin-right: 15px;
    text-align: end;
    line-height: 24px;
  }

  .partBox {
    width: 92%;
    margin: 0 auto;
  }

  .partBox1 {
    width: 100%;
    margin: 0 auto;
    flex-wrap: wrap;
  }

  .partItem {
    margin-left: 2%;
    height: 45px;
    display: flex;
    justify-content: center;
    align-items: center;
    border: 1px solid #EEEEEE;
    margin-top: 20px;
  }

  .width10 {
    width: 12.5%;
  }

  .width20 {
    width: 8%;
  }

  .partItem :hover {
    cursor: pointer
  }

  .partItem-disabled,
  .partItem-disabled:hover {
    cursor: not-allowed !important;
    opacity: 0.75;
  }

  .active {
    border: 1px solid #13CE66 !important;
    color: #13CE66;
  }

  .hint-icon {
    margin-left: 4px;
    color: #909399;
    font-size: 14px;
    cursor: help;
    vertical-align: middle;
  }
</style>

<style scoped lang="scss">
  @import '~@/components/DevicePortControl/port-control.scss';
</style>

<style lang="scss">
  .work-params-note {
    color: #909399;
    font-size: 12px;
    line-height: 1.6;
  }
</style>
