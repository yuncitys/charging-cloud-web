<template>
  <div class="app-container">
    <div class="filter-container">
      <el-input
        v-model="deviceQuery.deviceCode"
        style="width: 200px;margin-right: 20px;"
        class="filter-item"
        placeholder="请输入设备号"
        clearable
        @keyup.enter.native="handleDeviceFilter"
        @clear="handleDeviceFilter"
      />
      <el-select
        v-model="deviceQuery.deviceStatus"
        style="width: 160px;margin-right: 20px;"
        class="filter-item"
        placeholder="在线状态"
        clearable
        @change="handleDeviceFilter"
      >
        <el-option label="在线" :value="1" />
        <el-option label="离线" :value="0" />
      </el-select>
      <el-button type="primary" icon="el-icon-search" class="filter-item" @click="handleDeviceFilter">查询</el-button>
      <el-button
        v-if="canSend"
        type="primary"
        icon="el-icon-upload"
        class="filter-item"
        :disabled="selectedDevices.length === 0"
        @click="openSendDrawer()"
      >下发升级</el-button>

      <el-table
        v-loading="deviceLoading"
        :data="deviceList"
        :header-cell-style="headerCellStyle"
        fit
        highlight-current-row
        style="width: 100%;margin-top: 15px;"
        @selection-change="onDeviceSelectionChange"
      >
        <el-table-column type="selection" width="50" align="center" :selectable="canSelectDevice" />
        <el-table-column prop="deviceCode" label="设备号" align="center" min-width="140" />
        <el-table-column prop="networkName" label="站点" align="center" min-width="140" :show-overflow-tooltip="true" />
        <el-table-column label="在线状态" align="center" width="100">
          <template slot-scope="scope">
            <el-tag size="mini" :type="Number(scope.row.deviceStatus) === 1 ? 'success' : 'info'">
              {{ Number(scope.row.deviceStatus) === 1 ? '在线' : '离线' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="deviceVersion" label="当前版本" align="center" min-width="110" />
        <el-table-column label="交直流" align="center" width="90">
          <template slot-scope="scope">
            {{ pileTypeLabel(scope.row.deviceType) }}
          </template>
        </el-table-column>
        <el-table-column prop="devicePower" label="功率" align="center" width="80" />
        <el-table-column label="充电中" align="center" width="80">
          <template slot-scope="scope">
            {{ Number(scope.row.charging) === 1 ? '是' : '否' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="180" fixed="right">
          <template slot-scope="scope">
            <el-button
              v-if="canSend"
              size="mini"
              type="primary"
              :disabled="Number(scope.row.deviceStatus) !== 1"
              @click="openSendDrawer(scope.row)"
            >升级</el-button>
            <el-button
              v-if="canRecord"
              size="mini"
              @click="openRecordDrawer(scope.row)"
            >下发记录</el-button>
          </template>
        </el-table-column>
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
          style="margin-bottom: 16px;"
        />
        <el-form :model="sendForm" label-width="120px">
          <el-form-item label="设备">
            <span>{{ sendForm.deviceCodes.join('、') }}</span>
          </el-form-item>
          <el-form-item label="FTP 地址">
            <span>{{ profile.ftpHost || '-' }}:{{ profile.ftpPort || 21 }}</span>
          </el-form-item>
          <el-form-item label="FTP 用户名">
            <span>{{ profile.ftpUsername || '-' }}</span>
          </el-form-item>
          <el-form-item label="FTP 密码">
            <span>{{ profile.passwordSet ? '已配置' : '未配置' }}</span>
          </el-form-item>
          <el-form-item v-if="!isBatchSend" label="桩型号">
            <el-select v-model="sendForm.deviceType" placeholder="自动推断" clearable style="width: 100%;">
              <el-option v-for="item in pileTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item v-if="!isBatchSend" label="桩功率">
            <el-input-number v-model="sendForm.devicePower" :min="0" :max="65535" controls-position="right" />
          </el-form-item>
          <el-form-item v-else label="桩型号/功率">
            <span>批量下发时按各桩自动推断</span>
          </el-form-item>
          <el-form-item label="文件路径">
            <el-input v-model="sendForm.filePath" maxlength="32" />
            <div style="color: #999;font-size: 12px;">剩余 {{ pathRemain }} 字节</div>
          </el-form-item>
          <el-form-item label="执行方式">
            <el-radio-group v-model="sendForm.exeType">
              <el-radio :label="2">空闲执行</el-radio>
              <el-radio :label="1">立即执行</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="下载超时">
            <el-input-number v-model="sendForm.timeout" :min="1" :max="255" controls-position="right" />
            <span style="margin-left: 8px;color: #999;">分钟</span>
          </el-form-item>
        </el-form>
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
      <div class="ykc-remote-update-drawer__body">
        <div class="filter-container">
          <el-select
            v-model="recordQuery.sendStatus"
            style="width: 180px;margin-right: 20px;"
            class="filter-item"
            placeholder="下发状态"
            clearable
            @change="handleRecordFilter"
          >
            <el-option v-for="item in sendStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
          <el-button type="primary" icon="el-icon-search" class="filter-item" @click="handleRecordFilter">查询</el-button>
        </div>
        <el-table
          v-loading="recordLoading"
          :data="recordList"
          :header-cell-style="headerCellStyle"
          fit
          highlight-current-row
          style="width: 100%;margin-top: 15px;"
        >
          <el-table-column prop="filePath" label="文件路径" align="center" min-width="140" :show-overflow-tooltip="true" />
          <el-table-column label="执行方式" align="center" width="100">
            <template slot-scope="scope">
              {{ Number(scope.row.exeType) === 1 ? '立即执行' : '空闲执行' }}
            </template>
          </el-table-column>
          <el-table-column label="下发结果" align="center" width="120">
            <template slot-scope="scope">
              <el-tag size="mini" :type="sendStatusTag[scope.row.sendStatus] || 'info'">
                {{ scope.row.sendStatusLabel || scope.row.sendStatus }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="0x93 状态" align="center" min-width="120">
            <template slot-scope="scope">
              {{ scope.row.updateStateLabel || scope.row.updateState || '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="failReason" label="失败原因" align="center" min-width="120" :show-overflow-tooltip="true" />
          <el-table-column prop="createUser" label="操作人" align="center" width="90" />
          <el-table-column prop="sendTime" label="下发时间" align="center" min-width="160" />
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
      <div class="ykc-remote-update-drawer__body">
        <el-form v-if="recordDetail" label-width="120px">
          <el-form-item label="设备号">{{ recordDetail.deviceCode }}</el-form-item>
          <el-form-item label="FTP 地址">{{ recordDetail.ftpHost }}:{{ recordDetail.ftpPort }}</el-form-item>
          <el-form-item label="用户名">{{ recordDetail.ftpUsername }}</el-form-item>
          <el-form-item label="密码">{{ recordDetail.ftpPasswordMask || '******' }}</el-form-item>
          <el-form-item label="文件路径">{{ recordDetail.filePath }}</el-form-item>
          <el-form-item label="执行方式">{{ Number(recordDetail.exeType) === 1 ? '立即执行' : '空闲执行' }}</el-form-item>
          <el-form-item label="下载超时">{{ recordDetail.downloadTimeout || '-' }} 分钟</el-form-item>
          <el-form-item label="下发结果">{{ recordDetail.sendStatusLabel }}</el-form-item>
          <el-form-item label="0x93 状态">{{ recordDetail.updateStateLabel || '-' }}</el-form-item>
          <el-form-item label="失败原因">{{ recordDetail.failReason || '-' }}</el-form-item>
          <el-form-item label="下发时间">{{ recordDetail.sendTime || '-' }}</el-form-item>
          <el-form-item label="应答时间">{{ recordDetail.ackTime || '-' }}</el-form-item>
        </el-form>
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
      headerCellStyle: { background: '#f2f2f2', color: '#333' },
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
      recordQuery: {
        page: 1,
        limit: 10,
        deviceCode: '',
        sendStatus: ''
      },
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
  background: #fff;
}
.ykc-remote-update-drawer__footer {
  flex-shrink: 0;
  padding: 12px 24px;
  border-top: 1px solid #ebeef5;
  text-align: right;
  background: #fff;
}
</style>
