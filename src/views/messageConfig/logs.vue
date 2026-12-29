<template>
  <div class="app-container message-config-page">
    <div class="filter-row">
      <el-input
        v-if="isPlatformUser"
        v-model.trim="filter.tenantId"
        size="small"
        clearable
        placeholder="租户ID"
        style="width: 110px;"
      />
      <el-select v-model="filter.recipientType" size="small" clearable placeholder="收件人类型" style="width: 130px;">
        <el-option label="C端用户" value="APP_USER" />
        <el-option label="管理端" value="ADMIN_USER" />
      </el-select>
      <el-select v-model="filter.channel" size="small" clearable placeholder="通道" style="width: 140px;">
        <el-option v-for="c in channels" :key="c.code" :label="c.label" :value="c.code" />
      </el-select>
      <el-select v-model="filter.eventCode" size="small" clearable filterable placeholder="事件" style="width: 200px;">
        <el-option v-for="e in events" :key="e.code" :label="e.label" :value="e.code" />
      </el-select>
      <el-select v-model="filter.status" size="small" clearable placeholder="状态" style="width: 120px;">
        <el-option label="成功" value="SUCCESS" />
        <el-option label="失败" value="FAILED" />
        <el-option label="跳过" value="SKIPPED" />
      </el-select>
      <el-input v-model.trim="filter.bizId" size="small" clearable placeholder="业务ID/订单号" style="width: 180px;" />
      <el-input v-model.trim="filter.userId" size="small" clearable placeholder="收件人ID" style="width: 110px;" />
      <el-date-picker
        v-model="timeRange"
        size="small"
        type="datetimerange"
        value-format="yyyy-MM-dd HH:mm:ss"
        range-separator="至"
        start-placeholder="开始时间"
        end-placeholder="结束时间"
        style="width: 340px;"
      />
      <el-button size="small" type="primary" @click="search">查询</el-button>
    </div>

    <el-table v-loading="loading" :data="list" fit highlight-current-row style="width: 100%;">
      <el-table-column prop="eventCode" label="事件" width="170" show-overflow-tooltip />
      <el-table-column prop="recipientType" label="收件人类型" width="110" align="center">
        <template slot-scope="scope">{{ recipientTypeLabel(scope.row.recipientType) }}</template>
      </el-table-column>
      <el-table-column prop="channel" label="通道" width="120" align="center" />
      <el-table-column prop="bizId" label="业务ID" min-width="170" show-overflow-tooltip />
      <el-table-column prop="userId" label="收件人ID" width="90" align="center" />
      <el-table-column prop="targetMasked" label="收件人(脱敏)" width="140" show-overflow-tooltip />
      <el-table-column label="状态" width="95" align="center">
        <template slot-scope="scope">
          <el-tag size="mini" :type="statusTagType(scope.row.status)">{{ statusLabel(scope.row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="原因/错误" min-width="220" show-overflow-tooltip>
        <template slot-scope="scope">
          {{ scope.row.skipReason || [scope.row.errorCode, scope.row.errorMsg].filter(v => v).join('：') || '-' }}
        </template>
      </el-table-column>
      <el-table-column prop="providerMsgId" label="渠道消息ID" width="160" show-overflow-tooltip />
      <el-table-column prop="createTime" label="时间" width="170" align="center" />
    </el-table>

    <div class="pagination-container">
      <el-pagination
        :current-page="page.page"
        :page-sizes="[20, 50, 100]"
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
import { statusLabel, statusTagType } from './messageHelpers'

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
    statusLabel(status) {
      return statusLabel(status)
    },
    statusTagType(status) {
      return statusTagType(status)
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
.filter-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 12px;
}
.filter-row .el-button + .el-button {
  margin-left: 0;
}
</style>
