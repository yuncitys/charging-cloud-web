<template>
  <div class="app-container message-config-page">
    <el-alert
      class="page-alert"
      type="info"
      :closable="false"
      show-icon
      title="事件通道路由"
      description="配置每个消息事件的主通道、失败降级通道与并行通道，配置自动归属当前登录账号所属租户。主通道失败或不可用时按降级通道顺序尝试，并行通道会同时发送。"
    />

    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent="handleFilter">
        <el-form-item label="事件">
          <el-select v-model="filter.eventCode" clearable filterable placeholder="全部" style="width: 260px;" @change="handleFilter">
            <el-option v-for="e in events" :key="e.code" :label="e.label + '（' + e.code + '）'" :value="e.code" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button v-if="can(':message:route:edit')" type="primary" icon="el-icon-plus" @click="openForm(null)">新增路由</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table
      id="tableBox"
      v-loading="loading"
      :data="filteredList"
      element-loading-text="加载中..."
      fit
      highlight-current-row
      style="width: 100%;"
    >
      <el-table-column label="事件 / 编码" min-width="220">
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.eventName || '-' }}</div>
          <div class="cell-sub">{{ scope.row.eventCode || '-' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="通道配置" min-width="280">
        <template slot-scope="scope">
          <div class="cell-meta cell-meta--stack">
            <span class="cell-meta__item"><em>主通道</em>{{ channelLabel(scope.row.primaryChannel) }}</span>
            <span class="cell-meta__item"><em>降级通道</em>{{ channelText(scope.row.fallbackChannels) || '-' }}</span>
            <span class="cell-meta__item"><em>并行通道</em>{{ channelText(scope.row.parallelChannels) || '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="单用户日限" width="110" align="center">
        <template slot-scope="scope">
          <span class="cell-normal">{{ scope.row.dailyLimitPerUser == null ? '-' : scope.row.dailyLimitPerUser }}</span>
        </template>
      </el-table-column>
      <el-table-column label="状态 / 来源" width="150">
        <template slot-scope="scope">
          <div :class="['cell-normal', scope.row.enabled === 0 ? 'text-warning' : '']">
            {{ scope.row.enabled === 0 ? '关闭' : '开启' }}
          </div>
          <div class="cell-sub">{{ sourceLabel(scope.row.source) }}</div>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="120" align="right" fixed="right">
        <template slot-scope="scope">
          <div class="op-actions">
            <el-button v-if="can(':message:route:edit')" size="mini" type="primary" @click="openForm(scope.row)">编辑</el-button>
          </div>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-share" />
          <p>暂无事件通道路由</p>
        </div>
      </template>
    </el-table>

    <el-drawer :title="form.isCreate ? '新增事件通道路由' : '编辑事件通道路由'" :visible.sync="drawer" size="560px" append-to-body>
      <div class="drawer-body">
        <el-form label-width="120px" size="small">
          <el-form-item label="事件">
            <el-select v-if="form.isCreate" v-model="form.eventCode" filterable style="width: 100%;" @change="onEventChange">
              <el-option v-for="e in events" :key="e.code" :label="e.label + '（' + e.code + '）'" :value="e.code" />
            </el-select>
            <span v-else>{{ form.eventName }}（{{ form.eventCode }}）</span>
          </el-form-item>
          <el-form-item label="主通道">
            <el-select v-model="form.primaryChannel" style="width: 100%;">
              <el-option v-for="c in channels" :key="c.code" :label="c.label" :value="c.code" />
            </el-select>
          </el-form-item>
          <el-form-item label="降级通道">
            <el-select v-model="form.fallbackList" multiple style="width: 100%;">
              <el-option v-for="c in channels" :key="c.code" :label="c.label" :value="c.code" />
            </el-select>
          </el-form-item>
          <el-form-item label="并行通道">
            <el-select v-model="form.parallelList" multiple style="width: 100%;">
              <el-option v-for="c in channels" :key="c.code" :label="c.label" :value="c.code" />
            </el-select>
          </el-form-item>
          <el-form-item label="单用户日限">
            <el-input-number v-model="form.dailyLimitPerUser" :min="0" :max="100" />
          </el-form-item>
          <el-form-item label="启用">
            <el-switch v-model="form.enabled" :active-value="1" :inactive-value="0" />
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model.trim="form.remark" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="save">保存</el-button>
            <el-button @click="drawer = false">取消</el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import { getMessageEvents, getMessageRoutes, saveMessageRoute } from '@/api/message/messageConfig'
import { channelLabel, channelText } from './messageHelpers'

export default {
  name: 'MessageConfigRoutes',
  data() {
    return {
      events: [],
      channels: [],
      filter: { eventCode: '' },
      list: [],
      loading: false,
      drawer: false,
      form: {}
    }
  },
  computed: {
    filteredList() {
      if (!this.filter.eventCode) return this.list
      return this.list.filter(r => r.eventCode === this.filter.eventCode)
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
    can(perm) {
      return this.btnAuthen && this.btnAuthen.permsVerifAuthention(perm)
    },
    channelLabel(code) {
      return channelLabel(this.channels, code)
    },
    channelText(value) {
      return channelText(this.channels, value)
    },
    sourceLabel(source) {
      if (source === 'TENANT') return '租户配置'
      if (source === 'PLATFORM') return '平台默认'
      return '代码默认'
    },
    handleFilter() {
      this.loadList()
    },
    resetFilter() {
      this.filter = { eventCode: '' }
      this.loadList()
    },
    loadList() {
      this.loading = true
      getMessageRoutes().then(res => {
        this.list = res && Number(res.code) === 200 ? (res.data || []) : []
      }).catch(() => {}).finally(() => { this.loading = false })
    },
    openForm(row) {
      if (row) {
        this.form = {
          isCreate: false,
          eventCode: row.eventCode,
          eventName: row.eventName,
          primaryChannel: row.primaryChannel || 'SMS',
          fallbackList: (row.fallbackChannels || '').split(',').filter(Boolean),
          parallelList: (row.parallelChannels || '').split(',').filter(Boolean),
          enabled: row.enabled == null ? 1 : row.enabled,
          dailyLimitPerUser: row.dailyLimitPerUser == null ? 10 : row.dailyLimitPerUser,
          remark: row.remark || ''
        }
      } else {
        const first = this.events.find(e => !this.list.some(r => r.eventCode === e.code)) || this.events[0] || {}
        this.form = {
          isCreate: true,
          eventCode: first.code || 'CHARGE_START',
          eventName: first.label || '',
          primaryChannel: 'SMS',
          fallbackList: ['WX_MINI', 'ALIPAY_MINI', 'WECHAT_MP'],
          parallelList: [],
          enabled: 1,
          dailyLimitPerUser: 10,
          remark: ''
        }
      }
      this.drawer = true
    },
    onEventChange(code) {
      const hit = this.events.find(e => e.code === code)
      this.form.eventName = hit ? hit.label : ''
    },
    save() {
      if (!this.form.eventCode) {
        this.$message.error('请选择事件')
        return
      }
      const payload = {
        eventCode: this.form.eventCode,
        primaryChannel: this.form.primaryChannel,
        fallbackChannels: (this.form.fallbackList || []).join(','),
        parallelChannels: (this.form.parallelList || []).join(','),
        enabled: this.form.enabled,
        dailyLimitPerUser: this.form.dailyLimitPerUser,
        remark: this.form.remark
      }
      saveMessageRoute(payload).then(res => {
        if (res && Number(res.code) === 200) {
          this.$message.success('保存成功')
          this.drawer = false
          this.loadList()
        } else {
          this.$message.error((res && res.msg) || '保存失败')
        }
      }).catch(() => {})
    }
  }
}
</script>

<style scoped>
.page-alert {
  margin-bottom: 16px;
}
.drawer-body {
  padding: 0 24px;
}
</style>
