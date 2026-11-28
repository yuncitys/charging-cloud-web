<template>
  <div>
    <div class="filter-container">
      <el-form :inline="true" :model="searchForm" label-width="auto">
        <el-form-item label="开票月份">
          <el-date-picker
            v-model="searchForm.month"
            type="month"
            value-format="yyyy-MM"
            placeholder="默认上月"
            clearable
            style="width: 160px"
          />
        </el-form-item>
        <el-form-item label="商户">
          <el-select v-model="searchForm.merchantId" clearable filterable placeholder="全部" style="width: 200px">
            <el-option v-for="m in merchantList" :key="m.id" :value="m.id" :label="m.name" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" clearable placeholder="全部" style="width: 150px">
            <el-option v-for="s in statusOptions" :key="s.value" :value="s.value" :label="s.label" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="el-icon-search" @click="search">查询</el-button>
        </el-form-item>
      </el-form>

      <div style="margin-bottom: 12px;">
        <el-button
          v-if="btnAuthen.permsVerifAuthention(':platformInvoice:batch:generate')"
          icon="el-icon-view"
          @click="onGenerate(true)"
        >预演</el-button>
        <el-button
          v-if="btnAuthen.permsVerifAuthention(':platformInvoice:batch:generate')"
          type="primary"
          icon="el-icon-refresh"
          @click="onGenerate(false)"
        >生成批次</el-button>
        <el-button
          v-if="btnAuthen.permsVerifAuthention(':platformInvoice:batch:generate')"
          icon="el-icon-warning-outline"
          @click="loadReadyList"
        >未就绪清单</el-button>
        <el-button
          v-if="btnAuthen.permsVerifAuthention(':platformInvoice:record:issue')"
          type="success"
          icon="el-icon-document-checked"
          :disabled="!selectedRows.length"
          @click="onIssue"
        >提交开票</el-button>
      </div>

      <el-table
        v-loading="loading"
        :data="list"
        element-loading-text="拼命加载中......"
        fit
        highlight-current-row
        style="width: 100%"
        @selection-change="onSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" :selectable="selectable" />
        <el-table-column type="index" width="55" label="序号" align="center">
          <template slot-scope="scope"><span>{{ scope.$index + (page - 1) * limit + 1 }}</span></template>
        </el-table-column>
        <el-table-column prop="batchNo" label="批次号" min-width="170" align="center" show-overflow-tooltip />
        <el-table-column prop="merchantId" label="商户ID" width="90" align="center" />
        <el-table-column prop="invoiceMonth" label="月份" width="100" align="center" />
        <el-table-column label="费目金额" min-width="220" align="left">
          <template slot-scope="scope">
            <div v-if="scope.row.lines && scope.row.lines.length" class="fee-lines">
              <div v-for="line in scope.row.lines" :key="line.id">
                {{ feeTypeText(line.feeType) }}：<span class="fee-lines__amount">¥{{ money(line.amount) }}</span>
              </div>
            </div>
            <span v-else>—</span>
          </template>
        </el-table-column>
        <el-table-column prop="taxRate" label="税率" width="90" align="center">
          <template slot-scope="scope">
            <span :title="scope.row.taxRate == null ? '多行多税率（电费/服务费 13%、通道费 6%）' : ''">
              {{ scope.row.taxRate == null ? '多税率' : scope.row.taxRate + '%' }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="含税合计" width="110" align="center">
          <template slot-scope="scope">¥{{ money(scope.row.amountTotal) }}</template>
        </el-table-column>
        <el-table-column label="调整金额" width="110" align="center">
          <template slot-scope="scope">¥{{ money(scope.row.adjustAmount) }}</template>
        </el-table-column>
        <el-table-column label="应开票金额" width="120" align="center">
          <template slot-scope="scope">
            <b>¥{{ money(scope.row.invoiceAmount) }}</b>
          </template>
        </el-table-column>
        <el-table-column prop="detailCount" label="明细" width="70" align="center" />
        <el-table-column label="状态" width="110" align="center">
          <template slot-scope="scope">
            <el-tag :type="statusTag(scope.row.status)">{{ statusText(scope.row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="未就绪原因" min-width="200" align="center" show-overflow-tooltip>
          <template slot-scope="scope">
            <span v-if="scope.row.notReadyReason">{{ reasonText(scope.row.notReadyReason) }}</span>
            <span v-else>—</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" align="center" fixed="right">
          <template slot-scope="scope">
            <el-button
              v-if="btnAuthen.permsVerifAuthention(':platformInvoice:batch:adjust') && scope.row.status === 1"
              type="text"
              @click="openAdjust(scope.row)"
            >调整金额</el-button>
            <el-button
              v-if="btnAuthen.permsVerifAuthention(':platformInvoice:batch:generate') && scope.row.status === 1"
              type="text"
              style="color: #F56C6C;"
              @click="onVoid(scope.row)"
            >作废</el-button>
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

    <!-- 生成结果 -->
    <el-dialog title="批次生成结果" :visible.sync="resultDialog.visible" width="820px" append-to-body>
      <div v-if="resultDialog.dryRun" style="margin-bottom: 10px; color: #E6A23C;">当前为预演，未落库。</div>
      <el-table :data="resultDialog.batches" size="mini" max-height="300">
        <el-table-column prop="merchantId" label="商户ID" width="90" align="center" />
        <el-table-column prop="feeTypes" label="费目" width="90" align="center" />
        <el-table-column prop="taxRate" label="税率" width="80" align="center" />
        <el-table-column label="含税合计" align="center">
          <template slot-scope="scope">¥{{ money(scope.row.amountTotal) }}</template>
        </el-table-column>
        <el-table-column prop="detailCount" label="明细" width="70" align="center" />
        <el-table-column prop="insertedCount" label="新插入" width="80" align="center" />
        <el-table-column prop="batchId" label="批次ID" width="90" align="center" />
      </el-table>
      <div v-if="resultDialog.blocked.length" style="margin-top: 14px;">
        <div style="font-weight: 600; margin-bottom: 6px;">未就绪 / 异常商户</div>
        <el-table :data="resultDialog.blocked" size="mini" max-height="220">
          <el-table-column prop="merchantId" label="商户ID" width="100" align="center" />
          <el-table-column label="原因" align="left">
            <template slot-scope="scope">{{ reasonText((scope.row.reasons || []).join(',')) }}</template>
          </el-table-column>
        </el-table>
      </div>
    </el-dialog>

    <!-- 调整开票金额 -->
    <el-dialog title="调整开票金额" :visible.sync="adjust.visible" width="480px" append-to-body>
      <el-form label-width="110px">
        <el-form-item label="含税合计">
          <span>¥{{ money(adjust.amountTotal) }}</span>
        </el-form-item>
        <el-form-item label="调整金额">
          <el-input-number v-model="adjust.amount" :precision="2" :step="0.01" style="width: 100%" />
          <div style="color: #909399; font-size: 12px;">正数加开、负数扣减；调整后应开票金额必须大于 0</div>
        </el-form-item>
        <el-form-item label="应开票金额">
          <b>¥{{ money(Number(adjust.amountTotal) + Number(adjust.amount || 0)) }}</b>
        </el-form-item>
        <el-form-item label="调整原因">
          <el-input v-model="adjust.reason" type="textarea" :rows="2" maxlength="200" placeholder="必填，会记入批次与发票台账" />
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button @click="adjust.visible = false">取消</el-button>
        <el-button type="primary" :loading="adjust.loading" @click="submitAdjust">确认调整</el-button>
      </span>
    </el-dialog>

    <!-- 未就绪清单 -->
    <el-dialog title="未就绪清单" :visible.sync="readyDialog.visible" width="720px" append-to-body>
      <el-table v-loading="readyDialog.loading" :data="readyDialog.list" size="mini" max-height="420">
        <el-table-column prop="merchantId" label="商户ID" width="100" align="center" />
        <el-table-column label="原因" align="left">
          <template slot-scope="scope">{{ reasonText((scope.row.reasons || []).join(',')) }}</template>
        </el-table-column>
      </el-table>
      <div v-if="!readyDialog.loading && !readyDialog.list.length" style="text-align: center; color: #909399; padding: 20px 0;">
        全部就绪，无异常商户
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { batchPage, generateBatch, readyList, voidBatch, issueBatches, adjustBatch } from '@/api/platformInvoice'
import { getMerchant } from '@/api/merchant/merchant'

const STATUS_OPTIONS = [
  { value: 0, label: '待就绪' },
  { value: 1, label: '待开票' },
  { value: 2, label: '开票中' },
  { value: 3, label: '已开票' },
  { value: 4, label: '开票失败' },
  { value: 5, label: '已作废' }
]

const REASON_LABELS = {
  INFO_NOT_EFFECTIVE: '收票资料未生效',
  MISSING_MAIN_SPLIT_MERCHANT: '分账配置缺主分账方',
  NO_MERCHANT_SPLIT: '无商户分账行（全归平台）',
  SPLIT_UNFINISHED: '分账未完成',
  NO_AMOUNT: '无可开票金额',
  SELF_INVOICE: '购方税号与平台主体相同'
}

export default {
  name: 'InvoiceBatchPanel',
  data() {
    return {
      loading: false,
      statusOptions: STATUS_OPTIONS,
      merchantList: [],
      searchForm: { month: '', merchantId: '', status: '' },
      list: [],
      page: 1,
      limit: 10,
      total: 0,
      selectedRows: [],
      resultDialog: { visible: false, dryRun: false, batches: [], blocked: [] },
      readyDialog: { visible: false, loading: false, list: [] },
      adjust: { visible: false, loading: false, batchId: null, amountTotal: 0, amount: 0, reason: '' }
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
    statusText(status) {
      const hit = STATUS_OPTIONS.find(s => s.value === status)
      return hit ? hit.label : '—'
    },
    statusTag(status) {
      if (status === 3) return 'success'
      if (status === 4) return 'danger'
      if (status === 0) return 'warning'
      if (status === 5) return 'info'
      return ''
    },
    feeTypeText(feeTypes) {
      if (!feeTypes) return '—'
      const map = { 1: '电费抽成', 2: '服务费抽成', 3: '通道费' }
      return String(feeTypes)
        .split(',')
        .filter(Boolean)
        .map(v => map[v] || v)
        .join('+')
    },
    reasonText(reasons) {
      if (!reasons) return '—'
      return String(reasons)
        .split(',')
        .filter(Boolean)
        .map(r => REASON_LABELS[r] || r)
        .join('；')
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
        status: this.searchForm.status === '' ? undefined : this.searchForm.status
      }
      batchPage(params)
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
    onSelectionChange(rows) {
      this.selectedRows = rows
    },
    selectable(row) {
      return row.status === 1 || row.status === 4
    },
    onGenerate(dryRun) {
      const merchantIds = this.searchForm.merchantId ? [this.searchForm.merchantId] : null
      generateBatch(this.searchForm.month || undefined, dryRun, merchantIds).then(res => {
        if (res.code !== 200) {
          this.$message.error(res.msg || '生成失败')
          return
        }
        const data = res.data || {}
        this.resultDialog = {
          visible: true,
          dryRun: !!data.dryRun,
          batches: data.batches || [],
          blocked: data.blocked || []
        }
        this.$message.success(res.msg || '生成完成')
        if (!dryRun) {
          this.getList()
        }
      })
    },
    loadReadyList() {
      this.readyDialog.visible = true
      this.readyDialog.loading = true
      readyList(this.searchForm.month || undefined)
        .then(res => {
          if (res.code === 200) {
            this.readyDialog.list = (res.data && res.data.blocked) || []
          }
        })
        .finally(() => {
          this.readyDialog.loading = false
        })
    },
    openAdjust(row) {
      this.adjust = {
        visible: true,
        loading: false,
        batchId: row.id,
        amountTotal: Number(row.amountTotal || 0),
        amount: Number(row.adjustAmount || 0),
        reason: row.adjustReason || ''
      }
    },
    submitAdjust() {
      if (!this.adjust.reason || !this.adjust.reason.trim()) {
        this.$message.warning('请填写调整原因')
        return
      }
      this.adjust.loading = true
      adjustBatch(this.adjust.batchId, this.adjust.amount, this.adjust.reason.trim())
        .then(res => {
          if (res.code === 200) {
            this.$message.success(res.msg || '调整成功')
            this.adjust.visible = false
            this.getList()
          } else {
            this.$message.error(res.msg || '调整失败')
          }
        })
        .finally(() => {
          this.adjust.loading = false
        })
    },
    onVoid(row) {
      this.$confirm(`确认作废批次 ${row.batchNo}？仅未提交开票的批次可作废。`, '提示', { type: 'warning' })
        .then(() => voidBatch(row.id))
        .then(res => {
          if (res && res.code === 200) {
            this.$message.success('已作废')
            this.getList()
          } else if (res) {
            this.$message.error(res.msg || '作废失败')
          }
        })
        .catch(() => {})
    },
    onIssue() {
      const ids = this.selectedRows.map(r => r.id)
      this.$confirm(`确认对 ${ids.length} 个批次提交开票？`, '提示', { type: 'warning' })
        .then(() => issueBatches(ids))
        .then(res => {
          if (res && res.code === 200) {
            this.$message.success(res.msg || '提交完成')
            this.getList()
          } else if (res) {
            this.$message.error(res.msg || '提交失败')
          }
        })
        .catch(() => {})
    }
  }
}
</script>

<style lang="scss" scoped>
.fee-lines {
  line-height: 1.7;
  font-size: 13px;
  color: #606266;
}

.fee-lines__amount {
  color: #303133;
  font-weight: 600;
}
</style>
