<template>
  <div class="app-container invoice-detail">
    <div class="filter-container">
      <el-button type="primary" icon="el-icon-back" @click="handleBack">返回</el-button>
      <el-button
        v-if="canIssue"
        type="primary"
        icon="el-icon-s-promotion"
        style="margin-left: 12px;"
        :loading="acting"
        @click="handleIssue"
      >{{ isRetry ? '重新开票' : '开票' }}</el-button>
      <el-button
        v-if="isIssuing"
        type="warning"
        icon="el-icon-refresh"
        style="margin-left: 12px;"
        :loading="acting"
        @click="handleUpdateIssue"
      >更新开票信息</el-button>
      <el-button
        v-if="isRedIssuing"
        type="warning"
        icon="el-icon-refresh"
        style="margin-left: 12px;"
        :loading="acting"
        @click="handleUpdateRed"
      >更新冲红信息</el-button>
      <el-button
        v-if="canReject"
        type="danger"
        plain
        icon="el-icon-close"
        style="margin-left: 12px;"
        :loading="acting"
        @click="handleReject"
      >驳回</el-button>
      <el-button
        v-if="canResend"
        type="success"
        icon="el-icon-message"
        style="margin-left: 12px;"
        :loading="acting"
        @click="handleResend"
      >重发给用户</el-button>
      <el-button
        v-if="detail.invoicePdfUrl"
        type="success"
        icon="el-icon-download"
        style="margin-left: 12px;"
        @click="downloadPdf"
      >下载发票</el-button>
      <el-button icon="el-icon-refresh" style="margin-left: 12px;" @click="loadAll">刷新</el-button>
    </div>

    <div v-loading="loading">
      <el-divider content-position="left">基础信息</el-divider>
      <el-form label-position="left" label-width="140px" size="mini">
        <el-row :gutter="20">
          <el-col :span="12"><el-form-item label="商户"><span>{{ text(detail.merchantName || detail.merchantId) }}</span></el-form-item></el-col>
          <el-col :span="12">
            <el-form-item label="开票状态">
              <el-tag :type="stateTagType" effect="dark" size="small">{{ stateText }}</el-tag>
            </el-form-item>
          </el-col>
          <el-col :span="12"><el-form-item label="发票类型"><span>{{ invoiceTypeText }}</span></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="发票号"><span class="mono">{{ text(detail.invoiceNo) }}</span></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="申请时间"><span>{{ timeText(detail.createTime) }}</span></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="开票时间"><span>{{ timeText(detail.invoiceTime) }}</span></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="开票流水号"><span class="mono">{{ text(detail.invoiceSerialNo) }}</span></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="渠道单号"><span class="mono">{{ text(detail.invoiceOrderNum) }}</span></el-form-item></el-col>
          <el-col v-if="detail.invoiceRote" :span="24">
            <el-form-item label="失败原因 / 备注">
              <span :class="isFailed ? 'text-danger' : ''">{{ detail.invoiceRote }}</span>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <el-divider content-position="left">费用信息</el-divider>
      <el-form label-position="left" label-width="140px" size="mini">
        <el-row :gutter="20">
          <el-col :span="8"><el-form-item label="电费"><span>{{ yuan(detail.electricityPrice) }}</span></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="服务费"><span>{{ yuan(detail.servicePrice) }}</span></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="税额"><span>{{ yuan(detail.invoiceTaxPrice) }}</span></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="不含税金额"><span>{{ yuan(detail.invoiceExTaxPrice) }}</span></el-form-item></el-col>
          <el-col :span="8">
            <el-form-item label="开票总额">
              <span class="amount-highlight">{{ yuan(detail.invoicePrice) }}</span>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <el-divider content-position="left">购方信息</el-divider>
      <el-form label-position="left" label-width="140px" size="mini">
        <el-row :gutter="20">
          <el-col :span="12"><el-form-item label="发票抬头"><span>{{ text(detail.buyerTaxName) }}</span></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="税号"><span class="mono">{{ text(detail.buyerTaxNum) }}</span></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="发票性质"><span>{{ buyerPropertyText }}</span></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="收票邮箱"><span>{{ text(detail.buyerEmail) }}</span></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="手机号"><span>{{ text(detail.buyerTel) }}</span></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="注册地址"><span>{{ text(detail.buyerAddress) }}</span></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="开户行"><span>{{ text(detail.buyerBank) }}</span></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="银行账号"><span class="mono">{{ text(detail.buyerBankNum) }}</span></el-form-item></el-col>
        </el-row>
      </el-form>

      <el-divider content-position="left">发票文件</el-divider>
      <el-form label-position="left" label-width="140px" size="mini">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="PDF 文件">
              <span v-if="detail.invoicePdfUrl">
                <el-button type="text" icon="el-icon-download" @click="downloadPdf">下载 / 查看</el-button>
              </span>
              <span v-else class="text-muted">未生成</span>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <el-divider content-position="left">票面明细（开票时点快照）</el-divider>
      <el-table v-if="lines.length" v-loading="lineLoading" :data="lines" size="mini" border>
        <el-table-column label="费目" width="90" align="center">
          <template slot-scope="scope">{{ scope.row.feeType === 1 ? '电费' : (scope.row.feeType === 2 ? '服务费' : '-') }}</template>
        </el-table-column>
        <el-table-column prop="goodsName" label="票面名称" width="130" />
        <el-table-column label="税率" width="80" align="center">
          <template slot-scope="scope">{{ scope.row.taxRate != null ? scope.row.taxRate + '%' : '-' }}</template>
        </el-table-column>
        <el-table-column prop="taxCode" label="发票项目（税收分类编码）" min-width="220" show-overflow-tooltip />
        <el-table-column prop="amount" label="含税金额(元)" width="120" align="right" />
        <el-table-column prop="amountExTax" label="不含税(元)" width="110" align="right" />
        <el-table-column prop="amountTax" label="税额(元)" width="100" align="right" />
      </el-table>
      <div v-if="!lineLoading && lineError" class="text-danger" style="padding: 10px 0;">
        票面明细加载失败，请稍后重试或刷新页面。
      </div>
    </div>
  </div>
</template>

<script>
import {
  getInvoiceRecordInfo,
  invoiceRecordLines,
  electronInvoiceById,
  updateElectron,
  updateRedApplyElectron,
  resendPush,
  rejectInvoiceRecord
} from '@/api/invoice'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'invoiceRecordDetail',
  data() {
    return {
      id: '',
      loading: false,
      detail: {},
      lines: [],
      lineLoading: false,
      lineError: false,
      acting: false
    }
  },
  computed: {
    stateText() {
      const state = this.detail.invoiceState
      if (state === null || state === undefined || state === '') return '-'
      return this.$dict.formatDictLabel('invoice_state', String(state)) || state
    },
    stateTagType() {
      const state = String(this.detail.invoiceState)
      if (state === '2') return 'success'
      if (state === '20' || state === '30') return 'warning'
      if (state === '22' || state === '32') return 'danger'
      if (state === '3' || state === '4') return 'info'
      if (state === '5') return 'danger'
      return 'primary'
    },
    canIssue() {
      const state = String(this.detail.invoiceState)
      if (state !== '0' && state !== '22') return false
      return this.btnAuthen && this.btnAuthen.permsVerifAuthention(':invoice:electronInvoiceById')
    },
    isRetry() {
      return String(this.detail.invoiceState) === '22'
    },
    isIssuing() {
      return String(this.detail.invoiceState) === '20'
    },
    isRedIssuing() {
      return String(this.detail.invoiceState) === '30'
    },
    canReject() {
      const state = String(this.detail.invoiceState)
      if (state !== '0' && state !== '22') return false
      return this.btnAuthen && this.btnAuthen.permsVerifAuthention(':invoiceRecord:reject')
    },
    canResend() {
      return String(this.detail.invoiceState) === '2'
    },
    isFailed() {
      const state = String(this.detail.invoiceState)
      return state === '22' || state === '32'
    },
    invoiceTypeText() {
      const type = this.detail.invoiceType
      if (type === null || type === undefined || type === '') return '-'
      return this.$dict.formatDictLabel('invoice_type', String(type)) || (Number(type) === 1 ? '蓝票' : '红票')
    },
    buyerPropertyText() {
      const property = String(this.detail.buyerProperty)
      if (property === '1') return '个人'
      if (property === '2') return '企业'
      return '-'
    }
  },
  created() {
    this.id = this.$route.params.id
    this.loadAll()
  },
  methods: {
    loadAll() {
      if (!this.id) {
        this.$message.error('缺少发票ID')
        return
      }
      this.loading = true
      getInvoiceRecordInfo(this.id).then(res => {
        this.loading = false
        if (res && Number(res.code) === 200) {
          this.detail = res.data || {}
        } else {
          this.$message.error((res && res.msg) || '加载失败')
        }
      }).catch(() => {
        this.loading = false
        this.$message.error('加载失败，请稍后重试')
      })
      this.loadLines()
    },
    loadLines() {
      this.lineLoading = true
      this.lineError = false
      invoiceRecordLines(this.id).then(res => {
        this.lines = (res && res.data) || []
      }).catch(() => {
        this.lines = []
        this.lineError = true
      }).finally(() => {
        this.lineLoading = false
      })
    },
    handleIssue() {
      const action = this.isRetry ? '重新开票' : '开票'
      this.$confirm(`确认对发票 ${this.detail.invoiceNo || this.detail.invoiceSerialNo || this.id} 执行${action}？`, action, {
        type: 'warning'
      }).then(() => {
        this.acting = true
        electronInvoiceById([this.id]).then(res => {
          this.acting = false
          if (res && Number(res.code) === 200) {
            this.$message.success(res.msg || `${action}已提交`)
            this.loadAll()
          } else {
            this.$message.error((res && res.msg) || `${action}失败`)
          }
        }).catch(() => {
          this.acting = false
          this.$message.error(`${action}失败，请稍后重试`)
        })
      }).catch(() => {})
    },
    handleUpdateIssue() {
      this.acting = true
      updateElectron(this.id).then(res => {
        this.acting = false
        if (res && Number(res.code) === 200) {
          this.$message.success(res.msg || '更新成功')
          this.loadAll()
        } else {
          this.$message.error((res && res.msg) || '更新失败')
        }
      }).catch(() => {
        this.acting = false
        this.$message.error('更新失败，请稍后重试')
      })
    },
    handleUpdateRed() {
      this.acting = true
      updateRedApplyElectron(this.id).then(res => {
        this.acting = false
        if (res && Number(res.code) === 200) {
          this.$message.success(res.msg || '更新成功')
          this.loadAll()
        } else {
          this.$message.error((res && res.msg) || '更新失败')
        }
      }).catch(() => {
        this.acting = false
        this.$message.error('更新失败，请稍后重试')
      })
    },
    handleReject() {
      this.$prompt('请填写驳回原因（会展示给用户）', '驳回开票申请', {
        inputType: 'textarea',
        inputPlaceholder: '2~200 字',
        inputValidator: (value) => {
          const text = (value || '').trim()
          if (text.length < 2) return '驳回原因至少 2 个字'
          if (text.length > 200) return '驳回原因最多 200 个字'
          return true
        }
      }).then(({ value }) => {
        this.acting = true
        rejectInvoiceRecord({ id: this.id, reason: value.trim() }).then(res => {
          this.acting = false
          if (res && Number(res.code) === 200) {
            this.$message.success(res.msg || '已驳回')
            this.loadAll()
          } else {
            this.$message.error((res && res.msg) || '驳回失败')
          }
        }).catch(() => {
          this.acting = false
          this.$message.error('驳回失败，请稍后重试')
        })
      }).catch(() => {})
    },
    handleResend() {
      this.$confirm('确认重新把发票发送给用户（邮箱/渠道）？', '重发发票', { type: 'warning' }).then(() => {
        this.acting = true
        resendPush(this.id).then(res => {
          this.acting = false
          if (res && Number(res.code) === 200) {
            this.$message.success(res.msg || '已提交重发')
            this.loadAll()
          } else {
            this.$message.error((res && res.msg) || '重发失败')
          }
        }).catch(() => {
          this.acting = false
          this.$message.error('重发失败，请稍后重试')
        })
      }).catch(() => {})
    },
    downloadPdf() {
      if (!this.detail.invoicePdfUrl) {
        this.$message.warning('发票文件还未生成')
        return
      }
      window.open(this.detail.invoicePdfUrl)
    },
    handleBack() {
      this.$router.push('/finance/invoiceRecord')
    },
    text(value) {
      return value === null || value === undefined || value === '' ? '—' : value
    },
    yuan(fen) {
      if (fen === null || fen === undefined || fen === '') return '—'
      const value = Number(fen)
      return isNaN(value) ? fen : (value / 100).toFixed(2) + ' 元'
    },
    timeText(value) {
      if (!value) return '—'
      return String(value).replace('T', ' ').replace(/\.\d+Z?$/, '').slice(0, 19)
    }
  }
}
</script>

<style lang="scss" scoped>
.invoice-detail {
  .filter-container {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }

  .amount-highlight {
    color: #0184ff;
    font-size: 18px;
    font-weight: 600;
  }

  .mono {
    font-family: Menlo, Consolas, monospace;
  }

  .text-danger {
    color: #f56c6c;
  }

  .text-muted {
    color: #909399;
  }
}
</style>
