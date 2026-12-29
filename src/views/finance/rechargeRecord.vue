<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="用户ID">
          <el-input v-model.trim="listQuery.userCode" style="width: 150px" placeholder="请输入用户ID" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model.trim="listQuery.phone" style="width: 150px" placeholder="请输入手机号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="付款编号">
          <el-input v-model.trim="listQuery.payCode" style="width: 170px" placeholder="请输入付款编号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="用户昵称">
          <el-input v-model.trim="listQuery.userName" style="width: 140px" placeholder="请输入用户昵称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="交易类型">
          <el-select v-model="listQuery.type" style="width: 140px" placeholder="全部" clearable @change="handleFilter">
            <el-option v-for="item in tags" :key="item.id" :label="item.title" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="交易状态">
          <el-select v-model="listQuery.payStatus" style="width: 130px" placeholder="全部" clearable @change="handleFilter">
            <el-option v-for="item in payStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="是否分账">
          <el-select v-model="listQuery.isProfitSharing" style="width: 110px" placeholder="全部" clearable @change="handleFilter">
            <el-option v-for="item in yesNoOptions" :key="'yn'+item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="time"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            format="yyyy-MM-dd HH:mm:ss"
            value-format="yyyy-MM-dd HH:mm:ss"
            :default-time="['00:00:00', '23:59:59']"
            style="width: 340px"
            @change="dateChange"
          />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <downExcel :query-data="listQuery" />
        </el-form-item>
      </el-form>

      <el-table
        id="tableBox"
        :key="tableKey"
        v-loading="listLoading"
        :data="list"
        element-loading-text="加载中..."
        fit
        highlight-current-row
        style="width: 100%;"
      >
        <el-table-column label="付款编号 / 用户" min-width="230">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.payCode || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>用户</em>{{ scope.row.userName || '-' }}</span>
              <span v-if="scope.row.userCode" class="cell-meta__item"><em>ID</em>{{ scope.row.userCode }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="金额信息" min-width="220" prop="payMoney" sortable>
          <template slot-scope="scope">
            <div class="cell-meta">
              <span class="cell-meta__item"><em>付款</em>{{ formatMoney(scope.row.payMoney) }}</span>
              <span class="cell-meta__item"><em>赠送</em>{{ formatMoney(scope.row.giftMoney) }}</span>
              <span class="cell-meta__item"><em>退款</em>{{ formatMoney(scope.row.refundMoney) }}</span>
              <span class="cell-meta__item"><em>剩余分账</em>{{ formatMoney(scope.row.remainingShareMoney) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="交易类型" min-width="120">
          <template slot-scope="scope">
            <span class="cell-normal">{{ formatTradeType(scope.row.type) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="110" align="center">
          <template slot-scope="scope">
            <span class="cell-normal">{{ formatPayStatus(scope.row.payStatus) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="90" align="right" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button type="primary" size="mini" @click="handleDetail(scope.row)">详情</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无充值记录</p>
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
import {
  getList
} from '@/api/finance/rechargeRecord.js'
import { formatDictLabel } from '@/utils/dictionary'
import downExcel from './components/downExcel.vue'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'rechargeRecord',
  components: {
    downExcel
  },
  data() {
    return {
      listLoading: true,
      list: [],
      total: 0,
      listQuery: {
        page: 1,
        limit: 10,
        payCode: '',
        userName: '',
        userCode: '',
        phone: '',
        type: '',
        payStatus: '',
        isProfitSharing: '',
        createTimeStart: '',
        createTimeEnd: ''
      },
      tableKey: 0,
      tags: [],
      payStatusOptions: [],
      yesNoOptions: [],
      time: ''
    }
  },
  watch: {
    '$route.query.payCode': {
      handler() {
        this.initFromRoute()
        this.getLists()
      }
    }
  },
  created() {
    this.initFromRoute()
    this.$dict.getSelectorOptions('recharge_pay_status', { numeric: true }).then(list => {
      this.payStatusOptions = list || []
    })
    this.$dict.getSelectorOptions('recharge_trade_type').then(list => {
      this.tags = (list || []).map(item => ({ id: item.value, title: item.label }))
    })
    this.$dict.getSelectorOptions('common_yes_no', { numeric: true }).then(list => {
      this.yesNoOptions = list || []
    })
    this.getLists()
  },
  methods: {
    initFromRoute() {
      const payCode = this.$route && this.$route.query ? this.$route.query.payCode : ''
      if (payCode === null || payCode === undefined || payCode === '') return
      this.listQuery.payCode = payCode
      this.listQuery.page = 1
    },
    handleDetail(row) {
      const payCode = row && row.payCode
      if (!payCode) {
        this.$message.error('payCode不能为空')
        return
      }
      this.$router.push({
        name: 'rechargeRecordDetail',
        query: { payCode }
      })
    },
    getLists() {
      this.listLoading = true
      const listQuery = JSON.parse(JSON.stringify(this.listQuery))
      if (listQuery.createTimeStart == null) {
        listQuery.createTimeStart = ''
      }
      if (listQuery.createTimeEnd == null) {
        listQuery.createTimeEnd = ''
      }
      getList(listQuery).then(res => {
        if (res.code === 200) {
          this.list = res.data || []
          this.total = res.count || 0
        } else {
          this.$message.error(res.msg)
        }
      }).finally(() => {
        this.listLoading = false
      })
    },
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.getLists()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.getLists()
    },
    dateChange(e) {
      if (e) {
        this.listQuery.createTimeStart = e[0]
        this.listQuery.createTimeEnd = e[1]
      } else {
        this.listQuery.createTimeStart = ''
        this.listQuery.createTimeEnd = ''
      }
      this.handleFilter()
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getLists()
    },
    resetFilter() {
      this.listQuery.userCode = ''
      this.listQuery.phone = ''
      this.listQuery.payCode = ''
      this.listQuery.userName = ''
      this.listQuery.type = ''
      this.listQuery.payStatus = ''
      this.listQuery.isProfitSharing = ''
      this.listQuery.createTimeStart = ''
      this.listQuery.createTimeEnd = ''
      this.time = ''
      this.listQuery.page = 1
      this.getLists()
    },
    formatMoney(val) {
      if (val === 0 || val === '0') return val
      if (val === null || val === undefined || val === '') return '-'
      return val
    },
    formatPayStatus(code) {
      return formatDictLabel('recharge_pay_status', code)
    },
    formatTradeType(code) {
      return formatDictLabel('recharge_trade_type', code)
    },
    payStatusTagType(code) {
      const v = Number(code)
      if (v === 0 || v === 2) return 'danger'
      if (v === 10) return 'info'
      if (v === 1 || v === 3) return 'success'
      if (v === 30) return 'warning'
      return ''
    }
  }
}
</script>

<style>

</style>
