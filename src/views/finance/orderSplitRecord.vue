<template>
  <div class="app-container">
    <div class="filter-container">
      <el-input
        v-model="listQuery.orderCode"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请输入结算单号"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter()"
      />
      <el-input
        v-model="listQuery.bizOrderCode"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请输入业务订单"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter()"
      />
      <el-input
        v-model="listQuery.splitOrderCode"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请输入分账单号"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter()"
      />
      <el-select
        v-model="listQuery.status"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请选择状态"
        clearable
        @change="handleFilter"
      >
        <el-option v-for="item in tags" :key="item.id" :label="item.title" :value="item.id" />
      </el-select>
      <el-select
        v-model="listQuery.merchantId"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        filterable
        clearable
        placeholder="请选择商户"
        @change="handleFilter()"
      >
        <el-option
          v-for="item in merchantList"
          :key="item.id"
          :label="item.name"
          :value="item.id"
        />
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
        >查询</el-button>
        <orderSplitDownExcel :query-data="listQuery" />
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
        <el-table-column label="结算订单" prop="orderCode" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column label="分账订单" prop="splitOrderCode" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column label="业务订单" prop="bizOrderCode" align="center" :show-overflow-tooltip="isPc" />
        <!-- <el-table-column label="收款账号" prop="merchantName" align="center" :show-overflow-tooltip='isPc'>
        </el-table-column> -->
        <el-table-column label="分账金额(元)" prop="splitAmount" align="center" :show-overflow-tooltip="isPc" />
        <!-- <el-table-column label="到账金额(元)" prop="amount" align="center" :show-overflow-tooltip='isPc'>
        </el-table-column> -->
        <el-table-column label="追回金额(元)" prop="refundedAmount" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column label="实收通道费(元)" prop="serviceCharge" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column label="应收通道费(元)" prop="channelFeeAmount" align="center" width="100" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <span>{{ formatMoney(scope.row.channelFeeAmount) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="通道费基数(元)" prop="channelFeeBaseAmount" align="center" width="110" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <span>{{ formatMoney(scope.row.channelFeeBaseAmount) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="通道费率(%)" prop="channelFeeRate" align="center" width="100" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <span>{{ formatChannelFeeRate(scope.row.channelFeeRate) }}</span>
          </template>
        </el-table-column>
        <!-- <el-table-column label="分账比例(%)" prop="splitRate" align="center" :show-overflow-tooltip='isPc'>
        </el-table-column> -->
        <el-table-column label="分账类型" prop="refundSource" align="center" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <span>{{ $dict.formatFinanceSplitType(scope.row.splitType) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" prop="status" align="center" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <el-tag :type="splitStatusTagType(scope.row.status)">{{ formatSplitStatus(scope.row.status) }}</el-tag>
          </template>
        </el-table-column>
        <!-- <el-table-column prop="billingDetails" label="分账详情" align="center" :show-overflow-tooltip="isPc">
        </el-table-column> -->
        <!-- <el-table-column prop="failReason" label="失败原因" align="center" :show-overflow-tooltip="isPc">
        </el-table-column>
        <el-table-column prop="remark" label="备注" align="center" :show-overflow-tooltip="isPc">
        </el-table-column> -->
        <el-table-column prop="createTime" label="分账时间" align="center" sortable :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <span>{{ scope.row.createTime | formatDate }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="updateTime" label="更新时间" align="center" sortable :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <span>{{ scope.row.updateTime | formatDate }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="120" fixed="right">
          <template slot-scope="scope">
            <el-button type="primary" size="mini" @click="handleDetail(scope.row)">详情</el-button>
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
} from '@/api/finance/orderSplitRecord.js'
import {
  getMerchant
} from '@/api/merchant/merchant.js'
import {
  parseTime
} from '@/utils/index'
import orderSplitDownExcel from './components/orderSplitDownExcel.vue'
import { formatDictLabel } from '@/utils/dictionary'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'orderSplitRecord',
  components: {
    orderSplitDownExcel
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
        status: '',
        merchantId: '',
        orderCode: '',
        bizOrderCode: '',
        splitOrderCode: '',
        createTimeStart: '',
        createTimeEnd: ''
      },
      tableKey: 0,

      tags: [],

      time: '',
      merchantList: []
    }
  },
  mounted() {

  },
  created() {
    this.$dict.getSelector('finance_split_type')
    this.$dict.getSelectorOptions('finance_split_status').then(list => {
      this.tags = (list || []).map(item => ({ id: item.value, title: item.label }))
    })
    const q = this.$route.query || {}
    this.listQuery.bizOrderCode = q.bizOrderCode || q.orderCode || ''
    this.getList()
    this.getMerchantList()
  },
  methods: {
    getList() {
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
      this.getList()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.getList()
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
      this.getList()
    },
    resetForm(formName) {
      this.$refs[formName].resetFields()
    },
    getMerchantList() {
      getMerchant({ type: 1 }).then(res => {
        if (res && res.code === 200) {
          const list = Array.isArray(res.data) ? res.data : []
          const hasPlatform = list.some(i => String(i.id) === '0')
          this.merchantList = hasPlatform ? list : [{ id: 0, name: '平台商户' }].concat(list)
        } else {
          this.merchantList = []
          this.$message.error(res.msg)
        }
      }).catch(() => {
        this.merchantList = []
      })
    },
    handleDetail(row) {
      const id = row && (row.id || row.splitRecordId) ? (row.id || row.splitRecordId) : ''
      if (id === null || id === undefined || id === '') return
      this.$router.push({
        name: 'orderSplitRecordDetail',
        query: {
          id
        }
      })
    },
    formatMoney(val) {
      if (val === null || val === undefined || val === '') return '—'
      const n = Number(val)
      if (Number.isNaN(n)) return '—'
      return n.toFixed(2)
    },
    formatChannelFeeRate(val) {
      if (val === null || val === undefined || val === '') return '—'
      const n = Number(val)
      if (Number.isNaN(n)) return '—'
      return `${n.toFixed(4)}%`
    },
    formatSplitStatus(val) {
      if (val === null || val === undefined || val === '') return '—'
      return formatDictLabel('finance_split_status', val)
    },
    splitStatusTagType(status) {
      if (status === 'FINISH') return 'success'
      if (status === 'PROCESSING' || status === 'RPOCESSED') return 'warning'
      return 'danger'
    }
  }
}
</script>

<style>

</style>
