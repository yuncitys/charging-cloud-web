<template>
  <div class="app-container simulator-overview">
    <div class="simulator-overview__header">
      <div>
        <h3 class="simulator-overview__title">模拟设备总览</h3>
        <div class="simulator-overview__hint">
          汇总虚拟桩连接/充电/故障状态，支持批量连接与断开；点击“进入模拟器”可打开单设备控制台。
        </div>
      </div>
      <div class="simulator-overview__actions">
        <el-button size="mini" icon="el-icon-back" @click="$router.back()">返回</el-button>
        <el-button size="mini" icon="el-icon-refresh" :loading="refreshing" @click="refreshAll">刷新</el-button>
      </div>
    </div>

    <el-alert
      v-if="!simulatorEnabled"
      class="simulator-overview__alert"
      type="error"
      :closable="false"
      show-icon
      :title="'模拟器当前不可用：' + (simulatorDisabledReason || '服务端未启用模拟桩')"
    />
    <el-alert
      v-if="batchErrors.length"
      class="simulator-overview__alert"
      type="warning"
      show-icon
      title="批量操作存在失败项"
      @close="batchErrors = []"
    >
      <div v-for="(err, idx) in batchErrors" :key="idx">{{ err }}</div>
    </el-alert>

    <div class="simulator-overview__summary">
      <div
        v-for="card in summaryCards"
        :key="card.key"
        class="summary-card"
        :class="'summary-card--' + card.type"
      >
        <div class="summary-card__icon"><i :class="card.icon" /></div>
        <div class="summary-card__body">
          <span>{{ card.label }}</span>
          <b>{{ card.value }}</b>
        </div>
      </div>
    </div>

    <el-card shadow="never">
      <div class="simulator-overview__toolbar">
        <el-input
          v-model="listQuery.deviceCode"
          size="mini"
          clearable
          placeholder="设备号"
          style="width: 190px"
          @keyup.enter.native="handleSearch"
          @clear="handleSearch"
        />
        <el-select v-model="statusFilter" size="mini" style="width: 130px">
          <el-option label="全部状态" value="all" />
          <el-option label="已连接" value="connected" />
          <el-option label="充电中" value="charging" />
          <el-option label="故障" value="fault" />
          <el-option label="自动重连中" value="reconnecting" />
          <el-option label="未连接" value="offline" />
        </el-select>
        <el-button size="mini" type="primary" icon="el-icon-search" @click="handleSearch">查询</el-button>
        <div class="simulator-overview__batch">
          <el-button
            size="mini"
            type="success"
            :loading="batchLoading"
            :disabled="!connectTargets.length || !simulatorEnabled"
            @click="batchConnect"
          >
            批量连接（{{ connectTargets.length }}）
          </el-button>
          <el-button
            size="mini"
            type="danger"
            plain
            :loading="batchLoading"
            :disabled="!disconnectTargets.length"
            @click="batchDisconnect"
          >
            批量断开（{{ disconnectTargets.length }}）
          </el-button>
          <span v-if="selectedKeys.length" class="simulator-overview__selected">
            已选 {{ selectedKeys.length }} 台
          </span>
          <span v-if="batchProgress" class="simulator-overview__progress">{{ batchProgress }}</span>
        </div>
      </div>

      <el-table
        ref="deviceTable"
        v-loading="loading"
        :data="filteredRows"
        row-key="deviceCode"
        border
        size="small"
        :row-class-name="rowClassName"
        style="width: 100%"
        @selection-change="onSelectionChange"
      >
        <el-table-column type="selection" width="48" align="center" reserve-selection />
        <el-table-column label="设备号" min-width="170">
          <template slot-scope="scope">
            <div class="simulator-overview__device-code">{{ scope.row.deviceCode }}</div>
            <div class="simulator-overview__device-name">{{ scope.row.deviceName || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="deviceTypeName" label="设备类型" min-width="110" />
        <el-table-column label="连接状态" width="120" align="center">
          <template slot-scope="scope">
            <el-tag :type="stateTagType(scope.row)" size="mini">
              {{ stateLabel(scope.row) }}
            </el-tag>
            <div v-if="scope.row.reconnecting && scope.row.reconnectMaxAttempts" class="simulator-overview__sub">
              第 {{ scope.row.reconnectAttempt }}/{{ scope.row.reconnectMaxAttempts }} 次
            </div>
          </template>
        </el-table-column>
        <el-table-column label="枪口/充电汇总" min-width="150">
          <template slot-scope="scope">
            <div>枪数：{{ scope.row.gunCount || 0 }}</div>
            <div v-if="scope.row.chargingCount" class="simulator-overview__charging">
              充电中：{{ formatPorts(scope.row.chargingPorts) }}
            </div>
            <span v-else class="simulator-overview__sub">未在充电</span>
          </template>
        </el-table-column>
        <el-table-column label="故障汇总" min-width="170">
          <template slot-scope="scope">
            <template v-if="scope.row.faultCount">
              <el-tag
                v-for="(fault, idx) in scope.row.faults"
                :key="idx"
                type="danger"
                size="mini"
                style="margin: 0 4px 4px 0"
              >
                枪{{ fault.gunNumber }} {{ fault.faultHex && fault.faultHex !== '0000' ? fault.faultHex : '故障' }}
              </el-tag>
            </template>
            <span v-else class="simulator-overview__sub">无故障</span>
          </template>
        </el-table-column>
        <el-table-column label="最近错误" min-width="160">
          <template slot-scope="scope">
            <el-tooltip v-if="scope.row.lastError" :content="scope.row.lastError" placement="top">
              <span class="simulator-overview__error">{{ scope.row.lastError }}</span>
            </el-tooltip>
            <span v-else class="simulator-overview__sub">-</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="210" align="center" fixed="right">
          <template slot-scope="scope">
            <el-button
              size="mini"
              type="primary"
              @click="goSimulator(scope.row)"
            >
              进入模拟器
            </el-button>
            <el-button
              v-if="scope.row.connected || scope.row.reconnecting || scope.row.session"
              size="mini"
              type="danger"
              :loading="!!rowLoadingMap[scope.row.deviceCode]"
              @click="disconnectRow(scope.row)"
            >
              断开
            </el-button>
            <el-button
              v-else
              size="mini"
              type="success"
              :loading="!!rowLoadingMap[scope.row.deviceCode]"
              :disabled="!simulatorEnabled"
              @click="connectRow(scope.row)"
            >
              连接
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="simulator-overview__pagination">
        <el-pagination
          :current-page="listQuery.page"
          :page-sizes="[10, 20, 50]"
          :page-size="listQuery.limit"
          :total="total"
          background
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="onSizeChange"
          @current-change="onCurrentChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script>
import {
  connect,
  disconnect,
  connectStatus,
  listSimulatorSessions
} from '@/api/device/chargingPileSimulator.js'
import { getList } from '@/api/device/deviceList.js'
import {
  buildConnectPayloadFromStatus,
  buildSimulatorDeviceRow,
  resolveSimulatorBatchTargets
} from './chargingPileSimulatorHelpers'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'simulatorDeviceList',
  data() {
    return {
      loading: false,
      refreshing: false,
      batchLoading: false,
      batchProgress: '',
      batchErrors: [],
      listQuery: {
        deviceCode: '',
        page: 1,
        limit: 10,
        ruleId: 2,
        devicePurpose: 'VIRTUAL_CONNECTION'
      },
      devices: [],
      sessionsMap: {},
      total: 0,
      statusFilter: 'all',
      selectedKeys: [],
      rowLoadingMap: {},
      simulatorEnabled: true,
      simulatorDisabledReason: '',
      lastRefreshTime: 0
    }
  },
  computed: {
    rows() {
      return this.devices.map(device =>
        buildSimulatorDeviceRow(device, this.sessionsMap[device.deviceCode] || null))
    },
    filteredRows() {
      if (this.statusFilter === 'all') {
        return this.rows
      }
      return this.rows.filter(row => {
        switch (this.statusFilter) {
          case 'connected':
            return row.connected
          case 'charging':
            return row.chargingCount > 0
          case 'fault':
            return row.faultCount > 0
          case 'reconnecting':
            return row.reconnecting
          case 'offline':
            return row.state === 'offline'
          default:
            return true
        }
      })
    },
    summary() {
      const sessions = Object.keys(this.sessionsMap).map(code =>
        buildSimulatorDeviceRow({ deviceCode: code }, this.sessionsMap[code]))
      return {
        connected: sessions.filter(row => row.connected).length,
        chargingGuns: sessions.reduce((sum, row) => sum + row.chargingCount, 0),
        faultGuns: sessions.reduce((sum, row) => sum + row.faultCount, 0),
        reconnecting: sessions.filter(row => row.reconnecting).length
      }
    },
    batchTargets() {
      return resolveSimulatorBatchTargets(this.rows, this.selectedKeys)
    },
    selectedRows() {
      return this.batchTargets.selectedRows
    },
    summaryCards() {
      return [
        { key: 'total', label: '虚拟设备总数', value: this.total, icon: 'el-icon-monitor', type: 'primary' },
        { key: 'connected', label: '活跃连接', value: this.summary.connected, icon: 'el-icon-connection', type: 'success' },
        { key: 'charging', label: '充电中枪数', value: this.summary.chargingGuns, icon: 'el-icon-lightning', type: 'warning' },
        { key: 'fault', label: '故障枪数', value: this.summary.faultGuns, icon: 'el-icon-warning-outline', type: 'danger' },
        { key: 'reconnecting', label: '自动重连中', value: this.summary.reconnecting, icon: 'el-icon-refresh', type: 'info' }
      ]
    },
    connectTargets() {
      return this.batchTargets.connectTargets
    },
    disconnectTargets() {
      return this.batchTargets.disconnectTargets
    }
  },
  created() {
    this._destroyed = false
    this.loadDevices()
    this.refreshSessions()
    this._sessionTimer = setInterval(() => {
      if (!this._destroyed) {
        this.refreshSessions(true)
      }
    }, 5000)
  },
  beforeDestroy() {
    this._destroyed = true
    if (this._sessionTimer) {
      clearInterval(this._sessionTimer)
      this._sessionTimer = null
    }
  },
  methods: {
    formatPorts(ports) {
      const list = Array.isArray(ports) ? ports : []
      return list.length ? list.map(port => '枪' + port).join('、') : '-'
    },
    stateLabel(row) {
      switch (row.state) {
        case 'charging':
          return '充电中'
        case 'fault':
          return '故障'
        case 'reconnecting':
          return '重连中'
        case 'connected':
          return '已连接'
        default:
          return '未连接'
      }
    },
    rowClassName({ row }) {
      if (!row) {
        return ''
      }
      if (row.state === 'fault') {
        return 'is-fault-row'
      }
      if (row.state === 'charging') {
        return 'is-charging-row'
      }
      if (row.state === 'reconnecting') {
        return 'is-reconnecting-row'
      }
      return ''
    },
    stateTagType(row) {
      switch (row.state) {
        case 'charging':
          return 'warning'
        case 'fault':
          return 'danger'
        case 'reconnecting':
          return 'warning'
        case 'connected':
          return 'success'
        default:
          return 'info'
      }
    },
    loadDevices() {
      this.loading = true
      return getList({
        deviceCode: this.listQuery.deviceCode,
        page: this.listQuery.page,
        limit: this.listQuery.limit,
        ruleId: 2,
        devicePurpose: 'VIRTUAL_CONNECTION'
      }).then(res => {
        if (this._destroyed) {
          return
        }
        if (res.code !== 200) {
          this.$message.error(res.msg || '获取虚拟设备列表失败')
          return
        }
        this.devices = Array.isArray(res.data) ? res.data : []
        this.total = Number(res.count || this.devices.length)
      }).catch(() => {}).finally(() => {
        this.loading = false
      })
    },
    refreshSessions(silent) {
      if (!silent) {
        this.refreshing = true
      }
      return listSimulatorSessions().then(res => {
        if (this._destroyed) {
          return
        }
        if (res.code !== 200 || !res.data) {
          if (!silent) {
            this.$message.error(res.msg || '获取活跃模拟设备失败')
          }
          return
        }
        const map = {}
        const sessions = Array.isArray(res.data.sessions) ? res.data.sessions : []
        sessions.forEach(item => {
          if (item && item.deviceCode) {
            map[item.deviceCode] = item
          }
        })
        this.sessionsMap = map
        this.simulatorEnabled = res.data.simulatorEnabled !== false
        this.simulatorDisabledReason = res.data.simulatorDisabledReason || ''
        this.lastRefreshTime = Date.now()
      }).catch(() => {}).finally(() => {
        if (!silent) {
          this.refreshing = false
        }
      })
    },
    refreshAll() {
      this.refreshing = true
      Promise.all([this.loadDevices(), this.refreshSessions(true)]).finally(() => {
        this.refreshing = false
      })
    },
    clearTableSelection() {
      this.selectedKeys = []
      if (this.$refs.deviceTable && typeof this.$refs.deviceTable.clearSelection === 'function') {
        this.$refs.deviceTable.clearSelection()
      }
    },
    handleSearch() {
      this.listQuery.page = 1
      this.clearTableSelection()
      this.loadDevices()
    },
    onSizeChange(size) {
      this.listQuery.limit = size
      this.listQuery.page = 1
      this.clearTableSelection()
      this.loadDevices()
    },
    onCurrentChange(page) {
      this.listQuery.page = page
      this.clearTableSelection()
      this.loadDevices()
    },
    onSelectionChange(selection) {
      this.selectedKeys = (Array.isArray(selection) ? selection : [])
        .map(row => row && row.deviceCode)
        .filter(code => code !== null && code !== undefined && String(code) !== '')
    },
    goSimulator(row) {
      this.$router.push({
        name: 'chargingPileSimulator',
        query: {
          id: row.id,
          deviceCode: row.deviceCode
        }
      })
    },
    async doConnect(row) {
      if (!row || row.connected) {
        return null
      }
      const statusRes = await connectStatus(row.deviceCode)
      if (statusRes.code !== 200) {
        throw new Error(statusRes.msg || '获取设备连接状态失败')
      }
      const status = statusRes.data || {}
      if (status.simulatorEnabled === false) {
        throw new Error(status.simulatorDisabledReason || '模拟器当前不可用')
      }
      const payload = buildConnectPayloadFromStatus(status, row.deviceCode)
      const res = await connect(payload)
      if (res.code !== 200) {
        throw new Error(res.msg || '连接失败')
      }
      return res
    },
    connectRow(row) {
      if (this.rowLoadingMap[row.deviceCode]) {
        return
      }
      this.$set(this.rowLoadingMap, row.deviceCode, true)
      this.doConnect(row).then(() => {
        this.$message.success('设备 ' + row.deviceCode + ' 连接成功')
        return Promise.all([this.refreshSessions(true), this.loadDevices()])
      }).catch(err => {
        this.$message.error((err && err.message) || '连接失败')
      }).finally(() => {
        this.$delete(this.rowLoadingMap, row.deviceCode)
      })
    },
    disconnectRow(row) {
      if (this.rowLoadingMap[row.deviceCode]) {
        return
      }
      this.$confirm(`确认断开模拟设备 ${row.deviceCode} 吗？`, '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        this.$set(this.rowLoadingMap, row.deviceCode, true)
        return disconnect({ chargePointId: row.deviceCode }).then(res => {
          if (res.code !== 200) {
            this.$message.error(res.msg || '断开失败')
            return
          }
          this.$message.success(res.msg || '断开成功')
          return Promise.all([this.refreshSessions(true), this.loadDevices()])
        }).finally(() => {
          this.$delete(this.rowLoadingMap, row.deviceCode)
        })
      }).catch(() => {})
    },
    batchConnect() {
      if (!this.simulatorEnabled) {
        this.$message.error(this.simulatorDisabledReason || '模拟器当前不可用')
        return
      }
      const targets = this.connectTargets.slice()
      if (!targets.length) {
        this.$message.warning('请选择未连接的模拟设备')
        return
      }
      this.$confirm(`确认批量连接选中的 ${targets.length} 台模拟设备吗？`, '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        this.batchLoading = true
        this.batchErrors = []
        const failures = []
        let success = 0
        const run = async() => {
          for (let i = 0; i < targets.length; i++) {
            const row = targets[i]
            this.batchProgress = `连接中 ${i + 1}/${targets.length}：${row.deviceCode}`
            try {
              await this.doConnect(row)
              success++
            } catch (err) {
              failures.push(row.deviceCode + '：' + ((err && err.message) || '连接失败'))
            }
          }
        }
        return run().then(() => {
          this.batchErrors = failures
          if (failures.length) {
            this.$message.warning(`批量连接完成：成功 ${success} 台，失败 ${failures.length} 台`)
          } else {
            this.$message.success(`批量连接成功 ${success} 台`)
          }
          return Promise.all([this.refreshSessions(true), this.loadDevices()])
        }).finally(() => {
          this.batchLoading = false
          this.batchProgress = ''
        })
      }).catch(() => {})
    },
    batchDisconnect() {
      const targets = this.disconnectTargets.slice()
      if (!targets.length) {
        this.$message.warning('请选择需要断开的模拟设备')
        return
      }
      this.$confirm(`确认批量断开选中的 ${targets.length} 台模拟设备吗？`, '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        this.batchLoading = true
        this.batchErrors = []
        const failures = []
        let success = 0
        const run = async() => {
          for (let i = 0; i < targets.length; i++) {
            const row = targets[i]
            this.batchProgress = `断开中 ${i + 1}/${targets.length}：${row.deviceCode}`
            try {
              const res = await disconnect({ chargePointId: row.deviceCode })
              if (res.code !== 200) {
                throw new Error(res.msg || '断开失败')
              }
              success++
            } catch (err) {
              failures.push(row.deviceCode + '：' + ((err && err.message) || '断开失败'))
            }
          }
        }
        return run().then(() => {
          this.batchErrors = failures
          if (failures.length) {
            this.$message.warning(`批量断开完成：成功 ${success} 台，失败 ${failures.length} 台`)
          } else {
            this.$message.success(`批量断开成功 ${success} 台`)
          }
          return Promise.all([this.refreshSessions(true), this.loadDevices()])
        }).finally(() => {
          this.batchLoading = false
          this.batchProgress = ''
        })
      }).catch(() => {})
    }
  }
}
</script>

<style lang="scss" scoped>
.simulator-overview {
  &__header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 14px;
  }
  &__title {
    margin: 0 0 4px;
    font-size: 20px;
    font-weight: 600;
    color: #303133;
  }
  &__hint {
    font-size: 12px;
    color: #909399;
    line-height: 1.6;
  }
  &__actions {
    display: flex;
    gap: 6px;
  }
  &__alert {
    margin-bottom: 12px;
  }
  &__summary {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 12px;
    margin-bottom: 14px;
  }
  &__toolbar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 12px;
    padding: 10px 12px;
    background: #f8f9fb;
    border: 1px solid #f0f2f5;
    border-radius: 6px;
  }
  &__batch {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    margin-left: auto;
  }
  &__selected {
    padding: 0 6px;
    color: #606266;
    font-size: 12px;
  }
  &__progress {
    color: #409eff;
    font-size: 12px;
  }
  &__device-code {
    color: #303133;
    font-weight: 600;
    font-family: SFMono-Regular, Menlo, Consolas, monospace;
  }
  &__device-name {
    color: #909399;
    font-size: 12px;
  }
  &__sub {
    color: #909399;
    font-size: 12px;
  }
  &__charging {
    color: #e6a23c;
    font-size: 12px;
    margin-top: 2px;
  }
  &__error {
    color: #f56c6c;
    font-size: 12px;
    display: inline-block;
    max-width: 160px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: middle;
  }
  &__pagination {
    margin-top: 14px;
    text-align: right;
  }
  ::v-deep .el-card {
    border-radius: 8px;
    border-color: #ebeef5;
  }
  ::v-deep .el-table th {
    background: #f8f9fb !important;
    color: #606266;
    font-weight: 600;
  }
  ::v-deep .el-table__row.is-fault-row td {
    background: #fef4f4 !important;
  }
  ::v-deep .el-table__row.is-charging-row td {
    background: #fdf8ec !important;
  }
  ::v-deep .el-table__row.is-reconnecting-row td {
    background: #fdf6ec !important;
  }
  ::v-deep .el-table__row:hover td {
    background: #ecf5ff !important;
  }
}
.summary-card {
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  transition: box-shadow 0.15s, transform 0.15s;
  &:hover {
    box-shadow: 0 3px 12px rgba(0, 0, 0, 0.06);
    transform: translateY(-1px);
  }
  &__icon {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    font-size: 18px;
    background: #ecf5ff;
    color: #409eff;
  }
  &__body {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }
  span {
    color: #909399;
    font-size: 12px;
  }
  b {
    font-size: 22px;
    color: #303133;
    font-weight: 600;
    line-height: 1.2;
  }
  &--success {
    b {
      color: #67c23a;
    }
    .summary-card__icon {
      background: #f0f9eb;
      color: #67c23a;
    }
  }
  &--warning {
    b {
      color: #e6a23c;
    }
    .summary-card__icon {
      background: #fdf6ec;
      color: #e6a23c;
    }
  }
  &--danger {
    b {
      color: #f56c6c;
    }
    .summary-card__icon {
      background: #fef0f0;
      color: #f56c6c;
    }
  }
  &--info .summary-card__icon {
    background: #f4f4f5;
    color: #909399;
  }
}
@media (max-width: 992px) {
  .simulator-overview__summary {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .simulator-overview__batch {
    margin-left: 0;
  }
}
@media (max-width: 768px) {
  .simulator-overview__summary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .simulator-overview__toolbar {
    > .el-input,
    > .el-select {
      width: 100% !important;
    }
  }
  .simulator-overview__batch {
    margin-left: 0;
    width: 100%;
    > .el-button {
      flex: 1;
    }
  }
}
</style>
