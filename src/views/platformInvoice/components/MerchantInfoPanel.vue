<template>
  <div class="filter-container list-filter">
    <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent="search">
      <el-form-item label="状态">
        <el-select v-model="searchForm.status" clearable placeholder="全部" style="width: 160px">
          <el-option :value="0" label="待补全" />
          <el-option :value="1" label="待审核" />
          <el-option :value="2" label="已生效" />
          <el-option :value="3" label="已停用" />
        </el-select>
      </el-form-item>
      <el-form-item class="filter-actions">
        <el-button type="primary" icon="el-icon-search" @click="search">查询</el-button>
        <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="list" fit highlight-current-row style="width: 100%">
      <el-table-column type="index" width="55" label="序号" align="center">
        <template slot-scope="scope"><span>{{ scope.$index + (page - 1) * limit + 1 }}</span></template>
      </el-table-column>
      <el-table-column label="购方信息" min-width="230">
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.buyerName || '-' }}</div>
          <div class="cell-meta cell-meta--stack">
            <span class="cell-meta__item"><em>购方税号</em>{{ scope.row.buyerTaxNo || '-' }}</span>
            <span class="cell-meta__item"><em>地址</em>{{ scope.row.buyerAddress || '-' }}</span>
            <span class="cell-meta__item"><em>电话</em>{{ scope.row.buyerTel || '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="开户信息" min-width="160">
        <template slot-scope="scope">
          <div class="cell-normal">{{ scope.row.buyerBankName || '-' }}</div>
          <div class="cell-meta cell-meta--stack">
            <span class="cell-meta__item"><em>账号</em>{{ scope.row.buyerBankAccount || '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="票种 / 收票" min-width="210">
        <template slot-scope="scope">
          <div class="cell-normal">{{ kindText(scope.row.invoiceKind) }}</div>
          <div class="cell-meta cell-meta--stack">
            <span class="cell-meta__item"><em>收票邮箱</em>{{ scope.row.receiveEmail || '-' }}</span>
            <span class="cell-meta__item"><em>预填提示</em>{{ scope.row.prefillRemark || '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="80" align="center">
        <template slot-scope="scope">
          <span class="cell-normal">{{ statusText(scope.row.status) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="190" align="right" fixed="right">
        <template slot-scope="scope">
          <div class="op-actions">
            <el-button
              v-if="btnAuthen.permsVerifAuthention(':platformInvoice:merchantInfo:audit') && scope.row.status === 1"
              size="mini"
              type="primary"
              icon="el-icon-check"
              @click="onAudit(scope.row, true)"
            >审核通过</el-button>
            <el-button
              v-if="btnAuthen.permsVerifAuthention(':platformInvoice:merchantInfo:audit') && (scope.row.status === 1 || scope.row.status === 2)"
              size="mini"
              type="danger"
              icon="el-icon-close"
              @click="onAudit(scope.row, false)"
            >驳回</el-button>
          </div>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-document" />
          <p>暂无收票资料</p>
        </div>
      </template>
    </el-table>

    <div class="pagination-container">
      <el-pagination
        :current-page="page"
        :page-sizes="[10, 20, 30, 50]"
        :page-size="limit"
        :total="total"
        background
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="onSizeChange"
        @current-change="onCurrentChange"
      />
    </div>
  </div>
</template>

<script>
import { merchantInfoPage, auditMerchantInfo } from '@/api/platformInvoice'

export default {
  name: 'MerchantInfoPanel',
  data() {
    return {
      loading: false,
      searchForm: { status: '' },
      list: [],
      page: 1,
      limit: 10,
      total: 0
    }
  },
  created() {
    this.getList()
  },
  methods: {
    kindText(kind) {
      const map = { 1: '普票', 2: '专票', 3: '都支持' }
      return map[kind] || '—'
    },
    statusText(status) {
      const map = { 0: '待补全', 1: '待审核', 2: '已生效', 3: '已停用' }
      return map[status] || '—'
    },
    getList() {
      this.loading = true
      merchantInfoPage({
        page: this.page,
        limit: this.limit,
        status: this.searchForm.status === '' ? undefined : this.searchForm.status
      })
        .then(res => {
          if (res.code === 200) {
            this.list = res.data || []
            this.total = res.count || 0
          }
        })
        .finally(() => {
          this.loading = false
        })
    },
    search() {
      this.page = 1
      this.getList()
    },
    resetFilter() {
      this.searchForm.status = ''
      this.page = 1
      this.getList()
    },
    onSizeChange(size) {
      this.limit = size
      this.getList()
    },
    onCurrentChange(page) {
      this.page = page
      this.getList()
    },
    onAudit(row, pass) {
      this.$prompt(pass ? '审核备注（可空）' : '请填写驳回原因', pass ? '审核通过' : '驳回', {
        inputType: 'textarea',
        inputPlaceholder: pass ? '可空' : '必填',
        inputValidator: value => (!pass && (!value || !value.trim()) ? '驳回原因必填' : true)
      })
        .then(({ value }) => auditMerchantInfo(row.merchantId, pass, (value || '').trim()))
        .then(res => {
          if (res && res.code === 200) {
            this.$message.success(res.msg || '操作成功')
            this.getList()
          } else if (res) {
            this.$message.error(res.msg || '操作失败')
          }
        })
        .catch(() => {})
    }
  }
}
</script>
