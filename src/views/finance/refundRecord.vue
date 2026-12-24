<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="用户ID">
          <el-input v-model.trim="listQuery.userCode" style="width: 150px" placeholder="请输入用户ID" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="退款编号">
          <el-input v-model.trim="listQuery.refundCode" style="width: 170px" placeholder="请输入退款编号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="支付编号">
          <el-input v-model.trim="listQuery.payCode" style="width: 170px" placeholder="请输入支付编号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="退款状态">
          <el-select v-model="listQuery.status" style="width: 140px" placeholder="全部" clearable @change="handleFilter">
            <el-option v-for="item in tags" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="对账状态">
          <el-select v-model="listQuery.reconcileStatus" style="width: 130px" placeholder="全部" clearable @change="handleFilter">
            <el-option v-for="item in reconcileOptions" :key="item.value" :label="item.label" :value="item.value" />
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
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':finance:refundRecord:export')"
            type="primary"
            :loading="downloadLoading"
            icon="el-icon-download"
            @click="handleExport"
          >导出Excel</el-button>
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
        <el-table-column label="退款编号 / 用户" min-width="220">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.refundCode || '-' }}</div>
            <div class="cell-sub">用户ID：{{ scope.row.userCode || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="退款金额" width="130" prop="refundMoney" sortable>
          <template slot-scope="scope">
            <span class="cell-main">{{ displayValue(scope.row.refundMoney) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态 / 对账" min-width="160">
          <template slot-scope="scope">
            <div class="cell-normal">{{ refundStatusLabel(scope.row.status) }}</div>
            <div class="cell-sub">
              <el-tag v-if="scope.row.reconcileStatus" size="mini" :type="reconcileTagType(scope.row.reconcileStatus)">{{ reconcileLabel(scope.row.reconcileStatus) }}</el-tag>
              <template v-else>—</template>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="退款时间" width="170" prop="createTime" sortable>
          <template slot-scope="scope">
            <span class="cell-sub">{{ scope.row.createTime | formatDate }}</span>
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
            <p>暂无退款记录</p>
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
    <downloadProgress ref="downloadProgress" />
  </div>
</template>

<script>
import {
  getList,
  downloadExcel
} from '@/api/finance/refundRecord.js'
import {
  parseTime
} from '@/utils/index'
import downloadProgress from '@/components/Common/downloadProgress.vue'
import { formatDictLabel } from '@/utils/dictionary'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'refundRecord',
  components: {
    downloadProgress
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
      downloadLoading: false,
      page: 1,
      limit: 10,
      list: [],
      total: 10,
      listQuery: {
        page: 1,
        limit: 10,
        payCode: '',
        refundCode: '',
        userCode: '',
        status: '',
        reconcileStatus: '',
        createTimeStart: '',
        createTimeEnd: ''
      },
      tableKey: 0,

      tags: [],
      reconcileOptions: [
        { value: 'PENDING', label: '待处理' },
        { value: 'DONE', label: '已处理' },
        { value: 'IGNORED', label: '无需处理' }
      ],
      time: ''
    }
  },
  mounted() {

  },
  created() {
    this.$dict.getSelectorOptions('finance_refund_status').then(list => {
      // 筛选沿用原列表：不含 FAILED（与 ABNORMAL 文案相同）
      this.tags = (list || []).filter(item => item.value !== 'FAILED')
    })
    this.$dict.getSelector('finance_refund_source')
    this.$dict.getSelector('finance_refund_channel')
    const payCode = this.$route.query.payCode
    if (payCode !== undefined && payCode !== '') {
      this.listQuery.payCode = payCode
      this.getLists()
    } else {
      this.getLists()
    }
  },
  methods: {
    displayValue(val) {
      return val === null || val === undefined || val === '' ? '-' : val
    },
    refundSourceLabel(value) {
      if (value == null || value === '') return '—'
      return formatDictLabel('finance_refund_source', value)
    },
    refundChannelLabel(value) {
      if (value == null || value === '') return '—'
      return formatDictLabel('finance_refund_channel', value)
    },
    refundStatusLabel(value) {
      if (value == null || value === '') return '—'
      return formatDictLabel('finance_refund_status', value)
    },
    reconcileLabel(value) {
      const item = this.reconcileOptions.find(o => o.value === value)
      return item ? item.label : value
    },
    reconcileTagType(value) {
      return value === 'DONE' ? 'success' : 'info'
    },
    handleDetail(row) {
      this.$router.push({ path: '/finance/refundRecordDetail', query: { id: row.id }})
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
      this.listQuery.refundCode = ''
      this.listQuery.payCode = ''
      this.listQuery.status = ''
      this.listQuery.reconcileStatus = ''
      this.listQuery.createTimeStart = ''
      this.listQuery.createTimeEnd = ''
      this.time = ''
      this.listQuery.page = 1
      this.getLists()
    },
    handleExport() {
      this.downloadLoading = true
      const downloadData = {
        limit: 3000,
        payCode: this.listQuery.payCode,
        refundCode: this.listQuery.refundCode,
        userCode: this.listQuery.userCode,
        status: this.listQuery.status,
        reconcileStatus: this.listQuery.reconcileStatus,
        createTimeStart: this.listQuery.createTimeStart,
        createTimeEnd: this.listQuery.createTimeEnd
      }
      downloadExcel(downloadData).then(res => {
        if (res.code === 200 && res.data && res.data.id) {
          this.$refs.downloadProgress.open(res.data.id)
        } else {
          this.$message.error((res && res.msg) || '导出失败')
        }
      }).finally(() => {
        this.downloadLoading = false
      })
    },
    resetForm(formName) {
      this.$refs[formName].resetFields()
    }
  }
}
</script>

<style>

</style>
