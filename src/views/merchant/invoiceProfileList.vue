<template>
  <div class="app-container">
    <div class="filter-container">
      <el-input
        v-model="listQuery.keyword"
        style="width: 240px;margin-right: 20px;"
        class="filter-item"
        placeholder="商户名称 / 抬头 / 税号"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter"
      />
      <el-select v-model="listQuery.status" style="width: 160px;margin-right: 20px;" clearable placeholder="档案状态" @change="handleFilter">
        <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
      </el-select>
      <el-button type="primary" class="filter-item" icon="el-icon-search" @click="handleFilter">查询</el-button>
      <el-button type="primary" plain icon="el-icon-setting" @click="$router.push('/finance/invoiceChannel')">渠道配置</el-button>
    </div>

    <el-table v-loading="listLoading" :data="list" fit highlight-current-row style="width: 100%;">
      <el-table-column type="index" width="55" label="序号" align="center" />
      <el-table-column prop="merchantName" label="商户名称" min-width="160" show-overflow-tooltip />
      <el-table-column prop="sellerName" label="销方抬头" min-width="180" show-overflow-tooltip />
      <el-table-column prop="sellerTaxNo" label="纳税人识别号" width="200" show-overflow-tooltip />
      <el-table-column label="纳税人性质" width="120" align="center">
        <template slot-scope="scope">{{ scope.row.taxpayerType === 1 ? '小规模' : (scope.row.taxpayerType === 2 ? '一般纳税人' : '-') }}</template>
      </el-table-column>
      <el-table-column label="税率（电费/服务费）" width="170" align="center">
        <template slot-scope="scope">
          <span>{{ scope.row.elecTaxRate != null ? scope.row.elecTaxRate + '%' : '-' }} / {{ scope.row.svcTaxRate != null ? scope.row.svcTaxRate + '%' : '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="channelName" label="开票渠道" width="160" show-overflow-tooltip />
      <el-table-column label="状态" width="120" align="center">
        <template slot-scope="scope">
          <el-tag :type="statusTagType(scope.row.status)" size="mini">{{ statusText(scope.row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="更新时间" width="170" align="center">
        <template slot-scope="scope">{{ scope.row.updateTime | formatDate }}</template>
      </el-table-column>
      <el-table-column label="操作" width="110" align="center" fixed="right">
        <template slot-scope="scope">
          <el-button type="primary" size="mini" @click="openProfile(scope.row)">维护</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination-container">
      <el-pagination
        :current-page="listQuery.page"
        :page-sizes="[10,20,30,50]"
        :page-size="listQuery.limit"
        :total="total"
        background
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <InvoiceProfileDialog ref="profileDialog" @saved="getList" />
  </div>
</template>

<script>
import { page as getProfilePage } from '@/api/merchant/invoiceProfile'
import { parseTime } from '@/utils/index'
import InvoiceProfileDialog from './components/InvoiceProfileDialog'

export default {
  name: 'MerchantInvoiceProfileList',
  components: { InvoiceProfileDialog },
  filters: {
    formatDate: function(time) {
      if (!time) return ''
      return parseTime(time)
    }
  },
  data() {
    return {
      listLoading: false,
      list: [],
      total: 0,
      listQuery: { page: 1, limit: 10, keyword: '', status: undefined },
      statusOptions: [
        { label: '待补全', value: 0 },
        { label: '待审核', value: 1 },
        { label: '已生效', value: 2 },
        { label: '已停用', value: 3 }
      ]
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.listLoading = true
      getProfilePage(this.listQuery).then(res => {
        this.list = (res && res.data) || []
        this.total = (res && res.count) || 0
      }).finally(() => { this.listLoading = false })
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getList()
    },
    handleSizeChange(size) {
      this.listQuery.limit = size
      this.getList()
    },
    handleCurrentChange(page) {
      this.listQuery.page = page
      this.getList()
    },
    openProfile(row) {
      this.$refs.profileDialog.open({ id: row.merchantId, name: row.merchantName })
    },
    statusText(status) {
      const map = { 0: '待补全', 1: '待审核', 2: '已生效', 3: '已停用' }
      return map[status] || '-'
    },
    statusTagType(status) {
      const map = { 0: 'info', 1: 'warning', 2: 'success', 3: 'danger' }
      return map[status] || 'info'
    }
  }
}
</script>
