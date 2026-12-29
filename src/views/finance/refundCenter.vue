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
        <el-form-item label="交易类型">
          <el-select v-model="listQuery.type" style="width: 140px" placeholder="全部" clearable @change="handleFilter">
            <el-option v-for="item in tags" :key="item.id" :label="item.title" :value="item.id" />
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
        <el-table-column label="运营商户" min-width="180">
          <template slot-scope="scope">
            <span class="cell-normal">{{ scope.row.operatorName || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="付款编号 / 用户" min-width="230">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.payCode || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>用户</em>{{ scope.row.userName || '-' }}</span>
              <span v-if="scope.row.userCode" class="cell-meta__item"><em>ID</em>{{ scope.row.userCode }}</span>
              <span v-if="scope.row.phoneNumber" class="cell-meta__item"><em>手机号</em>{{ scope.row.phoneNumber }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="金额信息" width="180">
          <template slot-scope="scope">
            <div class="cell-normal">付款 {{ displayValue(scope.row.payMoney) }}</div>
            <div class="cell-sub">已退 {{ displayValue(scope.row.refundMoney) }}</div>
          </template>
        </el-table-column>
        <el-table-column label="充值类型" width="130">
          <template slot-scope="scope">
            <span class="cell-normal">{{ $dict.formatDictLabel('recharge_trade_type', scope.row.payType) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="支付时间" width="170" prop="createTime" sortable>
          <template slot-scope="scope">
            <span class="cell-sub">{{ scope.row.createTime | formatDate }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" align="right" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <refund-page :row_data="scope.row" @getLists="getLists" />
              <el-button type="primary" size="mini" @click="handleRefundRecord(scope.row)">详情</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无退款中心数据</p>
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
} from '@/api/finance/refundCenter.js'
import {
  parseTime
} from '@/utils/index'
import refundPage from './components/refundPage.vue'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'refundCenter',
  components: {
    refundPage
  },
  filters: {
    formatDate: function(time) {
      if (!time) {
        return ''
      }
      return parseTime(time)
    }
  },
  data() {
    return {
      listLoading: true,
      page: 1,
      limit: 10,
      list: [],
      total: 10,
      listQuery: {
        page: 1,
        limit: 10,
        payCode: '',
        userName: '',
        userCode: '',
        phone: '',
        type: '',
        createTimeStart: '',
        createTimeEnd: ''
      },
      tableKey: 0,
      tags: [],
      time: ''
    }
  },
  mounted() {
    this.$dict.getSelectorOptions('recharge_trade_type', { numeric: true }).then(list => {
      this.tags = (list || []).map(item => ({ id: String(item.value), title: item.label }))
    })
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
      const listQuery = JSON.parse(JSON.stringify(this.listQuery))
      if (listQuery.createTimeStart == null) {
        listQuery.createTimeStart = ''
      }
      if (listQuery.createTimeEnd == null) {
        listQuery.createTimeEnd = ''
      }
      getList(listQuery).then(res => {
        if (res.code === 200) {
          console.log(res)
          this.list = res.data
          this.total = res.count
          this.listLoading = false
        } else {
          this.$message.error(res.msg)
        }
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
      this.listQuery.type = ''
      this.listQuery.createTimeStart = ''
      this.listQuery.createTimeEnd = ''
      this.time = ''
      this.listQuery.page = 1
      this.getLists()
    },
    resetForm(formName) {
      this.$refs[formName].resetFields()
    },
    handleRefundRecord(row) {
      const payCode = row.payCode || ''
      this.$router.push({
        name: 'refundRecord',
        query: {
          payCode: payCode
        }
      })
    }
  }
}
</script>

<style>

</style>
