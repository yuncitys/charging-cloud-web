<template>
  <div class="pi-batch">
    <div class="pi-steps">
      <div class="pi-step">
        <span class="pi-step__no">1</span>
        <div class="pi-step__text">
          <div class="pi-step__title">生成账单</div>
          <div class="pi-step__desc">按上月已结算的订单汇总费用</div>
        </div>
      </div>
      <i class="el-icon-right pi-step__arrow" />
      <div class="pi-step">
        <span class="pi-step__no">2</span>
        <div class="pi-step__text">
          <div class="pi-step__title">核对金额</div>
          <div class="pi-step__desc">对费用有异议可调整开票金额</div>
        </div>
      </div>
      <i class="el-icon-right pi-step__arrow" />
      <div class="pi-step">
        <span class="pi-step__no">3</span>
        <div class="pi-step__text">
          <div class="pi-step__title">提交开票</div>
          <div class="pi-step__desc">一张票按费目逐行列示</div>
        </div>
      </div>
      <i class="el-icon-right pi-step__arrow" />
      <div class="pi-step">
        <span class="pi-step__no">4</span>
        <div class="pi-step__text">
          <div class="pi-step__title">下载发票</div>
          <div class="pi-step__desc">在「发票记录」查看或下载</div>
        </div>
      </div>
    </div>

    <div class="filter-container list-filter pi-toolbar">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent="reload">
        <el-form-item label="账单状态">
          <el-select v-model="status" clearable placeholder="全部" class="pi-toolbar__status" style="width: 150px" @change="reload">
            <el-option v-for="s in statusOptions" :key="s.value" :value="s.value" :label="s.label" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="reload">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':platformInvoice:batch:generate')"
            icon="el-icon-view"
            @click="onPreview"
          >预览账单</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':platformInvoice:batch:generate')"
            type="primary"
            icon="el-icon-document-add"
            @click="onGenerate"
          >生成本月账单</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':platformInvoice:record:issue')"
            type="success"
            icon="el-icon-s-promotion"
            :disabled="!readyBatches.length"
            @click="onIssueAll"
          >提交全部待开票（{{ readyBatches.length }}）</el-button>
        </el-form-item>
      </el-form>
      <div class="pi-toolbar__hint">账单按月生成，同一商户同一月份只生成一张账单、开一张发票</div>
    </div>

    <el-table
      v-loading="loading"
      class="pi-batch-table"
      :data="list"
      element-loading-text="加载中..."
      fit
      style="width: 100%"
    >
      <el-table-column label="月份" width="100" align="center">
        <template slot-scope="scope">{{ scope.row.invoiceMonth }}</template>
      </el-table-column>
      <el-table-column label="商户" min-width="180" align="left">
        <template slot-scope="scope">
          <div class="pi-merchant">{{ merchantName(scope.row.merchantId) }}</div>
          <div class="pi-merchant__id">ID {{ scope.row.merchantId }}</div>
        </template>
      </el-table-column>
      <el-table-column label="平台收取费用" min-width="260" align="left">
        <template slot-scope="scope">
          <div v-if="scope.row.lines && scope.row.lines.length" class="pi-fees">
            <div v-for="line in scope.row.lines" :key="line.id" class="pi-fee">
              <span class="pi-fee__dot" :class="'is-' + line.feeType" />
              <span class="pi-fee__label">{{ feeLabel(line.feeType) }}</span>
              <span class="pi-fee__amount">¥{{ money(line.amount) }}</span>
              <span class="pi-fee__rate">{{ rateText(line.taxRate) }}</span>
            </div>
          </div>
          <span v-else class="pi-muted">本月暂无应收取费用</span>
        </template>
      </el-table-column>
      <el-table-column label="应开票金额" width="150" align="right">
        <template slot-scope="scope">
          <div class="pi-amount">¥{{ money(scope.row.invoiceAmount) }}</div>
          <div
            v-if="Number(scope.row.adjustAmount || 0) !== 0"
            class="pi-adjust"
            :title="adjustTip(scope.row)"
          >
            已调整 {{ Number(scope.row.adjustAmount) > 0 ? '+' : '' }}{{ money(scope.row.adjustAmount) }}
            <span v-if="adjustTypeText(scope.row.adjustFeeType)">（{{ adjustTypeText(scope.row.adjustFeeType) }}）</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="120" align="center">
        <template slot-scope="scope">
          <span :class="['cell-normal', statusTag(scope.row.status) === 'danger' ? 'text-danger' : '']">{{ statusText(scope.row.status) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="商户确认" width="130" align="center">
        <template slot-scope="scope">
          <el-tooltip
            v-if="scope.row.confirmRemark || scope.row.confirmUser"
            :content="confirmTip(scope.row)"
            placement="top"
          >
            <span :class="['cell-normal', confirmTag(scope.row.confirmStatus) === 'danger' ? 'text-danger' : '']">{{ confirmText(scope.row.confirmStatus) }}</span>
          </el-tooltip>
          <span v-else :class="['cell-normal', confirmTag(scope.row.confirmStatus) === 'danger' ? 'text-danger' : '']">{{ confirmText(scope.row.confirmStatus) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="说明" min-width="260" align="left">
        <template slot-scope="scope">
          <div v-if="scope.row.status === 0" class="pi-reason">{{ reasonText(scope.row.notReadyReason) }}</div>
          <div v-else-if="scope.row.status === 4" class="pi-reason is-danger">{{ scope.row.notReadyReason || '渠道开票失败，可点击重试' }}</div>
          <div v-else-if="scope.row.status === 3" class="pi-muted">
            已开具，可在「发票记录」查看或下载
          </div>
          <div v-else-if="scope.row.status === 1 && Number(scope.row.confirmStatus) === 2" class="pi-reason is-danger">
            商户有异议，请核对/调整金额后重新推送
          </div>
          <div v-else-if="scope.row.status === 1 && Number(scope.row.confirmStatus) !== 1" class="pi-muted">
            等待商户确认金额（未确认不能提交开票）
          </div>
          <div v-else-if="scope.row.status === 1" class="pi-muted">商户已确认，可提交开票</div>
          <span v-else class="pi-muted">—</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="430" align="center" fixed="right">
        <template slot-scope="scope">
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':platformInvoice:batch:adjust') && scope.row.status === 1"
            size="mini"
            type="primary"
            icon="el-icon-edit"
            class="pi-op-btn"
            @click="openAdjust(scope.row)"
          >核对金额</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':platformInvoice:batch:confirm') && scope.row.status === 1 && Number(scope.row.confirmStatus) !== 1"
            size="mini"
            type="success"
            icon="el-icon-check"
            class="pi-op-btn"
            @click="onMerchantConfirm(scope.row)"
          >确认金额</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':platformInvoice:batch:confirm') && scope.row.status === 1 && Number(scope.row.confirmStatus) !== 2"
            size="mini"
            type="warning"
            icon="el-icon-question"
            class="pi-op-btn"
            @click="onMerchantObject(scope.row)"
          >有异议</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':platformInvoice:record:issue') && (scope.row.status === 1 || scope.row.status === 4)"
            size="mini"
            type="primary"
            icon="el-icon-s-promotion"
            class="pi-op-btn"
            :disabled="scope.row.status === 1 && Number(scope.row.confirmStatus) !== 1"
            :title="scope.row.status === 1 && Number(scope.row.confirmStatus) !== 1 ? '商户未确认账单，不能提交开票' : ''"
            @click="onIssue(scope.row)"
          >{{ scope.row.status === 4 ? '重试开票' : '提交开票' }}</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':platformInvoice:record:issue') && scope.row.status === 3"
            size="mini"
            type="primary"
            icon="el-icon-download"
            class="pi-op-btn"
            @click="onDownload(scope.row)"
          >下载发票</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':platformInvoice:batch:generate') && scope.row.status === 1"
            size="mini"
            type="danger"
            icon="el-icon-delete"
            class="pi-op-btn"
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

    <!-- 预览 / 生成结果 -->
    <el-dialog
      :title="preview.dryRun ? '本月账单预览（未落库）' : '本月账单已生成'"
      :visible.sync="preview.visible"
      width="760px"
      append-to-body
    >
      <el-table :data="preview.batches" size="mini" max-height="320">
        <el-table-column label="商户" min-width="160">
          <template slot-scope="scope">
            {{ merchantName(scope.row.merchantId) }}
            <span class="pi-muted">（ID {{ scope.row.merchantId }}）</span>
          </template>
        </el-table-column>
        <el-table-column label="费用明细" min-width="240">
          <template slot-scope="scope">
            <span v-if="scope.row.lines && scope.row.lines.length">
              {{ feeSummary(scope.row.lines) }}
            </span>
            <span v-else class="pi-muted">—</span>
          </template>
        </el-table-column>
        <el-table-column label="应开票金额" width="120" align="right">
          <template slot-scope="scope">¥{{ money(scope.row.invoiceAmount || scope.row.amountTotal) }}</template>
        </el-table-column>
      </el-table>
      <div v-if="preview.blocked.length" class="pi-blocked">
        <div class="pi-blocked__title">以下商户本月暂不可开票</div>
        <div v-for="item in preview.blocked" :key="item.merchantId" class="pi-blocked__item">
          <span class="pi-blocked__name">{{ merchantName(item.merchantId) }}</span>
          <span class="pi-blocked__reason">{{ reasonText((item.reasons || []).join(',')) }}</span>
        </div>
      </div>
      <span slot="footer">
        <el-button @click="preview.visible = false">{{ preview.dryRun ? '关闭' : '知道了' }}</el-button>
        <el-button v-if="preview.dryRun" type="primary" :loading="preview.generating" @click="onGenerate">
          确认生成
        </el-button>
      </span>
    </el-dialog>

    <!-- 核对金额 -->
    <el-drawer
      title="核对账单金额"
      :visible.sync="adjust.visible"
      direction="rtl"
      size="640px"
      append-to-body
      custom-class="pi-adjust-drawer"
    >
      <div class="pi-adjust-wrap">
        <div class="pi-adjust-scroll">
          <div class="pi-drawer__head">
            <div class="pi-drawer__month">{{ adjust.invoiceMonth }} 平台收取费用</div>
            <div class="pi-drawer__total">¥{{ money(adjust.amountTotal) }}</div>
          </div>

          <div class="pi-drawer__section">费用明细</div>
          <div class="pi-fees pi-fees--drawer">
            <div v-for="line in adjust.lines" :key="line.id" class="pi-fee">
              <span class="pi-fee__dot" :class="'is-' + line.feeType" />
              <span class="pi-fee__label">{{ feeLabel(line.feeType) }}</span>
              <span class="pi-fee__amount">¥{{ money(line.amount) }}</span>
              <span class="pi-fee__rate">{{ rateText(line.taxRate) }}</span>
            </div>
          </div>

          <div class="pi-drawer__section">调整开票金额</div>
          <el-input-number v-model="adjust.amount" :precision="2" :step="0.01" style="width: 100%" />
          <div class="pi-drawer__hint">正数加开、负数扣减；调整只影响开票金额，不改动结算台账。</div>

          <div class="pi-drawer__section">扣减/加开项目</div>
          <el-select v-model="adjust.feeType" style="width: 100%">
            <el-option value="auto" label="自动（从金额最大的费目开始）" />
            <el-option value="proportional" label="按比例分摊到各费目" />
            <el-option
              v-for="line in adjust.lines"
              :key="'opt-' + line.feeType"
              :value="String(line.feeType)"
              :label="feeLabel(line.feeType) + '（当前 ¥' + money(line.amount) + '）'"
            />
          </el-select>
          <div class="pi-drawer__hint">{{ adjustModeHint }}</div>

          <div class="pi-drawer__section">调整后票面金额</div>
          <el-table :data="adjustPreview" size="mini" border>
            <el-table-column label="费目" width="120" align="center">
              <template slot-scope="scope">{{ feeLabel(scope.row.feeType) }}</template>
            </el-table-column>
            <el-table-column label="原金额" width="110" align="right">
              <template slot-scope="scope">¥{{ money(scope.row.amount) }}</template>
            </el-table-column>
            <el-table-column label="调整后" align="right">
              <template slot-scope="scope">
                <span :class="scope.row.diff ? 'pi-adjust' : ''">¥{{ money(scope.row.next) }}</span>
              </template>
            </el-table-column>
          </el-table>
          <div v-if="adjustError" class="pi-drawer__error">{{ adjustError }}</div>

          <div class="pi-drawer__result">
            <span>调整后应开票金额</span>
            <b>¥{{ money(adjustInvoiceTotal) }}</b>
          </div>

          <div class="pi-drawer__section">调整原因</div>
          <el-input v-model="adjust.reason" type="textarea" :rows="3" maxlength="200" placeholder="必填，例如：3 月某笔订单抽成重复，扣减 0.50 元" />

          <div class="pi-drawer__section">调整记录（审计）</div>
          <el-table v-if="adjust.history.length" :data="adjust.history" size="mini" border max-height="240">
            <el-table-column label="时间" width="130" align="center">
              <template slot-scope="scope">{{ formatTime(scope.row.createTime) }}</template>
            </el-table-column>
            <el-table-column prop="operator" label="操作人" width="80" align="center" />
            <el-table-column label="调整额" width="130" align="right">
              <template slot-scope="scope">
                {{ Number(scope.row.afterAdjustAmount) > 0 ? '+' : '' }}{{ money(scope.row.afterAdjustAmount) }}
                <span class="pi-history-type">{{ adjustTypeText(scope.row.adjustFeeType) || '自动' }}</span>
              </template>
            </el-table-column>
            <el-table-column label="调整后应开票" width="100" align="right">
              <template slot-scope="scope">¥{{ money(scope.row.afterInvoiceAmount) }}</template>
            </el-table-column>
            <el-table-column prop="reason" label="原因" min-width="140" show-overflow-tooltip />
          </el-table>
          <div v-else class="pi-drawer__hint">暂无调整记录</div>

        </div>

        <div class="pi-adjust-footer">
          <el-button @click="adjust.visible = false">取消</el-button>
          <el-button type="primary" :loading="adjust.loading" @click="submitAdjust">保存调整</el-button>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import { batchPage, generateBatch, voidBatch, issueBatches, adjustBatch, adjustLogs, confirmBatch } from '@/api/platformInvoice'

const REASON_TEXT = {
  INFO_NOT_EFFECTIVE: '商户收票资料未生效，请先让商户在端内提交，平台到「商户收票资料」审核通过',
  MISSING_MAIN_SPLIT_MERCHANT: '站点分账配置缺少主分账方，请联系运营在「站点结算规则」补配后再生成',
  NO_MERCHANT_SPLIT: '该站点费用全部归平台，无需向商户开票',
  SPLIT_UNFINISHED: '平台分账尚未完成，等分账完成后再生成',
  NO_AMOUNT: '本月没有应向该商户收取的费用',
  SELF_INVOICE: '商户与平台为同一开票主体，无需开票',
  ADJUST_INVALID: '调整后金额需大于 0',
  TAX_NOT_CONFIGURED: '电费/服务费缺税率或税收分类编码：请到「商户开票档案」补齐该商户税率与编码，或在「开票主体」配置默认值',
  NEGATIVE_AMOUNT: '本月净额为负（退款多于收入），不能开蓝票；如已开过发票请到「发票记录」冲红'
}

export default {
  name: 'InvoiceBatchPanel',
  props: {
    month: { type: String, default: '' },
    merchantId: { type: [Number, String], default: '' },
    merchants: { type: Array, default: () => [] }
  },
  data() {
    return {
      loading: false,
      status: '',
      statusOptions: [
        { value: 0, label: '暂不可开票' },
        { value: 1, label: '待开票' },
        { value: 2, label: '开票中' },
        { value: 3, label: '已开票' },
        { value: 4, label: '开票失败' },
        { value: 5, label: '已作废' }
      ],
      list: [],
      page: 1,
      limit: 10,
      total: 0,
      preview: { visible: false, dryRun: false, generating: false, batches: [], blocked: [] },
      adjust: {
        visible: false, loading: false, batchId: null, invoiceMonth: '',
        amountTotal: 0, amount: 0, reason: '', feeType: 'auto', lines: [], history: []
      }
    }
  },
  computed: {
    adjustModeHint() {
      if (this.adjust.feeType === 'proportional') {
        return '扣减额按各费目金额比例分摊，每行保留 0.01 元'
      }
      if (this.adjust.feeType === 'auto') {
        return '默认从金额最大的费目开始扣减，扣完再扣下一项'
      }
      const line = (this.adjust.lines || []).find(l => String(l.feeType) === String(this.adjust.feeType))
      if (!line) return ''
      const room = Math.max(Number(line.amount) - 0.01, 0)
      return `仅调整「${this.feeLabel(line.feeType)}」，该项最多可扣 ¥${this.money(room)}`
    },
    adjustPreview() {
      const lines = (this.adjust.lines || []).map(l => ({
        feeType: l.feeType,
        amount: Number(l.amount),
        next: Number(l.amount),
        diff: false
      }))
      const delta = Number(this.adjust.amount || 0)
      if (!delta || !lines.length) return lines

      const mode = this.adjust.feeType
      if (mode !== 'auto' && mode !== 'proportional') {
        const target = lines.find(l => String(l.feeType) === String(mode))
        if (target) {
          target.next = Number((target.next + delta).toFixed(2))
          target.diff = true
        }
        return lines
      }
      if (mode === 'proportional') {
        const total = lines.reduce((sum, l) => sum + l.amount, 0)
        if (total <= 0) return lines
        let allocated = 0
        lines.forEach((line, index) => {
          const part = index === lines.length - 1
            ? Number((delta - allocated).toFixed(2))
            : Number((delta * line.amount / total).toFixed(2))
          allocated += part
          line.next = Number((line.next + part).toFixed(2))
          line.diff = true
        })
        return lines
      }
      // auto：从大到小扣
      const ordered = lines.slice().sort((a, b) => b.amount - a.amount)
      let remaining = delta
      ordered.forEach(line => {
        if (remaining === 0) return
        if (remaining > 0) {
          line.next = Number((line.next + remaining).toFixed(2))
          remaining = 0
        } else {
          const room = Math.max(line.next - 0.01, 0)
          if (room <= 0) return
          const take = Math.min(-remaining, room)
          line.next = Number((line.next - take).toFixed(2))
          remaining = Number((remaining + take).toFixed(2))
        }
        line.diff = true
      })
      return lines
    },
    adjustInvoiceTotal() {
      return this.adjustPreview.reduce((sum, l) => sum + Number(l.next || 0), 0)
    },
    adjustError() {
      if (this.adjustPreview.some(l => l.next < 0.01)) {
        return '存在调整后不足 0.01 元的费目，请减小调整金额或更换扣减项目'
      }
      if (this.adjustInvoiceTotal <= 0) {
        return '调整后应开票金额必须大于 0'
      }
      return ''
    },
    readyBatches() {
      // 只有「商户已确认」的账单（或失败重试）可提交；待确认/有异议不能提交
      return this.list.filter(b => b.status === 4 ||
        (b.status === 1 && Number(b.confirmStatus) === 1))
    },
    displayList() {
      if (this.showIdle) {
        return this.list
      }
      return this.list.filter(b => !this.isIdle(b))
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
    adjustTip(row) {
      const parts = []
      if (row.adjustReason) parts.push(`原因：${row.adjustReason}`)
      if (row.updateUser) parts.push(`操作人：${row.updateUser}`)
      if (row.updateTime) parts.push(`时间：${this.formatTime(row.updateTime)}`)
      return parts.join('  ')
    },
    confirmText(status) {
      const map = { 0: '待确认', 1: '已确认', 2: '有异议' }
      if (status === null || status === undefined) return '待确认'
      return map[Number(status)] || '待确认'
    },
    confirmTag(status) {
      const map = { 0: 'info', 1: 'success', 2: 'danger' }
      if (status === null || status === undefined) return 'info'
      return map[Number(status)] || 'info'
    },
    adjustTypeText(feeType) {
      if (feeType === null || feeType === undefined) return ''
      if (Number(feeType) === 0) return '按比例'
      return this.feeLabel(Number(feeType))
    },
    feeLabel(feeType) {
      const map = { 1: '电费抽成', 2: '服务费抽成', 3: '通道费' }
      return map[feeType] || '费用'
    },
    rateText(rate) {
      if (rate === null || rate === undefined) return ''
      return `${Number(rate)}%`
    },
    feeSummary(lines) {
      return (lines || []).map(l => `${this.feeLabel(l.feeType)} ¥${this.money(l.amount)}`).join('；')
    },
    statusText(status) {
      const map = { 0: '暂不可开票', 1: '待开票', 2: '开票中', 3: '已开票', 4: '开票失败', 5: '已作废' }
      return map[status] || '—'
    },
    statusTag(status) {
      if (status === 3) return 'success'
      if (status === 4) return 'danger'
      if (status === 0 || status === 2) return 'warning'
      if (status === 5) return 'info'
      return ''
    },
    reasonText(reasons) {
      if (!reasons) return '—'
      return String(reasons)
        .split(',')
        .filter(Boolean)
        .map(r => REASON_TEXT[r] || r)
        .join('；')
    },
    getList() {
      this.loading = true
      batchPage({
        page: this.page,
        limit: this.limit,
        month: this.month || undefined,
        merchantId: this.merchantId || undefined,
        status: this.status === '' ? undefined : this.status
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
      this.status = ''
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
    onPreview() {
      this.generate(true)
    },
    onGenerate() {
      this.generate(false)
    },
    generate(dryRun) {
      this.preview.generating = true
      const merchantIds = this.merchantId ? [this.merchantId] : null
      generateBatch(this.month, dryRun, merchantIds)
        .then(res => {
          if (res.code !== 200) {
            this.$message.error(res.msg || '生成失败')
            return
          }
          const data = res.data || {}
          this.preview = {
            visible: true,
            dryRun: !!data.dryRun,
            generating: false,
            batches: data.batches || [],
            // 本月无应收费用的商户不进「不可开票」清单，避免噪音
            blocked: (data.blocked || []).filter(
              item => (item.reasons || []).indexOf('NO_AMOUNT') < 0
            )
          }
          this.$message.success(
            dryRun
              ? `本月将生成 ${(data.batches || []).length} 笔账单`
              : (res.msg || '生成完成')
          )
          if (!dryRun) {
            this.reload()
            this.$emit('changed')
          }
        })
        .catch(() => {
          this.preview.generating = false
        })
    },
    confirmTip(row) {
      const parts = []
      if (row.confirmUser) parts.push('确认人：' + row.confirmUser)
      if (row.confirmRemark) parts.push(row.confirmRemark)
      return parts.join('；')
    },
    onMerchantConfirm(row) {
      this.$confirm(
        `确认「${this.merchantName(row.merchantId)} - ${row.invoiceMonth}」应开票金额 ¥${this.money(row.invoiceAmount)} 无误？确认后将以当前账号记录确认人。`,
        '确认账单',
        { type: 'warning', confirmButtonText: '确认', cancelButtonText: '取消' }
      )
        .then(() => confirmBatch(row.id, true, undefined, row.merchantId))
        .then(res => {
          if (res && res.code === 200) {
            this.$message.success(res.msg || '已确认')
            this.reload()
            this.$emit('changed')
          } else if (res) {
            this.$message.error(res.msg || '确认失败')
          }
        })
        .catch(() => {})
    },
    onMerchantObject(row) {
      this.$prompt('请填写异议说明（必填），平台会核对后重新推送账单', '提出异议', {
        inputType: 'textarea',
        inputValidator: value => !!(value && String(value).trim()) || '请填写异议说明',
        confirmButtonText: '提交异议',
        cancelButtonText: '取消'
      })
        .then(({ value }) => confirmBatch(row.id, false, String(value).trim(), row.merchantId))
        .then(res => {
          if (res && res.code === 200) {
            this.$message.success(res.msg || '已提交异议')
            this.reload()
            this.$emit('changed')
          } else if (res) {
            this.$message.error(res.msg || '提交失败')
          }
        })
        .catch(() => {})
    },
    onIssue(row) {
      this.$confirm(
        `确认对「${this.merchantName(row.merchantId)} - ${row.invoiceMonth}」提交开票？应开票金额 ¥${this.money(row.invoiceAmount)}。`,
        '提交开票',
        { type: 'warning', confirmButtonText: '确认开票' }
      )
        .then(() => issueBatches([row.id]))
        .then(res => {
          if (res && res.code === 200) {
            this.$message.success(res.msg || '已提交')
            this.reload()
            this.$emit('changed')
          } else if (res) {
            this.$message.error(res.msg || '提交失败')
          }
        })
        .catch(() => {})
    },
    onIssueAll() {
      const ids = this.readyBatches.map(b => b.id)
      const total = this.readyBatches.reduce((sum, b) => sum + Number(b.invoiceAmount || 0), 0)
      this.$confirm(
        `将提交 ${ids.length} 笔账单，合计 ¥${this.money(total)}。确认提交开票？`,
        '批量提交开票',
        { type: 'warning', confirmButtonText: '确认提交' }
      )
        .then(() => issueBatches(ids))
        .then(res => {
          if (res && res.code === 200) {
            this.$message.success(res.msg || '已提交')
            this.reload()
            this.$emit('changed')
          } else if (res) {
            this.$message.error(res.msg || '提交失败')
          }
        })
        .catch(() => {})
    },
    onDownload(row) {
      this.$emit('go-download', row)
      this.$message.info('请到「发票记录」页签下载该发票')
    },
    onVoid(row) {
      this.$confirm(
        `作废「${this.merchantName(row.merchantId)} - ${row.invoiceMonth}」这笔账单？作废后需重新生成。`,
        '作废账单',
        { type: 'warning' }
      )
        .then(() => voidBatch(row.id))
        .then(res => {
          if (res && res.code === 200) {
            this.$message.success('已作废')
            this.reload()
            this.$emit('changed')
          } else if (res) {
            this.$message.error(res.msg || '作废失败')
          }
        })
        .catch(() => {})
    },
    openAdjust(row) {
      this.adjust = {
        visible: true,
        loading: false,
        batchId: row.id,
        invoiceMonth: row.invoiceMonth,
        amountTotal: Number(row.amountTotal || 0),
        amount: Number(row.adjustAmount || 0),
        reason: row.adjustReason || '',
        feeType: row.adjustFeeType === null || row.adjustFeeType === undefined ||
          Number(row.adjustFeeType) === -1
          ? 'auto'
          : (Number(row.adjustFeeType) === 0 ? 'proportional' : String(row.adjustFeeType)),
        lines: row.lines || [],
        history: []
      }
      adjustLogs(row.id).then(res => {
        if (res.code === 200) {
          this.adjust.history = res.data || []
        }
      })
    },
    submitAdjust() {
      if (!this.adjust.reason || !this.adjust.reason.trim()) {
        this.$message.warning('请填写调整原因')
        return
      }
      if (this.adjustError) {
        this.$message.warning(this.adjustError)
        return
      }
      const feeType = this.adjust.feeType === 'auto'
        ? undefined
        : (this.adjust.feeType === 'proportional' ? 0 : Number(this.adjust.feeType))
      this.adjust.loading = true
      adjustBatch(this.adjust.batchId, this.adjust.amount, this.adjust.reason.trim(), feeType)
        .then(res => {
          if (res.code === 200) {
            this.$message.success(res.msg || '调整成功')
            this.adjust.visible = false
            this.reload()
            this.$emit('changed')
          } else {
            this.$message.error(res.msg || '调整失败')
          }
        })
        .finally(() => {
          this.adjust.loading = false
        })
    }
  }
}
</script>

<style lang="scss" scoped>
.pi-steps {
  display: flex;
  align-items: center;
  background: #f5f7fa;
  border-radius: 6px;
  padding: 12px 16px;
  margin-bottom: 12px;
}

.pi-step {
  display: flex;
  align-items: center;
  flex: 1;
}

.pi-step__no {
  width: 22px;
  height: 22px;
  line-height: 22px;
  text-align: center;
  border-radius: 50%;
  background: #409eff;
  color: #fff;
  font-size: 12px;
  margin-right: 8px;
  flex-shrink: 0;
}

.pi-step__title {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
}

.pi-step__desc {
  font-size: 12px;
  color: #909399;
}

.pi-step__arrow {
  color: #c0c4cc;
  margin: 0 8px;
}

.pi-toolbar {
  margin-bottom: 12px;
}

.pi-batch-table ::v-deep .el-table__fixed-right .cell {
  white-space: nowrap;
}

.pi-op-btn {
  margin-left: 6px;
  padding-left: 8px;
  padding-right: 8px;
}

.pi-op-btn:first-child {
  margin-left: 0;
}

.pi-toolbar__status {
  width: 150px;
}

.pi-toolbar__hint {
  font-size: 12px;
  color: #909399;
}

.pi-merchant {
  font-size: 13px;
  color: #303133;
}

.pi-merchant__id {
  font-size: 12px;
  color: #909399;
}

.pi-fees {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.pi-fees--drawer {
  background: #f5f7fa;
  border-radius: 6px;
  padding: 10px 12px;
}

.pi-fee {
  display: flex;
  align-items: center;
  font-size: 13px;
  color: #606266;
  line-height: 1.9;
}

.pi-fee__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  margin-right: 8px;
  background: #909399;

  &.is-1 {
    background: #409eff;
  }
  &.is-2 {
    background: #67c23a;
  }
  &.is-3 {
    background: #e6a23c;
  }
}

.pi-fee__label {
  width: 84px;
  color: #606266;
}

.pi-fee__amount {
  font-weight: 600;
  color: #303133;
  margin-right: 8px;
}

.pi-fee__rate {
  font-size: 12px;
  color: #909399;
}

.pi-amount {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.pi-adjust {
  font-size: 12px;
  color: #e6a23c;
}

.pi-reason {
  font-size: 12px;
  color: #e6a23c;
  line-height: 1.6;

  &.is-danger {
    color: #f56c6c;
  }
}

.pi-muted {
  color: #909399;
  font-size: 12px;
}

.pi-danger {
  color: #f56c6c;
}

.pi-blocked {
  margin-top: 14px;
  background: #fdf6ec;
  border-radius: 6px;
  padding: 10px 12px;
}

.pi-blocked__title {
  font-size: 13px;
  font-weight: 600;
  color: #e6a23c;
  margin-bottom: 6px;
}

.pi-blocked__item {
  font-size: 12px;
  color: #606266;
  line-height: 1.8;
}

.pi-blocked__name {
  font-weight: 600;
  margin-right: 6px;
}

.pi-adjust-drawer ::v-deep .el-drawer__body {
  padding: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.pi-adjust-wrap {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

.pi-adjust-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0 20px 16px;
}

.pi-adjust-footer {
  flex-shrink: 0;
  padding: 12px 20px;
  background: #fff;
  border-top: 1px solid #ebeef5;
  text-align: right;
}

.pi-drawer__head {
  background: #f5f7fa;
  border-radius: 6px;
  padding: 14px 16px;
  margin-bottom: 16px;
}

.pi-drawer__month {
  font-size: 12px;
  color: #909399;
}

.pi-drawer__total {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  margin-top: 4px;
}

.pi-drawer__section {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
  margin: 16px 0 8px;
}

.pi-drawer__hint {
  font-size: 12px;
  color: #909399;
  margin-top: 6px;
  line-height: 1.6;
}

.pi-history-type {
  margin-left: 4px;
  font-size: 11px;
  color: #909399;
}

.pi-drawer__error {
  margin-top: 8px;
  font-size: 12px;
  color: #e65050;
}

.pi-drawer__result {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 14px;
  padding: 10px 14px;
  background: #ecf5ff;
  border-radius: 6px;
  font-size: 13px;
  color: #606266;

  b {
    font-size: 18px;
    color: #409eff;
  }
}

.pi-drawer__actions {
  margin-top: 20px;
  text-align: right;
}
</style>
