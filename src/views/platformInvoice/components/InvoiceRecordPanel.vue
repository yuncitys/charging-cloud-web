<template>
  <div>
    <div class="filter-container">
      <el-form :inline="true" :model="searchForm" label-width="auto">
        <el-form-item label="开票月份">
          <el-date-picker
            v-model="searchForm.month"
            type="month"
            value-format="yyyy-MM"
            placeholder="全部"
            clearable
            style="width: 160px"
          />
        </el-form-item>
        <el-form-item label="商户">
          <el-select v-model="searchForm.merchantId" clearable filterable placeholder="全部" style="width: 200px">
            <el-option v-for="m in merchantList" :key="m.id" :value="m.id" :label="m.name" />
          </el-select>
        </el-form-item>
        <el-form-item label="发票类型">
          <el-select v-model="searchForm.invoiceType" clearable placeholder="全部" style="width: 120px">
            <el-option :value="1" label="蓝票" />
            <el-option :value="2" label="红票" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.state" clearable placeholder="全部" style="width: 130px">
            <el-option v-for="s in stateOptions" :key="s.value" :value="s.value" :label="s.label" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="el-icon-search" @click="search">查询</el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="loading" :data="list" fit highlight-current-row style="width: 100%">
        <el-table-column type="index" width="55" label="序号" align="center">
          <template slot-scope="scope"><span>{{ scope.$index + (page - 1) * limit + 1 }}</span></template>
        </el-table-column>
        <el-table-column prop="invoiceNo" label="发票号" width="130" align="center" show-overflow-tooltip />
        <el-table-column label="类型" width="80" align="center">
          <template slot-scope="scope">
            <el-tag :type="scope.row.invoiceType === 2 ? 'danger' : 'success'" size="mini">
              {{ scope.row.invoiceType === 2 ? '红票' : '蓝票' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template slot-scope="scope">
            <el-tag :type="stateTag(scope.row.invoiceState)" size="mini">{{ stateText(scope.row.invoiceState) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="invoiceMonth" label="月份" width="100" align="center" />
        <el-table-column prop="merchantId" label="商户ID" width="90" align="center" />
        <el-table-column label="含税金额" width="110" align="center">
          <template slot-scope="scope">¥{{ money(scope.row.amountTotal) }}</template>
        </el-table-column>
        <el-table-column label="不含税/税额" width="150" align="center">
          <template slot-scope="scope">{{ money(scope.row.amountExTax) }} / {{ money(scope.row.amountTax) }}</template>
        </el-table-column>
        <el-table-column label="已冲红" width="100" align="center">
          <template slot-scope="scope">¥{{ money(scope.row.redAmountTotal) }}</template>
        </el-table-column>
        <el-table-column prop="buyerName" label="购方" min-width="180" align="center" show-overflow-tooltip />
        <el-table-column label="操作" width="190" align="center" fixed="right">
          <template slot-scope="scope">
            <el-button type="text" @click="onDetail(scope.row)">详情</el-button>
            <el-button
              v-if="btnAuthen.permsVerifAuthention(':platformInvoice:record:issue') && scope.row.invoiceState === '22'"
              type="text"
              @click="onRetry(scope.row)"
            >重试</el-button>
            <el-button
              v-if="btnAuthen.permsVerifAuthention(':platformInvoice:record:red')
                && scope.row.invoiceType === 1 && scope.row.invoiceState === '2'"
              type="text"
              style="color: #F56C6C;"
              @click="openRed(scope.row)"
            >冲红</el-button>
            <el-button
              v-if="scope.row.pdfUrl"
              type="text"
              @click="openPdf(scope.row)"
            >下载</el-button>
          </template>
        </el-table-column>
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

    <!-- 详情 -->
    <el-drawer title="开票详情" :visible.sync="detail.visible" direction="rtl" size="760px" append-to-body>
      <div v-if="detail.record" style="padding: 0 20px;">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="发票号">{{ detail.record.invoiceNo || '—' }}</el-descriptions-item>
          <el-descriptions-item label="状态">{{ stateText(detail.record.invoiceState) }}</el-descriptions-item>
          <el-descriptions-item label="批次">{{ detail.record.batchId }}</el-descriptions-item>
          <el-descriptions-item label="开票月份">{{ detail.record.invoiceMonth || '—' }}</el-descriptions-item>
          <el-descriptions-item label="购方">{{ detail.record.buyerName }}</el-descriptions-item>
          <el-descriptions-item label="购方税号">{{ detail.record.buyerTaxNo }}</el-descriptions-item>
          <el-descriptions-item label="销方">{{ detail.record.sellerName }}</el-descriptions-item>
          <el-descriptions-item label="销方税号">{{ detail.record.sellerTaxNo }}</el-descriptions-item>
          <el-descriptions-item label="含税金额">¥{{ money(detail.record.amountTotal) }}</el-descriptions-item>
          <el-descriptions-item label="不含税 / 税额">
            ¥{{ money(detail.record.amountExTax) }} / ¥{{ money(detail.record.amountTax) }}
          </el-descriptions-item>
          <el-descriptions-item label="票面内容" :span="2">{{ detail.record.invoiceContext || '—' }}</el-descriptions-item>
          <el-descriptions-item v-if="detail.record.failReason" label="失败原因" :span="2">
            {{ detail.record.failReason }}
          </el-descriptions-item>
        </el-descriptions>

        <div style="margin: 18px 0 8px; font-weight: 600;">票面行（多行多税率）</div>
        <el-table :data="detail.lines" size="mini" max-height="240">
          <el-table-column prop="seq" label="序" width="50" align="center" />
          <el-table-column label="费目" width="100" align="center">
            <template slot-scope="scope">{{ feeTypeText(scope.row.feeType) }}</template>
          </el-table-column>
          <el-table-column prop="taxCode" label="税收分类编码" min-width="180" align="center" />
          <el-table-column label="税率" width="80" align="center">
            <template slot-scope="scope">{{ scope.row.taxRate == null ? '—' : scope.row.taxRate + '%' }}</template>
          </el-table-column>
          <el-table-column label="含税金额" width="110" align="center">
            <template slot-scope="scope">¥{{ money(scope.row.amount) }}</template>
          </el-table-column>
          <el-table-column label="不含税 / 税额" width="140" align="center">
            <template slot-scope="scope">{{ money(scope.row.amountExTax) }} / {{ money(scope.row.amountTax) }}</template>
          </el-table-column>
        </el-table>

        <div style="margin: 18px 0 8px; font-weight: 600;">明细台账（可回溯到订单）</div>
        <el-table :data="detail.details" size="mini" max-height="420">
          <el-table-column prop="feeType" label="费目" width="80" align="center">
            <template slot-scope="scope">{{ feeTypeText(scope.row.feeType) }}</template>
          </el-table-column>
          <el-table-column prop="taxCode" label="税收编码" min-width="170" align="center" />
          <el-table-column label="金额" width="100" align="center">
            <template slot-scope="scope">¥{{ money(scope.row.amount) }}</template>
          </el-table-column>
          <el-table-column prop="periodId" label="账期" width="80" align="center" />
          <el-table-column prop="stationId" label="站点" width="80" align="center" />
          <el-table-column prop="bizOrderCode" label="订单号" min-width="200" align="center" show-overflow-tooltip />
        </el-table>
      </div>
    </el-drawer>

    <!-- 冲红 -->
    <el-dialog title="冲红" :visible.sync="red.visible" width="480px" append-to-body>
      <el-form :model="red" label-width="110px">
        <el-form-item label="蓝票金额">
          <span>¥{{ money(red.blueTotal) }}</span>
        </el-form-item>
        <el-form-item label="可冲金额">
          <span style="color: #E6A23C;">¥{{ money(red.remaining) }}</span>
        </el-form-item>
        <el-form-item label="本次冲红">
          <el-input-number v-model="red.amount" :min="0.01" :max="Number(red.remaining)" :precision="2" style="width: 100%" />
        </el-form-item>
        <el-form-item label="冲红原因">
          <el-input v-model="red.reason" type="textarea" :rows="2" maxlength="200" placeholder="必填" />
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button @click="red.visible = false">取消</el-button>
        <el-button type="danger" :loading="red.loading" @click="submitRed">确认冲红</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import { recordPage, recordDetail, retryRecords, redFlush } from '@/api/platformInvoice'
import { getMerchant } from '@/api/merchant/merchant'

const STATE_OPTIONS = [
  { value: '0', label: '未开票' },
  { value: '20', label: '开票中' },
  { value: '2', label: '完成' },
  { value: '22', label: '开票失败' },
  { value: '4', label: '待发' },
  { value: '30', label: '冲红中' },
  { value: '32', label: '冲红失败' },
  { value: '3', label: '已冲红' }
]

export default {
  name: 'InvoiceRecordPanel',
  data() {
    return {
      loading: false,
      stateOptions: STATE_OPTIONS,
      merchantList: [],
      searchForm: { month: '', merchantId: '', state: '', invoiceType: '' },
      list: [],
      page: 1,
      limit: 10,
      total: 0,
      detail: { visible: false, record: null, details: [], lines: [] },
      red: { visible: false, loading: false, recordId: null, blueTotal: 0, remaining: 0, amount: 0, reason: '' }
    }
  },
  created() {
    this.initMerchant()
    this.getList()
  },
  methods: {
    money(v) {
      if (v === null || v === undefined || v === '') return '0.00'
      const n = Number(v)
      return Number.isNaN(n) ? String(v) : n.toFixed(2)
    },
    stateText(state) {
      const hit = STATE_OPTIONS.find(s => s.value === String(state))
      return hit ? hit.label : (state || '—')
    },
    stateTag(state) {
      const s = String(state)
      if (s === '2' || s === '3') return 'success'
      if (s === '22' || s === '32') return 'danger'
      if (s === '20' || s === '30') return 'warning'
      return 'info'
    },
    feeTypeText(feeType) {
      const map = { 1: '电费抽成', 2: '服务费抽成', 3: '通道费' }
      return map[feeType] || feeType
    },
    initMerchant() {
      getMerchant().then(res => {
        if (res.code === 200) {
          this.merchantList = res.data || []
        }
      })
    },
    getList() {
      this.loading = true
      const params = {
        page: this.page,
        limit: this.limit,
        month: this.searchForm.month || undefined,
        merchantId: this.searchForm.merchantId || undefined,
        state: this.searchForm.state || undefined,
        invoiceType: this.searchForm.invoiceType || undefined
      }
      recordPage(params)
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
    onSizeChange(size) {
      this.limit = size
      this.getList()
    },
    onCurrentChange(page) {
      this.page = page
      this.getList()
    },
    onDetail(row) {
      recordDetail(row.id).then(res => {
        if (res.code === 200) {
          this.detail.record = (res.data && res.data.record) || null
          this.detail.details = (res.data && res.data.details) || []
          this.detail.lines = (res.data && res.data.lines) || []
          this.detail.visible = true
        } else {
          this.$message.error(res.msg || '查询失败')
        }
      })
    },
    onRetry(row) {
      retryRecords([row.id]).then(res => {
        if (res.code === 200) {
          this.$message.success(res.msg || '已重试')
          this.getList()
        } else {
          this.$message.error(res.msg || '重试失败')
        }
      })
    },
    openRed(row) {
      const remaining = Number(row.amountTotal || 0) - Number(row.redAmountTotal || 0)
      if (remaining <= 0) {
        this.$message.warning('该票已全部冲红')
        return
      }
      this.red = {
        visible: true,
        loading: false,
        recordId: row.id,
        blueTotal: Number(row.amountTotal || 0),
        remaining: Number(remaining.toFixed(2)),
        amount: Number(remaining.toFixed(2)),
        reason: ''
      }
    },
    submitRed() {
      if (!this.red.reason || !this.red.reason.trim()) {
        this.$message.warning('请填写冲红原因')
        return
      }
      this.red.loading = true
      redFlush(this.red.recordId, this.red.amount, this.red.reason.trim())
        .then(res => {
          if (res.code === 200) {
            this.$message.success(res.msg || '冲红成功')
            this.red.visible = false
            this.getList()
          } else {
            this.$message.error(res.msg || '冲红失败')
          }
        })
        .finally(() => {
          this.red.loading = false
        })
    },
    openPdf(row) {
      if (!row.pdfUrl) return
      window.open(row.pdfUrl, '_blank')
    }
  }
}
</script>
