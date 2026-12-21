<template>
  <div class="app-container">
    <div class="filter-container">
      <el-input
        v-model="listQuery.userCode"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请输入用户ID"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter()"
      />
      <el-input
        v-model="listQuery.phone"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请输入用户手机号"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter()"
      />
      <el-input
        v-model="listQuery.payCode"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请输入付款编号"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter()"
      />
      <el-select
        v-model="listQuery.type"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请选择交易类型"
        clearable
        @change="handleFilter"
      >
        <el-option v-for="item in tags" :key="item.id" :label="item.title" :value="item.id" />
      </el-select>
      <el-date-picker
        v-model="time"
        type="datetimerange"
        range-separator="至"
        class="filter-item"
        style="margin-right: 20px ;"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        format="yyyy-MM-dd"
        value-format="yyyy-MM-dd HH:mm:ss"
        :default-time="['00:00:00', '23:59:59']"
        @change="dateChange"
      />

      <div style="margin: 15px 0;">
        <el-button
          type="primary"
          style="margin-right: 20px ;"
          class="filter-item"
          icon="el-icon-search"
          @click="handleFilter"
        >查询
        </el-button>
      </div>

      <el-table
        id="tableBox"
        :key="tableKey"
        v-loading="listLoading"
        :data="list"
        element-loading-text="拼命加载中......"
        fit
        highlight-current-row
        style="width: 100%;"
        align="center"
      >
        <el-table-column type="index" width="55" label="序号" align="center">
          <template slot-scope="scope"><span>{{ scope.$index+(page - 1) * limit + 1 }} </span></template>
        </el-table-column>
        <el-table-column label="运营商户" prop="operatorName" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column label="付款编号" prop="payCode" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column label="用户ID" prop="userCode" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column label="用户昵称" prop="userName" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column label="用户电话" prop="phoneNumber" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="payMoney" label="付款金额" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="refundMoney" label="已退金额" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="payType" label="充值类型" align="center" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <span>{{ $dict.formatDictLabel('recharge_trade_type', scope.row.payType) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="支付时间" align="center" sortable :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <span>{{ scope.row.createTime | formatDate }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="200">
          <template slot-scope="scope">
            <refund-page :row_data="scope.row" @getLists="getLists" />
            <el-button
              type="primary"
              size="mini"
              style="margin-left: 10px;"
              @click="handleRefundRecord(scope.row)"
            >详情</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-container">
        <el-pagination
          :current-page="listQuery.page"
          :page-sizes="[10,20,30, 50]"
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
