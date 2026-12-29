<template>
  <div class="app-container message-config-page">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent="search">
        <el-form-item v-if="isPlatformUser" label="租户ID">
          <el-input
            v-model.trim="filter.tenantId"
            clearable
            placeholder="请输入租户ID"
            style="width: 120px;"
            @keyup.enter.native="search"
            @clear="search"
          />
        </el-form-item>
        <el-form-item label="收件人类型">
          <el-select v-model="filter.recipientType" clearable placeholder="全部" style="width: 130px;" @change="search">
            <el-option label="C端用户" value="APP_USER" />
            <el-option label="管理端" value="ADMIN_USER" />
          </el-select>
        </el-form-item>
        <el-form-item label="通道">
          <el-select v-model="filter.channel" clearable placeholder="全部" style="width: 140px;" @change="search">
            <el-option v-for="c in channels" :key="c.code" :label="c.label" :value="c.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="事件">
          <el-select v-model="filter.eventCode" clearable filterable placeholder="全部" style="width: 210px;" @change="search">
            <el-option v-for="e in events" :key="e.code" :label="e.label" :value="e.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filter.status" clearable placeholder="全部" style="width: 120px;" @change="search">
            <el-option label="成功" value="SUCCESS" />
            <el-option label="失败" value="FAILED" />
            <el-option label="跳过" value="SKIPPED" />
          </el-select>
        </el-form-item>
        <el-form-item label="业务ID">
          <el-input
            v-model.trim="filter.bizId"
            clearable
            placeholder="请输入业务ID/订单号"
            style="width: 190px;"
            @keyup.enter.native="search"
            @clear="search"
          />
        </el-form-item>
        <el-form-item label="收件人ID">
          <el-input
            v-model.trim="filter.userId"
            clearable
            placeholder="请输入收件人ID"
            style="width: 140px;"
            @keyup.enter.native="search"
            @clear="search"
          />
        </el-form-item>
        <el-form-item label="发送时间">
          <el-date-picker
            v-model="timeRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            format="yyyy-MM-dd HH:mm:ss"
            value-format="yyyy-MM-dd HH:mm:ss"
            :default-time="['00:00:00', '23:59:59']"
            style="width: 340px;"
            @change="search"
          />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="search">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table
      id="tableBox"
      v-loading="loading"
      :data="list"
      element-loading-text="加载中..."
      fit
      highlight-current-row
      style="width: 100%;"
    >
      <el-table-column label="事件 / 通道" min-width="210">
        <template slot-scope="scope">
          <div class="cell-main">{{ eventLabel(scope.row.eventCode) }}</div>
          <div class="cell-meta">
            <span class="cell-meta__item"><em>事件编码</em>{{ scope.row.eventCode || '-' }}</span>
            <span class="cell-meta__item"><em>通道</em>{{ scope.row.channel || '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="收件人" min-width="210">
        <template slot-scope="scope">
          <div class="cell-normal">{{ scope.row.targetMasked || '-' }}</div>
          <div class="cell-meta">
            <span class="cell-meta__item"><em>类型</em>{{ recipientTypeLabel(scope.row.recipientType) }}</span>
            <span class="cell-meta__item"><em>收件人ID</em>{{ scope.row.userId || '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="bizId" label="业务ID" min-width="180" show-overflow-tooltip>
        <template slot-scope="scope">
          <span class="cell-normal">{{ scope.row.bizId || '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="状态 / 原因" min-width="260">
        <template slot-scope="scope">
          <div :class="['cell-normal', statusClass(scope.row.status)]">{{ statusLabel(scope.row.status) }}</div>
          <el-tooltip
            :content="reasonText(scope.row)"
            :disabled="reasonText(scope.row) === '-'"
            placement="top"
          >
            <div class="cell-sub log-reason">{{ reasonText(scope.row) }}</div>
          </el-tooltip>
        </template>
      </el-table-column>
      <el-table-column label="渠道消息ID" width="170" show-overflow-tooltip>
        <template slot-scope="scope">
          <span class="cell-sub">{{ scope.row.providerMsgId || '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="发送时间" width="170" align="center">
        <template slot-scope="scope">
          <span class="cell-sub">{{ formatTime(scope.row.createTime) }}</span>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-tickets" />
          <p>暂无发送记录</p>
        </div>
      </template>
    </el-table>

    <div class="pagination-container">
      <el-pagination
        :current-page="page.page"
        :page-sizes="[10, 20, 30, 50]"
        :page-size="page.limit"
        :total="total"
        background
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>
  </div>
</template>

<script>
import { getMessageEvents, getMessageLogs } from '@/api/message/messageConfig'
import { parseTime } from '@/utils/index'
import { eventLabel, statusLabel } from './messageHelpers'

export default {
  name: 'MessageConfigLogs',
  data() {
    return {
      events: [],
      channels: [],
      filter: { tenantId: '', recipientType: '', channel: '', eventCode: '', status: '', bizId: '', userId: '' },
      timeRange: [],
      list: [],
      loading: false,
      total: 0,
      page: { page: 1, limit: 20 }
    }
  },
  computed: {
    isPlatformUser() {
      const user = (this.$store && this.$store.getters && this.$store.getters.adminUser) || {}
      const tenantId = user.tenantId == null ? '' : String(user.tenantId)
      return !tenantId || tenantId === '0'
    }
  },
  created() {
    getMessageEvents().then(res => {
      if (res && Number(res.code) === 200 && res.data) {
        this.events = res.data.events || []
        this.channels = res.data.channels || []
      }
    }).catch(() => {})
    this.loadList()
  },
  methods: {
    formatTime(value) {
      return value ? (parseTime(value) || '-') : '-'
    },
    eventLabel(code) {
      return eventLabel(this.events, code)
    },
    statusLabel(status) {
      return statusLabel(status)
    },
    statusClass(status) {
      if (status === 'FAILED') return 'text-danger'
      if (status === 'SKIPPED') return 'text-warning'
      return ''
    },
    reasonText(row) {
      if (row.skipReason) return row.skipReason
      const text = [row.errorCode, row.errorMsg].filter(v => v).join('：')
      return text || '-'
    },
    recipientTypeLabel(type) {
      if (type === 'ADMIN_USER') return '管理端'
      if (type === 'APP_USER') return 'C端用户'
      return type || '-'
    },
    loadList() {
      this.loading = true
      const params = {
        tenantId: this.isPlatformUser ? (this.filter.tenantId || undefined) : undefined,
        recipientType: this.filter.recipientType || undefined,
        eventCode: this.filter.eventCode || undefined,
        channel: this.filter.channel || undefined,
        status: this.filter.status || undefined,
        bizId: this.filter.bizId || undefined,
        userId: this.filter.userId || undefined,
        page: this.page.page,
        limit: this.page.limit
      }
      if (this.timeRange && this.timeRange.length === 2) {
        params.startTime = this.timeRange[0]
        params.endTime = this.timeRange[1]
      }
      getMessageLogs(params).then(res => {
        if (res && Number(res.code) === 200) {
          this.list = res.data || []
          this.total = Number(res.count) || 0
        } else {
          this.list = []
          this.total = 0
          this.$message.error((res && res.msg) || '加载失败')
        }
      }).catch(() => {}).finally(() => { this.loading = false })
    },
    search() {
      this.page.page = 1
      this.loadList()
    },
    resetFilter() {
      this.filter = { tenantId: '', recipientType: '', channel: '', eventCode: '', status: '', bizId: '', userId: '' }
      this.timeRange = []
      this.page.page = 1
      this.loadList()
    },
    handleSizeChange(size) {
      this.page.limit = size
      this.page.page = 1
      this.loadList()
    },
    handleCurrentChange(page) {
      this.page.page = page
      this.loadList()
    }
  }
}
</script>

<style scoped>
.log-reason {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
