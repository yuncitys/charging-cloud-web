<template>
  <div class="pi-record">
    <div class="filter-container list-filter pi-record__filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent="reload">
        <el-form-item label="发票类型">
          <el-select v-model="invoiceType" clearable placeholder="全部" style="width: 130px" @change="reload">
            <el-option :value="1" label="蓝票" />
            <el-option :value="2" label="红票" />
          </el-select>
        </el-form-item>
        <el-form-item label="开票状态">
          <el-select v-model="state" clearable placeholder="全部" style="width: 140px" @change="reload">
            <el-option v-for="s in stateOptions" :key="s.value" :value="s.value" :label="s.label" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="reload">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table v-loading="loading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%">
      <el-table-column label="发票 / 商户" min-width="240">
        <template slot-scope="scope">
          <div class="cell-main">
            <span v-if="scope.row.invoiceNo">{{ scope.row.invoiceNo }}</span>
            <span v-else class="cell-sub">开票中</span>
          </div>
          <div class="cell-meta cell-meta--stack">
            <span class="cell-meta__item"><em>类型</em>{{ scope.row.invoiceType === 2 ? '红票' : '蓝票' }}</span>
            <span class="cell-meta__item"><em>商户</em>{{ merchantName(scope.row.merchantId) }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="月份 / 金额" min-width="200">
        <template slot-scope="scope">
          <div class="cell-main">¥{{ money(scope.row.amountTotal) }}</div>
          <div class="cell-meta cell-meta--stack">
            <span class="cell-meta__item"><em>开票月份</em>{{ scope.row.invoiceMonth || '—' }}</span>
            <span class="cell-meta__item">
              <em>已冲红</em>
              <span v-if="Number(scope.row.redAmountTotal || 0) !== 0" class="text-danger">¥{{ money(scope.row.redAmountTotal) }}</span>
              <span v-else>—</span>
            </span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="110" align="center">
        <template slot-scope="scope">
          <span :class="['cell-normal', stateTag(scope.row.invoiceState) === 'danger' ? 'text-danger' : '']">{{ stateText(scope.row.invoiceState) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="110" align="right" fixed="right">
        <template slot-scope="scope">
          <div class="op-actions">
            <el-button size="mini" type="primary" @click="onDetail(scope.row)">查看</el-button>
          </div>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-document" />
          <p>暂无发票记录</p>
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

    <!-- 发票详情 -->
    <el-drawer
      title="发票详情"
      :visible.sync="detail.visible"
      direction="rtl"
      size="640px"
      append-to-body
      custom-class="pi-record-drawer"
    >
      <div v-if="detail.record" class="pi-drawer-wrap">
        <div class="pi-drawer-scroll">
          <div class="pi-invoice-head">
            <div>
              <div class="pi-invoice-head__no">{{ detail.record.invoiceNo || '开票中' }}</div>
              <div class="pi-invoice-head__month">{{ detail.record.invoiceMonth }} - {{ detail.record.invoiceType === 2 ? '红票' : '蓝票' }}</div>
            </div>
            <div class="pi-invoice-head__amount">¥{{ money(detail.record.amountTotal) }}</div>
          </div>

          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="购方">{{ detail.record.buyerName }}</el-descriptions-item>
            <el-descriptions-item label="购方税号">{{ detail.record.buyerTaxNo }}</el-descriptions-item>
            <el-descriptions-item label="销方">{{ detail.record.sellerName }}</el-descriptions-item>
            <el-descriptions-item label="销方税号">{{ detail.record.sellerTaxNo }}</el-descriptions-item>
            <el-descriptions-item label="不含税金额">¥{{ money(detail.record.amountExTax) }}</el-descriptions-item>
            <el-descriptions-item label="税额">¥{{ money(detail.record.amountTax) }}</el-descriptions-item>
            <el-descriptions-item label="票面内容" :span="2">{{ detail.record.invoiceContext || '—' }}</el-descriptions-item>
            <el-descriptions-item v-if="detail.record.failReason" label="失败原因" :span="2">
              <span class="pi-red">{{ detail.record.failReason }}</span>
            </el-descriptions-item>
          </el-descriptions>

          <div class="pi-drawer__section">票面明细（按费目分行，每行独立税率）</div>
          <el-table :data="detail.lines" size="mini">
            <el-table-column prop="seq" label="序" width="50" align="center" />
            <el-table-column label="费目" width="110" align="center">
              <template slot-scope="scope">{{ feeLabel(scope.row.feeType) }}</template>
            </el-table-column>
            <el-table-column prop="taxCode" label="税收分类编码" min-width="170" />
            <el-table-column label="税率" width="80" align="center">
              <template slot-scope="scope">{{ scope.row.taxRate == null ? '—' : scope.row.taxRate + '%' }}</template>
            </el-table-column>
            <el-table-column label="含税金额" width="110" align="right">
              <template slot-scope="scope">¥{{ money(scope.row.amount) }}</template>
            </el-table-column>
          </el-table>

          <div class="pi-drawer__section">操作记录（审计）</div>
          <el-table v-if="detail.auditLogs && detail.auditLogs.length" :data="detail.auditLogs" size="mini" border max-height="220">
            <el-table-column label="时间" width="140" align="center">
              <template slot-scope="scope">{{ formatTime(scope.row.createTime) }}</template>
            </el-table-column>
            <el-table-column label="动作" width="80" align="center">
              <template slot-scope="scope">{{ actionText(scope.row.actionType) }}</template>
            </el-table-column>
            <el-table-column prop="operator" label="操作人" width="90" align="center" />
            <el-table-column label="说明" min-width="220" show-overflow-tooltip>
              <template slot-scope="scope">
                {{ [scope.row.detail, scope.row.reason].filter(Boolean).join(' - ') || '—' }}
              </template>
            </el-table-column>
          </el-table>
          <div v-else class="pi-muted" style="font-size: 12px">暂无操作记录</div>

          <el-collapse style="margin-top: 16px">
            <el-collapse-item title="展开订单级明细（对账用）" name="details">
              <el-table :data="detail.details" size="mini" max-height="360">
                <el-table-column label="费目" width="100" align="center">
                  <template slot-scope="scope">{{ feeLabel(scope.row.feeType) }}</template>
                </el-table-column>
                <el-table-column label="金额" width="100" align="right">
                  <template slot-scope="scope">¥{{ money(scope.row.amount) }}</template>
                </el-table-column>
                <el-table-column label="站点" min-width="140" align="center" show-overflow-tooltip>
                  <template slot-scope="scope">{{ scope.row.stationName || ('站点 ' + scope.row.stationId) }}</template>
                </el-table-column>
                <el-table-column prop="bizOrderCode" label="订单号" min-width="180" show-overflow-tooltip />
              </el-table>
            </el-collapse-item>
          </el-collapse>
        </div>

        <div class="pi-drawer__footer">
          <el-button
            v-if="detail.record.pdfUrl"
            size="small"
            type="primary"
            icon="el-icon-download"
            @click="openPdf(detail.record)"
          >下载发票</el-button>
          <el-button
            v-if="canRetry"
            size="small"
            type="primary"
            icon="el-icon-refresh-left"
            @click="onRetry(detail.record)"
          >重试开票</el-button>
          <el-button
            v-if="canRed"
            size="small"
            type="danger"
            icon="el-icon-warning-outline"
            @click="openRed(detail.record)"
          >冲红</el-button>
          <el-button size="small" @click="detail.visible = false">关闭</el-button>
        </div>
      </div>
    </el-drawer>

    <!-- 冲红 -->
    <el-dialog title="发票冲红" :visible.sync="red.visible" width="460px" append-to-body>
      <el-alert
        type="warning"
        :closable="false"
        show-icon
        title="冲红会向税局作废对应金额，请确认后再操作"
        style="margin-bottom: 12px"
      />
      <el-form label-width="100px">
        <el-form-item label="发票金额">
          <span>¥{{ money(red.blueTotal) }}</span>
        </el-form-item>
        <el-form-item label="可冲金额">
          <span class="pi-warn">¥{{ money(red.remaining) }}</span>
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
import { recordPage, recordDetail, retryRecords, redFlush, recordAuditLogs } from '@/api/platformInvoice'

const STATE_TEXT = {
  '0': '未开票',
  '20': '开票中',
  '2': '已开票',
  '22': '开票失败',
  '4': '待发送',
  '30': '冲红中',
  '32': '冲红失败',
  '3': '已冲红'
}

export default {
  name: 'InvoiceRecordPanel',
  props: {
    month: { type: String, default: '' },
    merchantId: { type: [Number, String], default: '' },
    merchants: { type: Array, default: () => [] }
  },
  data() {
    return {
      loading: false,
      invoiceType: '',
      state: '',
      stateOptions: [
        { value: '0', label: '未开票' },
        { value: '20', label: '开票中' },
        { value: '2', label: '已开票' },
        { value: '22', label: '开票失败' },
        { value: '4', label: '待发送' },
        { value: '30', label: '冲红中' },
        { value: '32', label: '冲红失败' },
        { value: '3', label: '已冲红' }
      ],
      list: [],
      page: 1,
      limit: 10,
      total: 0,
      detail: { visible: false, record: null, lines: [], details: [], auditLogs: [] },
      red: { visible: false, loading: false, recordId: null, blueTotal: 0, remaining: 0, amount: 0, reason: '' }
    }
  },
  computed: {
    canRetry() {
      return this.detail.record &&
        this.detail.record.invoiceState === '22' &&
        this.btnAuthen.permsVerifAuthention(':platformInvoice:record:issue')
    },
    canRed() {
      const r = this.detail.record
      return !!r &&
        this.btnAuthen.permsVerifAuthention(':platformInvoice:record:red') &&
        r.invoiceType === 1 &&
        r.invoiceState === '2' &&
        Number(r.amountTotal) !== Number(r.redAmountTotal || 0)
    }
  },
  watch: {
    month() {
      this.page = 1
      this.getList()
    },
    merchantId() {
      this.page = 1
      this.getList()
    }
  },
  created() {
    this.getList()
  },
  methods: {
    money(v) {
      if (v === null || v === undefined || v === '') return '0.00'
      const n = Number(v)
      return Number.isNaN(n) ? String(v) : n.toFixed(2)
    },
    merchantName(id) {
      const hit = this.merchants.find(m => String(m.id) === String(id))
      return hit ? hit.name : `商户 ${id}`
    },
    formatTime(value) {
      if (!value) return '—'
      const d = new Date(value)
      if (Number.isNaN(d.getTime())) return String(value)
      const p = n => (n < 10 ? '0' + n : '' + n)
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
    },
    actionText(action) {
      const map = { ADJUST: '调整', ISSUE: '开票', RETRY: '重试', RED: '冲红' }
      return map[action] || action || '—'
    },
    feeLabel(feeType) {
      const map = { 1: '电费抽成', 2: '服务费抽成', 3: '通道费' }
      return map[feeType] || '费用'
    },
    stateText(state) {
      return STATE_TEXT[String(state)] || '—'
    },
    stateTag(state) {
      const s = String(state)
      if (s === '2' || s === '3') return 'success'
      if (s === '22' || s === '32') return 'danger'
      if (s === '20' || s === '30') return 'warning'
      return 'info'
    },
    getList() {
      this.loading = true
      recordPage({
        page: this.page,
        limit: this.limit,
        month: this.month || undefined,
        merchantId: this.merchantId || undefined,
        invoiceType: this.invoiceType === '' ? undefined : this.invoiceType,
        state: this.state || undefined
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
    reload() {
      this.page = 1
      this.getList()
    },
    resetFilter() {
      this.invoiceType = ''
      this.state = ''
      this.reload()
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
          this.detail.lines = (res.data && res.data.lines) || []
          this.detail.details = (res.data && res.data.details) || []
          this.detail.auditLogs = []
          this.detail.visible = true
          recordAuditLogs(row.id).then(logRes => {
            if (logRes.code === 200) {
              this.detail.auditLogs = logRes.data || []
            }
          })
        } else {
          this.$message.error(res.msg || '查询失败')
        }
      })
    },
    onRetry(row) {
      retryRecords([row.id]).then(res => {
        if (res.code === 200) {
          this.$message.success(res.msg || '已重试')
          this.detail.visible = false
          this.getList()
        } else {
          this.$message.error(res.msg || '重试失败')
        }
      })
    },
    openRed(row) {
      const remaining = Number(row.amountTotal || 0) - Number(row.redAmountTotal || 0)
      if (remaining <= 0) {
        this.$message.warning('该发票已全部冲红')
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
            this.detail.visible = false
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

<style lang="scss" scoped>
.pi-record__filter {
  margin-bottom: 12px;
}

.pi-amount {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.pi-red {
  color: #f56c6c;
}

.pi-warn {
  color: #e6a23c;
}

.pi-danger {
  color: #f56c6c;
}

.pi-muted {
  color: #909399;
  font-size: 12px;
}

.pi-record-drawer ::v-deep .el-drawer__body {
  padding: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.pi-drawer-wrap {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

.pi-drawer-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0 20px 16px;
}

.pi-invoice-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #f5f7fa;
  border-radius: 6px;
  padding: 14px 16px;
  margin-bottom: 16px;
}

.pi-invoice-head__no {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.pi-invoice-head__month {
  font-size: 12px;
  color: #909399;
  margin-top: 2px;
}

.pi-invoice-head__amount {
  font-size: 22px;
  font-weight: 600;
  color: #409eff;
}

.pi-drawer__footer {
  flex-shrink: 0;
  padding: 12px 20px;
  background: #fff;
  border-top: 1px solid #ebeef5;
  text-align: right;
}

.pi-drawer__section {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
  margin: 18px 0 8px;
}
</style>
