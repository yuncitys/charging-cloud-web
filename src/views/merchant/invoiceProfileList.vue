<template>
  <div class="app-container">
    <el-alert
      class="page-alert"
      type="info"
      :closable="false"
      show-icon
      title="商户开票档案"
      description="这里维护商户给司机开票时用的抬头、税号和税率。资料填全后提交审核，审核通过该商户才能给司机开票；开票渠道是平台统一配置的，不用在这里重复填。"
    />

    <div class="filter-container">
      <div class="filter-row">
        <el-input
          v-model="listQuery.keyword"
          style="width: 240px;"
          placeholder="商户名称 / 销方抬头 / 税号"
          clearable
          @keyup.enter.native="handleFilter"
          @clear="handleFilter"
        />
        <el-select v-model="listQuery.status" style="width: 150px;" clearable placeholder="档案状态" @change="handleFilter">
          <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
        <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
        <el-button icon="el-icon-setting" @click="$router.push('/finance/invoiceChannel')">渠道配置</el-button>
      </div>
    </div>

    <el-table v-loading="listLoading" :data="list" fit highlight-current-row style="width: 100%;">
      <el-table-column type="index" width="55" label="序号" align="center" />
      <el-table-column prop="merchantName" label="商户名称" min-width="160" show-overflow-tooltip />
      <el-table-column prop="sellerName" label="销方抬头" min-width="180" show-overflow-tooltip />
      <el-table-column prop="sellerTaxNo" label="纳税人识别号" width="200" show-overflow-tooltip />
      <el-table-column label="纳税人性质" width="120" align="center">
        <template slot="header">
          纳税人性质
          <el-tooltip effect="dark" placement="top" content="一般纳税人电费固定 13%、服务费可选 13% 或 6%；小规模电费与服务费只能 1% 或 3%。">
            <i class="el-icon-warning-outline hint-icon" />
          </el-tooltip>
        </template>
        <template slot-scope="scope">{{ scope.row.taxpayerType === 1 ? '小规模' : (scope.row.taxpayerType === 2 ? '一般纳税人' : '-') }}</template>
      </el-table-column>
      <el-table-column label="税率（电费/服务费）" width="190" align="center">
        <template slot="header">
          税率（电费/服务费）
          <el-tooltip effect="dark" placement="top" content="展示当前档案的电费税率 / 服务费税率。税率只能取税率字典中的值，改动后需重新审核。">
            <i class="el-icon-warning-outline hint-icon" />
          </el-tooltip>
        </template>
        <template slot-scope="scope">
          <span>{{ scope.row.elecTaxRate != null ? scope.row.elecTaxRate + '%' : '-' }} / {{ scope.row.svcTaxRate != null ? scope.row.svcTaxRate + '%' : '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="channelName" label="开票渠道" width="160" show-overflow-tooltip />
      <el-table-column label="状态" width="140" align="center">
        <template slot="header">
          状态
          <el-tooltip effect="dark" placement="top" content="待补全：资料未填全；待审核：等运营审核；已生效：可正常开票；已停用：该商户暂不能开票。">
            <i class="el-icon-warning-outline hint-icon" />
          </el-tooltip>
        </template>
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

<style scoped>
.filter-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.page-alert {
  margin-bottom: 16px;
}

.filter-row > .el-button + .el-button {
  margin-left: 0;
}

.hint-icon {
  color: #909399;
  font-size: 15px;
  cursor: help;
  vertical-align: middle;
}
</style>
