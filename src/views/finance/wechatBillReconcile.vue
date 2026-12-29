<template>
  <div class="app-container">
    <el-alert
      title="净额 = 微信支付入金 − 退款，仅供账单对账参考，不是用户真实钱包余额。"
      type="warning"
      :closable="false"
      show-icon
      style="margin-bottom: 12px;"
    />
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="用户标识">
          <el-input v-model.trim="listQuery.userOpenid" style="width: 220px" placeholder="请输入 openid" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="钱包净额">
          <div style="display: flex; align-items: center; gap: 6px;">
            <el-input v-model.trim="listQuery.walletNetMin" style="width: 110px" placeholder="最小值" clearable @keyup.enter.native="handleFilter" />
            <span>~</span>
            <el-input v-model.trim="listQuery.walletNetMax" style="width: 110px" placeholder="最大值" clearable @keyup.enter.native="handleFilter" />
          </div>
        </el-form-item>
        <el-form-item label="预缴净额">
          <div style="display: flex; align-items: center; gap: 6px;">
            <el-input v-model.trim="listQuery.prepayNetMin" style="width: 110px" placeholder="最小值" clearable @keyup.enter.native="handleFilter" />
            <span>~</span>
            <el-input v-model.trim="listQuery.prepayNetMax" style="width: 110px" placeholder="最大值" clearable @keyup.enter.native="handleFilter" />
          </div>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button v-if="btnAuthen.permsVerifAuthention(':finance:wechatBillReconcile:list')" type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table
        v-loading="listLoading"
        :data="list"
        element-loading-text="加载中..."
        fit
        highlight-current-row
        style="width: 100%;"
      >
        <el-table-column label="用户标识 / 账单起止" min-width="240">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.userOpenid || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>账单</em>{{ formatRange(scope.row.billTimeMin, scope.row.billTimeMax) }}</span>
              <span class="cell-meta__item"><em>明细</em>{{ scope.row.lineCount || 0 }} 条</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="钱包净额" width="180">
          <template slot-scope="scope">
            <div class="cell-normal">{{ displayValue(scope.row.walletNetAmount) }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>支付</em>{{ displayValue(scope.row.walletPayAmount) }}</span>
              <span class="cell-meta__item"><em>退款</em>{{ displayValue(scope.row.walletRefundAmount) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="预缴净额" width="180">
          <template slot-scope="scope">
            <div class="cell-normal">{{ displayValue(scope.row.prepayNetAmount) }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>支付</em>{{ displayValue(scope.row.prepayPayAmount) }}</span>
              <span class="cell-meta__item"><em>退款</em>{{ displayValue(scope.row.prepayRefundAmount) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="其他净额" width="170">
          <template slot-scope="scope">
            <div class="cell-normal">全部 {{ displayValue(scope.row.totalNetAmount) }}</div>
            <div class="cell-sub">停车 {{ displayValue(scope.row.parkingNetAmount) }}</div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="90" align="right" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button v-if="btnAuthen.permsVerifAuthention(':finance:wechatBillReconcile:list')" type="primary" size="mini" @click="handleDetail(scope.row)">明细</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无账单对账数据</p>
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
import { getUserPage } from '@/api/finance/wechatBillReconcile.js'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'wechatBillReconcile',
  data() {
    return {
      listLoading: false,
      list: [],
      total: 0,
      listQuery: {
        page: 1,
        limit: 10,
        userOpenid: '',
        walletNetMin: '',
        walletNetMax: '',
        prepayNetMin: '',
        prepayNetMax: ''
      }
    }
  },
  created() {
    this.getLists()
  },
  methods: {
    displayValue(val) {
      return val === null || val === undefined || val === '' ? '-' : val
    },
    getLists() {
      this.listLoading = true
      const q = { ...this.listQuery }
      getUserPage(q).then(res => {
        if (res.code === 200) {
          this.list = res.data || []
          this.total = res.count || 0
        } else {
          this.$message.error(res.msg || '查询失败')
        }
      }).catch(() => {}).finally(() => {
        this.listLoading = false
      })
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getLists()
    },
    resetFilter() {
      this.listQuery.userOpenid = ''
      this.listQuery.walletNetMin = ''
      this.listQuery.walletNetMax = ''
      this.listQuery.prepayNetMin = ''
      this.listQuery.prepayNetMax = ''
      this.listQuery.page = 1
      this.getLists()
    },
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.getLists()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.getLists()
    },
    handleDetail(row) {
      if (!row || !row.userOpenid) {
        this.$message.error('openid不能为空')
        return
      }
      this.$router.push({
        name: 'wechatBillReconcileDetail',
        query: { userOpenid: row.userOpenid }
      })
    },
    formatRange(min, max) {
      if (!min && !max) return '-'
      return `${min || '-'} ~ ${max || '-'}`
    }
  }
}
</script>
