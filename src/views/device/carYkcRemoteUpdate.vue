<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="设备号">
          <el-input v-model.trim="deviceQuery.deviceCode" style="width: 180px" placeholder="请输入设备号" clearable @keyup.enter.native="handleDeviceFilter" @clear="handleDeviceFilter" />
        </el-form-item>
        <el-form-item label="在线状态">
          <el-select v-model="deviceQuery.deviceStatus" style="width: 130px" placeholder="全部" clearable @change="handleDeviceFilter">
            <el-option label="在线" :value="1" />
            <el-option label="离线" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleDeviceFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetDeviceFilter">重置</el-button>
          <el-button
            v-if="canSend"
            type="primary"
            icon="el-icon-upload"
            :disabled="selectedDevices.length === 0"
            @click="openSendDrawer()"
          >下发升级</el-button>
        </el-form-item>
      </el-form>

      <el-table
        v-loading="deviceLoading"
        :data="deviceList"
        element-loading-text="加载中..."
        fit
        highlight-current-row
        style="width: 100%;"
        @selection-change="onDeviceSelectionChange"
      >
        <el-table-column type="selection" width="50" align="center" :selectable="canSelectDevice" />
        <el-table-column label="设备 / 站点" min-width="210">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.deviceCode || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>站点</em>{{ scope.row.networkName || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="在线 / 版本" width="170">
          <template slot-scope="scope">
            <div :class="['cell-normal', Number(scope.row.deviceStatus) === 1 ? '' : 'text-danger']">
              {{ Number(scope.row.deviceStatus) === 1 ? '在线' : '离线' }}
            </div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>版本</em>{{ scope.row.deviceVersion || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="类型 / 功率" width="150">
          <template slot-scope="scope">
            <div class="cell-meta">
              <span class="cell-meta__item"><em>类型</em>{{ pileTypeLabel(scope.row.deviceType) }}</span>
              <span class="cell-meta__item"><em>功率</em>{{ scope.row.devicePower == null || scope.row.devicePower === '' ? '-' : scope.row.devicePower }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="充电中" align="center" width="90">
          <template slot-scope="scope">
            <span class="cell-normal">{{ Number(scope.row.charging) === 1 ? '是' : '否' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="right" width="180" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button
                v-if="canSend"
                size="mini"
                type="primary"
                :disabled="Number(scope.row.deviceStatus) !== 1"
                @click="openSendDrawer(scope.row)"
              >升级</el-button>
              <el-button v-if="canRecord" size="mini" @click="openRecordDrawer(scope.row)">下发记录</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无设备</p>
          </div>
        </template>
      </el-table>
      <div class="pagination-container">
        <el-pagination
          :current-page="deviceQuery.page"
          :page-sizes="[10, 20, 30, 50]"
          :page-size="deviceQuery.limit"
          :total="deviceTotal"
          background
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleDeviceSizeChange"
          @current-change="handleDeviceCurrentChange"
        />
      </div>
    </div>

    <el-drawer
      title="下发远程升级"
      :visible.sync="sendVisible"
      direction="rtl"
      size="720px"
      :wrapper-closable="false"
      append-to-body
      custom-class="ykc-remote-update-drawer"
    >
      <div class="ykc-remote-update-drawer__body">
        <el-alert
          v-if="!profile.passwordSet"
          title="尚未在 Nacos 配置 FTP 密码，无法下发。请检查 system-config.yaml。"
          type="warning"
          :closable="false"
          show-icon
          class="ykc-drawer-alert"
        />

        <section class="ykc-drawer-section">
          <div class="ykc-drawer-section__head">
            <div class="ykc-drawer-section__title">下发设备</div>
            <div class="ykc-drawer-section__extra">共 {{ sendDevices.length }} 台</div>
          </div>
          <div class="ykc-device-list">
            <div v-for="item in sendDevices" :key="item.deviceCode" class="ykc-device-chip">
              <div class="ykc-device-chip__code">{{ item.deviceCode }}</div>
              <div class="ykc-device-chip__meta">
                {{ disp(item.networkName) }}
                {{ pileTypeLabel(item.deviceType) }}
                {{ item.devicePower == null || item.devicePower === '' ? '-' : item.devicePower }}
              </div>
            </div>
          </div>
          <div v-if="isBatchSend" class="ykc-drawer-hint">批量下发时，桩型号和功率按各桩自动推断。</div>
        </section>

        <section class="ykc-drawer-section">
          <div class="ykc-drawer-section__head">
            <div class="ykc-drawer-section__title">FTP 配置</div>
            <div class="ykc-drawer-section__extra">来自 Nacos，页面只读</div>
          </div>
          <div class="ykc-kv-grid ykc-kv-grid--3">
            <div class="ykc-kv">
              <div class="ykc-kv__label">地址</div>
              <div class="ykc-kv__value">{{ profile.ftpHost || '-' }}:{{ profile.ftpPort || 21 }}</div>
            </div>
            <div class="ykc-kv">
              <div class="ykc-kv__label">用户名</div>
              <div class="ykc-kv__value">{{ profile.ftpUsername || '-' }}</div>
            </div>
            <div class="ykc-kv">
              <div class="ykc-kv__label">密码</div>
              <div class="ykc-kv__value">{{ profile.passwordSet ? '已配置' : '未配置' }}</div>
            </div>
          </div>
        </section>

        <section class="ykc-drawer-section">
          <div class="ykc-drawer-section__head">
            <div class="ykc-drawer-section__title">升级参数</div>
          </div>
          <el-form :model="sendForm" label-width="88px" class="ykc-send-form">
            <el-row :gutter="16">
              <el-col v-if="!isBatchSend" :span="12">
                <el-form-item label="桩型号">
                  <el-select v-model="sendForm.deviceType" placeholder="自动推断" clearable style="width: 100%;">
                    <el-option v-for="item in pileTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col v-if="!isBatchSend" :span="12">
                <el-form-item label="桩功率">
                  <el-input-number
                    v-model="sendForm.devicePower"
                    :min="0"
                    :max="65535"
                    controls-position="right"
                    style="width: 100%;"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="24">
                <el-form-item label="文件路径">
                  <el-input v-model="sendForm.filePath" maxlength="32" />
                  <div class="ykc-form-tip">仅支持 ASCII，剩余 {{ pathRemain }} 字节</div>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="执行方式">
                  <el-radio-group v-model="sendForm.exeType">
                    <el-radio :label="2">空闲执行</el-radio>
                    <el-radio :label="1">立即执行</el-radio>
                  </el-radio-group>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="下载超时">
                  <el-input-number
                    v-model="sendForm.timeout"
                    :min="1"
                    :max="255"
                    controls-position="right"
                    style="width: 140px;"
                  />
                  <span class="ykc-form-unit">分钟</span>
                </el-form-item>
              </el-col>
            </el-row>
          </el-form>
        </section>
      </div>
      <div class="ykc-remote-update-drawer__footer">
        <el-button @click="sendVisible = false">取消</el-button>
        <el-button type="primary" :loading="sendLoading" :disabled="!profile.passwordSet" @click="onSend">确认下发</el-button>
      </div>
    </el-drawer>

    <el-drawer
      :title="recordDrawerTitle"
      :visible.sync="recordVisible"
      direction="rtl"
      size="880px"
      append-to-body
      custom-class="ykc-remote-update-drawer"
    >
      <div class="ykc-remote-update-drawer__body ykc-remote-update-drawer__body--table">
        <div v-if="recordDevice" class="ykc-record-hero">
          <div>
            <div class="ykc-record-hero__code">{{ recordDevice.deviceCode }}</div>
            <div class="ykc-record-hero__meta">
              {{ disp(recordDevice.networkName) }}
              {{ pileTypeLabel(recordDevice.deviceType) }}
              {{ disp(recordDevice.deviceVersion) }}
            </div>
          </div>
          <span :class="['cell-normal', Number(recordDevice.deviceStatus) === 1 ? '' : 'text-danger']">
            {{ Number(recordDevice.deviceStatus) === 1 ? '在线' : '离线' }}
          </span>
        </div>

        <div class="ykc-record-toolbar">
          <el-select
            v-model="recordQuery.sendStatus"
            style="width: 180px;"
            placeholder="下发状态"
            clearable
            @change="handleRecordFilter"
          >
            <el-option v-for="item in sendStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
          <el-button type="primary" icon="el-icon-search" @click="handleRecordFilter">查询</el-button>
        </div>

        <el-table
          v-loading="recordLoading"
          :data="recordList"
          fit
          highlight-current-row
          size="small"
          style="width: 100%;"
        >
          <el-table-column prop="filePath" label="文件路径" align="center" min-width="140" :show-overflow-tooltip="true" />
          <el-table-column label="执行方式" align="center" width="90">
            <template slot-scope="scope">
              {{ Number(scope.row.exeType) === 1 ? '立即执行' : '空闲执行' }}
            </template>
          </el-table-column>
          <el-table-column label="下发结果" align="center" min-width="120">
            <template slot-scope="scope">
              <span class="cell-normal">{{ scope.row.sendStatusLabel || scope.row.sendStatus }}</span>
              <div class="ykc-table-sub">{{ scope.row.updateStateLabel || scope.row.updateState || '待应答' }}</div>
            </template>
          </el-table-column>
          <el-table-column prop="failReason" label="失败原因" align="center" min-width="110" :show-overflow-tooltip="true">
            <template slot-scope="scope">
              {{ disp(scope.row.failReason) }}
            </template>
          </el-table-column>
          <el-table-column prop="createUser" label="操作人" align="center" width="90" />
          <el-table-column prop="sendTime" label="下发时间" align="center" min-width="150" />
          <el-table-column label="操作" align="center" width="80" fixed="right">
            <template slot-scope="scope">
              <el-button size="mini" @click="openRecordInfo(scope.row)">详情</el-button>
            </template>
          </el-table-column>
        </el-table>
        <div class="pagination-container">
          <el-pagination
            :current-page="recordQuery.page"
            :page-sizes="[10, 20, 30, 50]"
            :page-size="recordQuery.limit"
            :total="recordTotal"
            background
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="handleRecordSizeChange"
            @current-change="handleRecordCurrentChange"
          />
        </div>
      </div>
    </el-drawer>

    <el-drawer
      title="升级记录详情"
      :visible.sync="recordDetailVisible"
      direction="rtl"
      size="720px"
      append-to-body
      custom-class="ykc-remote-update-drawer"
    >
      <div v-if="recordDetail" class="ykc-remote-update-drawer__body">
        <div class="ykc-record-hero">
          <div>
            <div class="ykc-record-hero__code">{{ recordDetail.deviceCode }}</div>
            <div class="ykc-record-hero__meta">
              {{ disp(recordDetail.createUser) }}
              {{ disp(recordDetail.sendTime) }}
            </div>
          </div>
          <span class="cell-normal">{{ recordDetail.sendStatusLabel || recordDetail.sendStatus }}</span>
        </div>

        <section class="ykc-drawer-section">
          <div class="ykc-drawer-section__head">
            <div class="ykc-drawer-section__title">升级结果</div>
          </div>
          <div class="ykc-kv-grid">
            <div class="ykc-kv">
              <div class="ykc-kv__label">下发结果</div>
              <div class="ykc-kv__value">{{ disp(recordDetail.sendStatusLabel) }}</div>
            </div>
            <div class="ykc-kv">
              <div class="ykc-kv__label">0x93 状态</div>
              <div class="ykc-kv__value">{{ disp(recordDetail.updateStateLabel) }}</div>
            </div>
            <div class="ykc-kv ykc-kv--full">
              <div class="ykc-kv__label">失败原因</div>
              <div class="ykc-kv__value">{{ disp(recordDetail.failReason) }}</div>
            </div>
          </div>
        </section>

        <section class="ykc-drawer-section">
          <div class="ykc-drawer-section__head">
            <div class="ykc-drawer-section__title">下发参数</div>
          </div>
          <div class="ykc-kv-grid">
            <div class="ykc-kv">
              <div class="ykc-kv__label">桩型号</div>
              <div class="ykc-kv__value">{{ pileTypeLabel(recordDetail.deviceType) }}</div>
            </div>
            <div class="ykc-kv">
              <div class="ykc-kv__label">桩功率</div>
              <div class="ykc-kv__value">{{ disp(recordDetail.devicePower) }}</div>
            </div>
            <div class="ykc-kv">
              <div class="ykc-kv__label">执行方式</div>
              <div class="ykc-kv__value">{{ Number(recordDetail.exeType) === 1 ? '立即执行' : '空闲执行' }}</div>
            </div>
            <div class="ykc-kv">
              <div class="ykc-kv__label">下载超时</div>
              <div class="ykc-kv__value">{{ recordDetail.downloadTimeout || '-' }} 分钟</div>
            </div>
            <div class="ykc-kv ykc-kv--full">
              <div class="ykc-kv__label">文件路径</div>
              <div class="ykc-kv__value">{{ disp(recordDetail.filePath) }}</div>
            </div>
          </div>
        </section>

        <section class="ykc-drawer-section">
          <div class="ykc-drawer-section__head">
            <div class="ykc-drawer-section__title">FTP 快照</div>
          </div>
          <div class="ykc-kv-grid ykc-kv-grid--3">
            <div class="ykc-kv">
              <div class="ykc-kv__label">地址</div>
              <div class="ykc-kv__value">{{ disp(recordDetail.ftpHost) }}:{{ recordDetail.ftpPort || 21 }}</div>
            </div>
            <div class="ykc-kv">
              <div class="ykc-kv__label">用户名</div>
              <div class="ykc-kv__value">{{ disp(recordDetail.ftpUsername) }}</div>
            </div>
            <div class="ykc-kv">
              <div class="ykc-kv__label">密码</div>
              <div class="ykc-kv__value">{{ recordDetail.ftpPasswordMask || '******' }}</div>
            </div>
          </div>
        </section>

        <section class="ykc-drawer-section">
          <div class="ykc-drawer-section__head">
            <div class="ykc-drawer-section__title">时间</div>
          </div>
          <div class="ykc-kv-grid">
            <div class="ykc-kv">
              <div class="ykc-kv__label">下发时间</div>
              <div class="ykc-kv__value">{{ disp(recordDetail.sendTime) }}</div>
            </div>
            <div class="ykc-kv">
              <div class="ykc-kv__label">应答时间</div>
              <div class="ykc-kv__value">{{ disp(recordDetail.ackTime) }}</div>
            </div>
          </div>
        </section>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import { getProfile, devicePage, sendUpdate, recordPage, recordInfo } from '@/api/device/ykcRemoteUpdate'
import {
  YKC_REMOTE_UPDATE_PERMS,
  PILE_TYPE_OPTIONS,
  SEND_STATUS_OPTIONS,
  SEND_STATUS_TAG,
  FTP_LIMITS,
  asciiBytes,
  isAscii
} from './ykcRemoteUpdateConstants'

export default {
  name: 'CarYkcRemoteUpdate',
  data() {
    return {
      pileTypeOptions: PILE_TYPE_OPTIONS,
      sendStatusOptions: SEND_STATUS_OPTIONS,
      sendStatusTag: SEND_STATUS_TAG,
      profile: {
        ftpHost: '',
        ftpPort: 21,
        ftpUsername: '',
        passwordSet: false,
        defaultPath: '',
        defaultTimeout: 60
      },
      deviceQuery: {
        page: 1,
        limit: 10,
        deviceCode: '',
        deviceStatus: undefined
      },
      deviceList: [],
      deviceTotal: 0,
      deviceLoading: false,
      selectedDevices: [],
      sendDevices: [],
      recordQuery: {
        page: 1,
        limit: 10,
        deviceCode: '',
        sendStatus: ''
      },
      recordDevice: null,
      recordList: [],
      recordTotal: 0,
      recordLoading: false,
      sendVisible: false,
      sendLoading: false,
      sendForm: this.emptySendForm(),
      recordVisible: false,
      recordDetailVisible: false,
      recordDetail: null
    }
  },
  computed: {
    canSend() {
      return this.btnAuthen.permsVerifAuthention(YKC_REMOTE_UPDATE_PERMS.send)
    },
    canRecord() {
      return this.btnAuthen.permsVerifAuthention(YKC_REMOTE_UPDATE_PERMS.record)
    },
    isBatchSend() {
      return this.sendForm.deviceCodes && this.sendForm.deviceCodes.length > 1
    },
    pathRemain() {
      return FTP_LIMITS.path - asciiBytes(this.sendForm.filePath)
    },
    recordDrawerTitle() {
      return this.recordQuery.deviceCode
        ? '下发记录 - ' + this.recordQuery.deviceCode
        : '下发记录'
    }
  },
  created() {
    if (this.$route.query.deviceCode) {
      this.deviceQuery.deviceCode = this.$route.query.deviceCode
    }
    this.loadProfile()
    this.loadDevices()
  },
  methods: {
    emptySendForm() {
      return {
        deviceCodes: [],
        deviceType: undefined,
        devicePower: undefined,
        filePath: '',
        exeType: 2,
        timeout: 60
      }
    },
    disp(value) {
      return value === null || value === undefined || value === '' ? '-' : value
    },
    pileTypeLabel(type) {
      if (Number(type) === 1) return '直流'
      if (Number(type) === 2) return '交流'
      return '-'
    },
    canSelectDevice(row) {
      return Number(row.deviceStatus) === 1
    },
    loadProfile() {
      getProfile().then(res => {
        if (res.code === 200 && res.data) {
          this.profile = Object.assign({}, this.profile, res.data)
        } else if (res.msg) {
          this.$message.error(res.msg)
        }
      })
    },
    loadDevices() {
      this.deviceLoading = true
      devicePage(this.deviceQuery).then(res => {
        if (res.code === 200) {
          this.deviceList = res.data || []
          this.deviceTotal = res.count || 0
        } else {
          this.$message.error(res.msg)
        }
      }).finally(() => {
        this.deviceLoading = false
      })
    },
    handleDeviceFilter() {
      this.deviceQuery.page = 1
      this.loadDevices()
    },
    resetDeviceFilter() {
      this.deviceQuery.deviceCode = ''
      this.deviceQuery.deviceStatus = undefined
      this.deviceQuery.page = 1
      this.loadDevices()
    },
    handleDeviceSizeChange(limit) {
      this.deviceQuery.limit = limit
      this.loadDevices()
    },
    handleDeviceCurrentChange(page) {
      this.deviceQuery.page = page
      this.loadDevices()
    },
    onDeviceSelectionChange(rows) {
      this.selectedDevices = rows || []
    },
    loadRecords() {
      if (!this.recordQuery.deviceCode) {
        return
      }
      this.recordLoading = true
      recordPage(this.recordQuery).then(res => {
        if (res.code === 200) {
          this.recordList = res.data || []
          this.recordTotal = res.count || 0
        } else {
          this.$message.error(res.msg)
        }
      }).finally(() => {
        this.recordLoading = false
      })
    },
    handleRecordFilter() {
      this.recordQuery.page = 1
      this.loadRecords()
    },
    handleRecordSizeChange(limit) {
      this.recordQuery.limit = limit
      this.loadRecords()
    },
    handleRecordCurrentChange(page) {
      this.recordQuery.page = page
      this.loadRecords()
    },
    openSendDrawer(row) {
      const devices = row ? [row] : this.selectedDevices
      if (!devices.length) {
        this.$message.error('请选择在线设备')
        return
      }
      const first = devices[0]
      this.sendDevices = devices.slice()
      this.sendForm = this.emptySendForm()
      this.sendForm.deviceCodes = devices.map(item => item.deviceCode)
      if (devices.length === 1) {
        this.sendForm.deviceType = first.deviceType
        this.sendForm.devicePower = first.devicePower
      }
      this.sendForm.filePath = this.profile.defaultPath
      this.sendForm.timeout = this.profile.defaultTimeout || 60
      this.sendForm.exeType = 2
      this.sendVisible = true
    },
    onSend() {
      if (!isAscii(this.sendForm.filePath)) {
        this.$message.error('文件路径仅支持 ASCII 字符')
        return
      }
      if (asciiBytes(this.sendForm.filePath) > FTP_LIMITS.path) {
        this.$message.error('文件路径超过 32 字节')
        return
      }
      const payload = {
        deviceCodes: this.sendForm.deviceCodes,
        filePath: this.sendForm.filePath,
        exeType: this.sendForm.exeType,
        timeout: this.sendForm.timeout
      }
      if (!this.isBatchSend) {
        payload.deviceType = this.sendForm.deviceType
        payload.devicePower = this.sendForm.devicePower
      }
      const submit = () => {
        this.sendLoading = true
        sendUpdate(payload).then(res => {
          if (res.code === 200) {
            const items = res.data || []
            const failed = items.filter(item => !item.success)
            if (failed.length) {
              this.$message.warning(failed.map(item => item.deviceCode + '：' + item.msg).join('；'))
            } else {
              this.$message.success(res.msg || '下发成功')
            }
            this.sendVisible = false
            if (this.recordVisible && this.sendForm.deviceCodes.indexOf(this.recordQuery.deviceCode) !== -1) {
              this.loadRecords()
            }
          } else {
            this.$message.error(res.msg)
          }
        }).finally(() => {
          this.sendLoading = false
        })
      }
      if (Number(this.sendForm.exeType) === 1) {
        this.$confirm('立即执行可能中断当前业务，确认下发？', '提示', { type: 'warning' }).then(submit).catch(() => {})
        return
      }
      submit()
    },
    openRecordDrawer(row) {
      this.recordDevice = row
      this.recordQuery = {
        page: 1,
        limit: 10,
        deviceCode: row.deviceCode,
        sendStatus: ''
      }
      this.recordVisible = true
      this.loadRecords()
    },
    openRecordInfo(row) {
      recordInfo(row.id).then(res => {
        if (res.code === 200) {
          this.recordDetail = res.data
          this.recordDetailVisible = true
        } else {
          this.$message.error(res.msg)
        }
      })
    }
  }
}
</script>

<style lang="scss">
.ykc-remote-update-drawer .el-drawer__body {
  display: flex;
  flex-direction: column;
  padding: 0;
  height: 100%;
  overflow: hidden;
  background: #f5f7fa;
}
.ykc-remote-update-drawer .el-drawer__header {
  margin-bottom: 0;
  padding: 16px 24px;
  border-bottom: 1px solid #ebeef5;
  background: #fff;
  flex-shrink: 0;
}
</style>

<style lang="scss" scoped>
.ykc-remote-update-drawer__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 20px 20px;
  background: #f5f7fa;
}
.ykc-remote-update-drawer__body--table {
  display: flex;
  flex-direction: column;
}
.ykc-remote-update-drawer__footer {
  flex-shrink: 0;
  padding: 12px 24px;
  border-top: 1px solid #ebeef5;
  text-align: right;
  background: #fff;
}
.ykc-drawer-alert {
  margin-bottom: 12px;
}
.ykc-drawer-section {
  margin-bottom: 12px;
  padding: 14px 16px 6px;
  background: #fff;
  border: 1px solid #ebeef5;
}
.ykc-drawer-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.ykc-drawer-section__title {
  padding-left: 8px;
  border-left: 3px solid #07b161;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  line-height: 1;
}
.ykc-drawer-section__extra {
  font-size: 12px;
  color: #909399;
}
.ykc-device-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 10px;
}
.ykc-device-chip {
  padding: 10px 12px;
  background: #f7f9fc;
  border: 1px solid #ebeef5;
}
.ykc-device-chip__code {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}
.ykc-device-chip__meta,
.ykc-record-hero__meta,
.ykc-drawer-hint,
.ykc-form-tip,
.ykc-table-sub {
  font-size: 12px;
  color: #909399;
}
.ykc-device-chip__meta,
.ykc-record-hero__meta {
  margin-top: 4px;
}
.ykc-device-chip__dot {
  display: inline-block;
  width: 3px;
  height: 3px;
  margin: 0 6px 2px;
  border-radius: 50%;
  background: #c0c4cc;
}
.ykc-drawer-hint {
  margin-bottom: 8px;
}
.ykc-kv-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 10px;
}
.ykc-kv-grid--3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.ykc-kv {
  min-height: 58px;
  padding: 10px 12px;
  background: #f7f9fc;
  border: 1px solid #ebeef5;
}
.ykc-kv--full {
  grid-column: 1 / -1;
}
.ykc-kv__label {
  margin-bottom: 6px;
  font-size: 12px;
  color: #909399;
}
.ykc-kv__value {
  font-size: 13px;
  color: #303133;
  word-break: break-all;
}
.ykc-send-form {
  margin-bottom: 4px;
}
.ykc-form-tip {
  margin-top: 4px;
  line-height: 18px;
}
.ykc-form-unit {
  margin-left: 8px;
  color: #909399;
}
.ykc-record-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  padding: 14px 16px;
  background: #fff;
  border: 1px solid #ebeef5;
}
.ykc-record-hero__code {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}
.ykc-record-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
  padding: 12px 16px;
  background: #fff;
  border: 1px solid #ebeef5;
}
.ykc-table-sub {
  margin-top: 4px;
}
</style>
