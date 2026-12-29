<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="结算单号">
          <el-input v-model.trim="listQuery.orderCode" style="width: 160px" placeholder="请输入结算单号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="业务订单">
          <el-input v-model.trim="listQuery.bizOrderCode" style="width: 160px" placeholder="请输入业务订单" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="分账单号">
          <el-input v-model.trim="listQuery.splitOrderCode" style="width: 160px" placeholder="请输入分账单号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="listQuery.status" style="width: 130px" placeholder="全部" clearable @change="handleFilter">
            <el-option v-for="item in tags" :key="item.id" :label="item.title" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="商户">
          <el-select v-model="listQuery.merchantId" style="width: 180px" filterable clearable placeholder="全部" @change="handleFilter">
            <el-option v-for="item in merchantList" :key="item.id" :label="item.name" :value="item.id" />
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
          <orderSplitDownExcel :query-data="listQuery" />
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
        <el-table-column label="结算信息" min-width="250">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.orderCode || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>分账单</em>{{ scope.row.splitOrderCode || '-' }}</span>
              <span class="cell-meta__item"><em>业务单</em>{{ scope.row.bizOrderCode || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="分账金额" width="230">
          <template slot-scope="scope">
            <div class="cell-meta">
              <span class="cell-meta__item"><em>分账</em>{{ formatMoney(scope.row.splitAmount) }}</span>
              <span class="cell-meta__item"><em>追回</em>{{ formatMoney(scope.row.refundedAmount) }}</span>
              <span class="cell-meta__item"><em>类型</em>{{ $dict.formatFinanceSplitType(scope.row.splitType) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="通道费" width="260">
          <template slot-scope="scope">
            <div class="cell-meta">
              <span class="cell-meta__item"><em>实收</em>{{ formatMoney(scope.row.serviceCharge) }}</span>
              <span class="cell-meta__item"><em>应收</em>{{ formatMoney(scope.row.channelFeeAmount) }}</span>
              <span class="cell-meta__item"><em>基数</em>{{ formatMoney(scope.row.channelFeeBaseAmount) }}</span>
              <span class="cell-meta__item"><em>费率</em>{{ formatChannelFeeRate(scope.row.channelFeeRate) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template slot-scope="scope">
            <span :class="['cell-normal', splitStatusTagType(scope.row.status) === 'danger' ? 'text-danger' : '']">{{ formatSplitStatus(scope.row.status) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="分账时间" width="190" prop="createTime" sortable>
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.createTime | formatDate }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>更新</em>{{ scope.row.updateTime | formatDate }}</span>
            </div>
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
            <p>暂无分成记录</p>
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
    resetFilter() {
      this.listQuery.orderCode = ''
      this.listQuery.bizOrderCode = ''
      this.listQuery.splitOrderCode = ''
      this.listQuery.status = ''
      this.listQuery.merchantId = ''
      this.listQuery.createTimeStart = ''
      this.listQuery.createTimeEnd = ''
      this.time = ''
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
