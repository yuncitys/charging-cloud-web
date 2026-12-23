<template>
  <div class="app-container msg-log-page">
    <div class="filter-container msg-log-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="设备号">
          <el-input
            v-model.trim="listQuery.deviceCode"
            placeholder="请输入设备号"
            clearable
            style="width: 170px"
            @keyup.enter.native="handleFilter"
          />
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="timeRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            format="yyyy-MM-dd HH:mm:ss"
            value-format="yyyy-MM-dd HH:mm:ss"
            :default-time="['00:00:00', '23:59:59']"
            style="width: 340px"
            @change="onTimeChange"
          />
        </el-form-item>
        <el-form-item label="协议">
          <el-select v-model="listQuery.protocol" placeholder="全部" clearable style="width: 155px" @change="handleFilter">
            <el-option
              v-for="item in PROTOCOL_OPTIONS"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="方向">
          <el-select v-model="listQuery.direction" placeholder="全部" clearable style="width: 100px" @change="handleFilter">
            <el-option
              v-for="item in DIRECTION_OPTIONS"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="命令字">
          <el-input
            v-model.trim="listQuery.msgNo"
            placeholder="如 03"
            clearable
            style="width: 105px"
            @keyup.enter.native="handleFilter"
          />
        </el-form-item>
        <el-form-item label="等级">
          <el-select v-model="listQuery.msgClass" placeholder="全部" clearable style="width: 100px" @change="handleFilter">
            <el-option
              v-for="item in MSG_CLASS_OPTIONS"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="解析">
          <el-select v-model="listQuery.parseStatus" placeholder="全部" clearable style="width: 100px" @change="handleFilter">
            <el-option
              v-for="item in PARSE_STATUS_OPTIONS"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="下发">
          <el-select v-model="listQuery.deliveryStatus" placeholder="全部" clearable style="width: 100px" @change="handleFilter">
            <el-option
              v-for="item in DELIVERY_STATUS_OPTIONS"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="关键词">
          <el-input
            v-model.trim="listQuery.keyword"
            placeholder="报文关键词(需设备且24h内)"
            clearable
            style="width: 200px"
            @keyup.enter.native="handleFilter"
          />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button v-if="canExport" type="primary" icon="el-icon-download" :loading="exportLoading" @click="onExport">导出Excel</el-button>
          <el-button v-if="canDebug" type="primary" icon="el-icon-view" @click="debugDialogVisible = true">临时全量抓包</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table
      v-loading="listLoading"
      :data="list"
      element-loading-text="加载中..."
      row-key="id"
      style="width: 100%"
    >
      <el-table-column label="报文时间" width="165">
        <template slot-scope="scope">
          <span class="cell-normal">{{ scope.row.createTime || '-' }}</span>
        </template>
      </el-table-column>

      <el-table-column label="设备 / 站点" min-width="220">
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.deviceCode || '-' }}</div>
          <div class="cell-sub">{{ scope.row.networkName || '-' }}</div>
        </template>
      </el-table-column>

      <el-table-column label="命令 / 协议" min-width="240">
        <template slot-scope="scope">
          <div class="cell-normal">
            {{ scope.row.msgNo || '-' }}{{ scope.row.msgName ? ' · ' + scope.row.msgName : '' }}
          </div>
          <div class="cell-sub">
            {{ protocolLabel(scope.row.protocol) }}{{ scope.row.seqNo ? ' · 序号 ' + scope.row.seqNo : '' }}
          </div>
        </template>
      </el-table-column>

      <el-table-column label="方向 / 等级" width="120">
        <template slot-scope="scope">
          <div class="cell-normal">{{ optionLabel(DIRECTION_OPTIONS, scope.row.direction) }}</div>
          <div class="cell-sub">{{ optionLabel(MSG_CLASS_OPTIONS, scope.row.msgClass) }}</div>
        </template>
      </el-table-column>

      <el-table-column label="状态" width="170">
        <template slot-scope="scope">
          <div :class="['cell-normal', parseFailed(scope.row) ? 'text-danger' : '']" :title="scope.row.parseError || ''">
            {{ parseStatusText(scope.row) }}
          </div>
          <div
            v-if="deliveryStatusText(scope.row)"
            :class="['cell-sub', deliveryFailed(scope.row) ? 'text-danger' : '']"
            :title="scope.row.errorMsg || ''"
          >
            {{ deliveryStatusText(scope.row) }}
          </div>
        </template>
      </el-table-column>

      <el-table-column label="长度" width="90" align="right">
        <template slot-scope="scope">
          <span class="cell-sub">{{ scope.row.payloadLen || 0 }} B</span>
        </template>
      </el-table-column>

      <el-table-column label="操作" width="100" align="right" fixed="right">
        <template slot-scope="scope">
          <div class="op-actions">
            <el-button type="primary" size="mini" @click="onDetail(scope.row)">明细</el-button>
          </div>
        </template>
      </el-table-column>

      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-document" />
          <p>暂无报文日志</p>
        </div>
      </template>
    </el-table>

    <div class="pagination-container">
      <el-pagination
        :current-page="listQuery.page"
        :page-sizes="[10, 20, 30, 50]"
        :page-size="listQuery.limit"
        :total="total"
        background
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <DeviceMessageDetailDrawer :visible.sync="detailVisible" :row="currentRow" @close="detailVisible = false" />
    <DeviceMessageDebugDialog :visible.sync="debugDialogVisible" />
    <downloadProgress ref="downloadProgress" />
  </div>
</template>

<script>
import downloadProgress from '@/components/Common/downloadProgress.vue'
import DeviceMessageDetailDrawer from './components/DeviceMessageDetailDrawer.vue'
import DeviceMessageDebugDialog from './components/DeviceMessageDebugDialog.vue'
import { getPage, exportLogs } from '@/api/log/deviceMessageLog'
import {
  PERMS,
  PROTOCOL_OPTIONS,
  DIRECTION_OPTIONS,
  MSG_CLASS_OPTIONS,
  PARSE_STATUS_OPTIONS,
  DELIVERY_STATUS_OPTIONS,
  optionLabel,
  protocolLabel
} from './constants/deviceMessageLog'

function pad(num) {
  return num < 10 ? '0' + num : String(num)
}

function formatDateTime(date) {
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
    ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds())
}

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致
  name: 'deviceMessageLog',
  components: {
    downloadProgress,
    DeviceMessageDetailDrawer,
    DeviceMessageDebugDialog
  },
  data() {
    return {
      listLoading: false,
      exportLoading: false,
      list: [],
      total: 0,
      timeRange: [],
      listQuery: {
        page: 1,
        limit: 20,
        deviceCode: '',
        protocol: '',
        direction: null,
        msgNo: '',
        msgClass: null,
        parseStatus: null,
        deliveryStatus: null,
        keyword: '',
        startTime: '',
        endTime: ''
      },
      detailVisible: false,
      debugDialogVisible: false,
      currentRow: null,
      PROTOCOL_OPTIONS,
      DIRECTION_OPTIONS,
      MSG_CLASS_OPTIONS,
      PARSE_STATUS_OPTIONS,
      DELIVERY_STATUS_OPTIONS
    }
  },
  computed: {
    canExport() {
      return this.btnAuthen.permsVerifAuthention(PERMS.export)
    },
    canDebug() {
      return this.btnAuthen.permsVerifAuthention(PERMS.debug)
    }
  },
  created() {
    const deviceCode = this.$route.query.deviceCode
    if (deviceCode) {
      this.listQuery.deviceCode = deviceCode
    }
    this.setDefaultTime()
    this.getList()
  },
  methods: {
    optionLabel,
    protocolLabel,
    parseFailed(row) {
      return Number(row.parseStatus) === 1
    },
    parseStatusText(row) {
      return this.parseFailed(row) ? '解析失败' : '解析成功'
    },
    deliveryFailed(row) {
      return row.deliveryStatus !== null && row.deliveryStatus !== undefined && Number(row.deliveryStatus) === 2
    },
    deliveryStatusText(row) {
      if (row.deliveryStatus === null || row.deliveryStatus === undefined || row.deliveryStatus === '') {
        return ''
      }
      return '下发' + optionLabel(DELIVERY_STATUS_OPTIONS, row.deliveryStatus)
    },
    setDefaultTime() {
      const end = new Date()
      const start = new Date(end.getTime() - 60 * 60 * 1000)
      this.timeRange = [formatDateTime(start), formatDateTime(end)]
      this.listQuery.startTime = this.timeRange[0]
      this.listQuery.endTime = this.timeRange[1]
    },
    onTimeChange(val) {
      if (val && val.length === 2) {
        this.listQuery.startTime = val[0]
        this.listQuery.endTime = val[1]
      } else {
        this.listQuery.startTime = ''
        this.listQuery.endTime = ''
      }
      this.handleFilter()
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getList()
    },
    resetFilter() {
      this.listQuery.deviceCode = ''
      this.listQuery.protocol = ''
      this.listQuery.direction = null
      this.listQuery.msgNo = ''
      this.listQuery.msgClass = null
      this.listQuery.parseStatus = null
      this.listQuery.deliveryStatus = null
      this.listQuery.keyword = ''
      this.setDefaultTime()
      this.listQuery.page = 1
      this.listQuery.limit = 20
      this.getList()
    },
    buildQuery() {
      const query = {}
      Object.keys(this.listQuery).forEach(key => {
        const val = this.listQuery[key]
        if (val !== null && val !== undefined && val !== '') {
          query[key] = val
        }
      })
      return query
    },
    getList() {
      this.listLoading = true
      getPage(this.buildQuery()).then(res => {
        if (Number(res.code) === 200) {
          this.list = res.data || []
          this.total = res.count || 0
        } else {
          this.$message.error(res.msg || '查询失败')
        }
      }).catch(() => {}).finally(() => {
        this.listLoading = false
      })
    },
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.listQuery.page = 1
      this.getList()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.getList()
    },
    onDetail(row) {
      this.currentRow = row
      this.detailVisible = true
    },
    onExport() {
      this.exportLoading = true
      const params = this.buildQuery()
      delete params.page
      delete params.limit
      exportLogs(params).then(res => {
        if (Number(res.code) === 200) {
          this.$refs.downloadProgress.open(res.data.id)
        } else {
          this.$message.error(res.msg || '导出失败')
        }
      }).catch(() => {}).finally(() => {
        this.exportLoading = false
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.msg-log-filter {
  padding-bottom: 0;

  .filter-form {
    ::v-deep .el-form-item {
      margin-bottom: 12px;
    }

    ::v-deep .el-form-item__label {
      color: #606266;
      font-weight: 400;
    }

    .filter-actions {
      margin-left: auto;
    }
  }
}

.cell-main {
  font-size: 14px;
  color: #1f2d3d;
  font-weight: 500;
  line-height: 1.5;
}

.cell-normal {
  color: #303133;
  line-height: 1.5;
}

.cell-sub {
  font-size: 12px;
  color: #909399;
  line-height: 1.6;
}

.text-danger {
  color: #f56c6c !important;
}

.op-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;

  .el-button {
    margin-left: 0 !important;
  }
}

.empty-block {
  padding: 32px 0;
  color: #909399;

  i {
    font-size: 32px;
    color: #c0c4cc;
  }

  p {
    margin: 8px 0 0;
  }
}
</style>
