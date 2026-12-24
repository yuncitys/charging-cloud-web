<template>
  <div class="app-container">
    <div class="marketing-page-header__back">
      <el-button type="text" icon="el-icon-arrow-left" @click="goBack">返回卡券管理</el-button>
    </div>

    <div class="issue-page-title">{{ pageTitle }}</div>

    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent="handleFilter">
        <el-form-item label="卡券编号">
          <el-input v-model.trim="listQuery.userCardCouponId" style="width: 160px" placeholder="请输入卡券编号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="使用状态">
          <el-select v-model="listQuery.usedStatus" style="width: 130px" placeholder="全部" clearable @change="handleFilter">
            <el-option v-for="item in usedStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="领取用户">
          <el-input v-model.trim="listQuery.userAccount" style="width: 140px" placeholder="请输入领取用户" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="关联活动">
          <el-input v-model.trim="listQuery.activityName" style="width: 160px" placeholder="请输入关联活动" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="发放时间">
          <el-date-picker
            v-model="issueTimeRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="发放开始"
            end-placeholder="发放结束"
            value-format="yyyy-MM-dd HH:mm:ss"
            format="yyyy-MM-dd HH:mm:ss"
            :default-time="['00:00:00', '23:59:59']"
            style="width: 340px"
            @change="onIssueTimeChange"
          />
        </el-form-item>
        <el-form-item label="使用时间">
          <el-date-picker
            v-model="useTimeRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="使用开始"
            end-placeholder="使用结束"
            value-format="yyyy-MM-dd HH:mm:ss"
            format="yyyy-MM-dd HH:mm:ss"
            :default-time="['00:00:00', '23:59:59']"
            style="width: 340px"
            @change="onUseTimeChange"
          />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="listLoading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%;">
        <el-table-column label="卡券 / 用户" min-width="230">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.userCardCouponId || '-' }}</div>
            <div class="cell-meta cell-meta--stack">
              <span class="cell-meta__item"><em>领取用户</em>{{ scope.row.userAccount || '-' }}</span>
              <span class="cell-meta__item"><em>归属客户</em>{{ scope.row.orgName || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态 / 活动" min-width="230">
          <template slot-scope="scope">
            <div :class="['cell-main', statusTagType(scope.row.usedStatus) === 'danger' ? 'text-danger' : '']">{{ statusLabel(scope.row.usedStatus) }}</div>
            <div class="cell-meta cell-meta--stack">
              <span class="cell-meta__item"><em>关联活动</em>{{ scope.row.activityName || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="时间" width="210">
          <template slot-scope="scope">
            <div class="cell-meta cell-meta--stack">
              <span class="cell-meta__item"><em>发放</em>{{ scope.row.issueTime | formatDate }}</span>
              <span class="cell-meta__item"><em>使用</em>{{ (scope.row.useTime || scope.row.firstUseTime) | formatDate }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" align="right" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button v-if="canCancelUserCoupon(scope.row)" type="primary" size="mini" @click="handleCancelUserCoupon(scope.row)">作废</el-button>
              <el-button v-if="scope.row.orderCode" type="primary" size="mini" @click="viewOrder(scope.row)">查看订单</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-tickets" />
            <p>暂无发放明细</p>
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
import { userCouponPage, cancelUserCoupon } from '@/api/marketing/marketing'
import { loadUserCouponStatusOptions, getUserCouponStatusLabel, getUserCouponStatusTagType } from './constants/cardCoupon'
import { MARKETING_PERMS } from './constants/marketingPermissions'
import { hasMarketingPerm } from './utils/marketingActivityAuth'
import { parseTime } from '@/utils/index'
import './styles/marketing.scss'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'cardCouponIssueList',
  filters: {
    formatDate(time) {
      if (!time) return ''
      return parseTime(time, '{y}-{m}-{d} {h}:{i}:{s}')
    }
  },
  data() {
    return {
      listLoading: false,
      page: 1,
      limit: 10,
      list: [],
      total: 0,
      issueTimeRange: [],
      useTimeRange: [],
      usedStatusOptions: [],
      listQuery: {
        page: 1,
        limit: 10,
        cardCouponId: '',
        userCardCouponId: '',
        usedStatus: '',
        userAccount: '',
        activityName: '',
        issueTimeBegin: '',
        issueTimeEnd: '',
        firstUseTimeBegin: '',
        firstUseTimeEnd: ''
      }
    }
  },
  computed: {
    pageTitle() {
      const name = this.$route.query.cardCouponName || '卡券'
      return `${name}发放明细`
    }
  },
  created() {
    loadUserCouponStatusOptions().then(list => { this.usedStatusOptions = list || [] })

    this.listQuery.cardCouponId = this.$route.query.cardCouponId || ''
    if (!this.listQuery.cardCouponId) {
      this.goBack()
      return
    }
    this.getList()
  },
  methods: {
    statusLabel(status) {
      return getUserCouponStatusLabel(status)
    },
    statusTagType(status) {
      return getUserCouponStatusTagType(status)
    },
    canCancelUserCoupon(row) {
      if (!hasMarketingPerm(MARKETING_PERMS.userCouponCancel)) return false
      // 仅「未使用」可作废：已过期/使用中/已使用/已作废均为终态，不再提供作废入口
      return row.usedStatus === '0'
    },
    goBack() {
      this.$router.push({ name: 'cardCouponList' })
    },
    onIssueTimeChange(val) {
      if (val && val.length === 2) {
        this.listQuery.issueTimeBegin = val[0]
        this.listQuery.issueTimeEnd = val[1]
      } else {
        this.listQuery.issueTimeBegin = ''
        this.listQuery.issueTimeEnd = ''
      }
    },
    onUseTimeChange(val) {
      if (val && val.length === 2) {
        this.listQuery.firstUseTimeBegin = val[0]
        this.listQuery.firstUseTimeEnd = val[1]
      } else {
        this.listQuery.firstUseTimeBegin = ''
        this.listQuery.firstUseTimeEnd = ''
      }
    },
    handleReset() {
      this.issueTimeRange = []
      this.useTimeRange = []
      this.listQuery = {
        page: 1,
        limit: this.listQuery.limit,
        cardCouponId: this.$route.query.cardCouponId || '',
        userCardCouponId: '',
        usedStatus: '',
        userAccount: '',
        activityName: '',
        issueTimeBegin: '',
        issueTimeEnd: '',
        firstUseTimeBegin: '',
        firstUseTimeEnd: ''
      }
      this.getList()
    },
    getList() {
      this.listLoading = true
      userCouponPage(this.listQuery).then(res => {
        this.listLoading = false
        this.list = res.data || []
        this.total = res.count || 0
      }).catch(() => { this.listLoading = false })
    },
    handleFilter() {
      this.listQuery.page = 1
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
    },
    handleCancelUserCoupon(row) {
      if (!hasMarketingPerm(MARKETING_PERMS.userCouponCancel)) return
      this.$confirm('确认作废该用户卡券？', '提示', { type: 'warning' }).then(() => {
        cancelUserCoupon(row.userCardCouponId).then(res => {
          if (res.code === 200) {
            this.$message.success('作废成功')
            this.getList()
          } else {
            this.$message.error(res.msg || '作废失败')
          }
        })
      }).catch(() => {})
    },
    viewOrder(row) {
      if (!row.orderCode) return
      this.$router.push({
        name: 'orderDetail',
        query: { orderCode: row.orderCode }
      })
    }
  }
}
</script>

<style scoped>
.issue-page-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 16px;
}
</style>
