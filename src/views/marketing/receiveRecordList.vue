<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent="handleFilter">
        <el-form-item label="领取时间">
          <el-date-picker
            v-model="receiveTimeRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            value-format="yyyy-MM-dd HH:mm:ss"
            format="yyyy-MM-dd HH:mm:ss"
            :default-time="['00:00:00', '23:59:59']"
            style="width: 340px"
            @change="handleReceiveTimeChange"
          />
        </el-form-item>
        <el-form-item label="领取用户">
          <el-input v-model.trim="listQuery.userAccount" style="width: 150px" placeholder="请输入领取用户" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="归属客户">
          <el-input v-model.trim="listQuery.userOrgName" style="width: 150px" placeholder="请输入归属客户" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="活动名称">
          <el-input v-model.trim="listQuery.activityName" style="width: 150px" placeholder="请输入活动名称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="活动类型">
          <el-select v-model="listQuery.activityType" style="width: 150px" placeholder="全部" clearable @change="handleFilter">
            <el-option v-for="item in activityTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="listLoading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%;">
        <el-table-column label="用户 / 归属" min-width="230">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.userAccount || '-' }}</div>
            <div class="cell-meta cell-meta--stack">
              <span class="cell-meta__item"><em>归属客户</em>{{ scope.row.userOrgName || '-' }}</span>
              <span class="cell-meta__item"><em>用户分组</em>{{ scope.row.userGroupName || '—' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="活动 / 承担方" min-width="240">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.activityName || '-' }}</div>
            <div class="cell-meta cell-meta--stack">
              <span class="cell-meta__item"><em>活动类型</em>{{ activityTypeLabel(scope.row.activityType) }}</span>
              <span class="cell-meta__item"><em>承担方</em>{{ scope.row.initiatorName || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="参与时间" width="190">
          <template slot-scope="scope"><span class="cell-sub">{{ scope.row.receiveTime | formatDate }}</span></template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-tickets" />
            <p>暂无领取记录</p>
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
    </div>
  </div>
</template>

<script>
import { receiveRecordPage } from '@/api/marketing/marketing'
import { ACTIVITY_TYPES } from './constants/activityTypes'
import { parseTime } from '@/utils/index'
import './styles/marketing.scss'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'receiveRecordList',
  filters: {
    formatDate(time) {
      if (!time) return ''
      return parseTime(time, '{y}-{m}-{d} {h}:{i}')
    }
  },
  data() {
    return {
      listLoading: false,
      page: 1,
      limit: 10,
      list: [],
      total: 0,
      receiveTimeRange: null,
      listQuery: {
        page: 1,
        limit: 10,
        activityName: '',
        activityType: '',
        userAccount: '',
        userOrgName: '',
        receiveTimeStart: '',
        receiveTimeEnd: ''
      },
      activityTypeOptions: ACTIVITY_TYPES
    }
  },
  created() {
    this.getList()
  },
  methods: {
    activityTypeLabel(type) {
      const item = ACTIVITY_TYPES.find(t => t.value === String(type))
      return item ? item.label : type
    },
    handleReceiveTimeChange(val) {
      if (val && val.length === 2) {
        this.listQuery.receiveTimeStart = val[0]
        this.listQuery.receiveTimeEnd = val[1]
      } else {
        this.listQuery.receiveTimeStart = ''
        this.listQuery.receiveTimeEnd = ''
      }
    },
    getList() {
      this.listLoading = true
      receiveRecordPage(this.listQuery).then(res => {
        this.listLoading = false
        this.list = res.data || []
        this.total = res.count || 0
      }).catch(() => { this.listLoading = false })
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getList()
    },
    handleReset() {
      this.receiveTimeRange = null
      this.listQuery = {
        page: 1,
        limit: this.listQuery.limit,
        activityName: '',
        activityType: '',
        userAccount: '',
        userOrgName: '',
        receiveTimeStart: '',
        receiveTimeEnd: ''
      }
      this.getList()
    },
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.limit = val
      this.getList()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.page = val
      this.getList()
    }
  }
}
</script>

<style scoped>
.table-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 20px;
}
.table-section-header__title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}
</style>
