<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent="handleFilter">
        <el-form-item label="用户卡券ID">
          <el-input v-model.trim="listQuery.userCardCouponId" style="width: 190px" placeholder="请输入用户卡券ID" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="订单号">
          <el-input v-model.trim="listQuery.orderCode" style="width: 190px" placeholder="请输入订单号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="listLoading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%;">
        <el-table-column label="卡券 / 订单" min-width="240">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.userCardCouponId || '-' }}</div>
            <div class="cell-meta cell-meta--stack">
              <span class="cell-meta__item"><em>订单号</em>{{ scope.row.orderCode || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="金额 / 状态" width="180">
          <template slot-scope="scope">
            <div class="cell-normal">抵扣金额 {{ scope.row.discountAmount || '-' }}</div>
            <div class="cell-meta cell-meta--stack">
              <span class="cell-meta__item">
                <em>确认状态</em>{{ confirmStatusLabel(scope.row.confirmStatus) }}
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="使用时间" width="190">
          <template slot-scope="scope"><span class="cell-sub">{{ scope.row.useTime | formatDate }}</span></template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-tickets" />
            <p>暂无使用记录</p>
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
import { useRecordPage } from '@/api/marketing/marketing'
import { parseTime } from '@/utils/index'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'useRecordList',
  filters: {
    formatDate(time) {
      if (!time) return ''
      return parseTime(time)
    }
  },
  data() {
    return {
      listLoading: false,
      page: 1,
      limit: 10,
      list: [],
      total: 0,
      listQuery: { page: 1, limit: 10, userCardCouponId: '', orderCode: '' }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    confirmStatusLabel(status) {
      const map = { '0': '待确认', '1': '已确认', '2': '已回滚' }
      return map[String(status)] || '未知'
    },
    getList() {
      this.listLoading = true
      useRecordPage(this.listQuery).then(res => {
        this.listLoading = false
        this.list = res.data || []
        this.total = res.count || 0
      }).catch(() => { this.listLoading = false })
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getList()
    },
    resetFilter() {
      this.listQuery.userCardCouponId = ''
      this.listQuery.orderCode = ''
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
    }
  }
}
</script>
