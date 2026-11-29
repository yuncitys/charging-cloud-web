<template>
  <div class="app-container platform-invoice-page">
    <el-alert
      class="pi-tip"
      type="info"
      :closable="false"
      show-icon
      title="这里按月汇总「平台向本站收取的费用」，并按费目开具发票"
      description="费用分三种：电费抽成、服务费抽成、通道费。每月生成一张账单、开一张发票，发票里会按费目逐行列出金额与税率。流程：先生成账单 → 核对金额（有异议可调整）→ 提交开票 → 下载发票。"
    />

    <div class="filter-container pi-filter">
      <el-form :inline="true" label-width="auto">
        <el-form-item label="开票月份">
          <el-date-picker
            v-model="month"
            type="month"
            value-format="yyyy-MM"
            :clearable="false"
            placeholder="选择月份"
            style="width: 160px"
            @change="onMonthChange"
          />
        </el-form-item>
        <el-form-item label="商户">
          <el-select v-model="merchantId" clearable filterable placeholder="全部商户" style="width: 220px" @change="onMonthChange">
            <el-option v-for="m in merchantList" :key="m.id" :value="m.id" :label="m.name" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="el-icon-refresh" @click="reloadAll">刷新</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-row :gutter="12" class="pi-summary">
      <el-col :span="6">
        <div class="summary-card">
          <div class="summary-label">本月平台收取费用</div>
          <div class="summary-value">¥{{ money(summary.feeTotal) }}</div>
          <div class="summary-sub">{{ summary.merchantCount || 0 }} 个商户</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="summary-card">
          <div class="summary-label">本月应开票金额</div>
          <div class="summary-value primary">¥{{ money(summary.invoiceTotal) }}</div>
          <div class="summary-sub">含调整金额</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="summary-card">
          <div class="summary-label">已开票金额</div>
          <div class="summary-value success">¥{{ money(summary.invoicedTotal) }}</div>
          <div class="summary-sub">已开票 / 已作废以外</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="summary-card">
          <div class="summary-label">待处理</div>
          <div class="summary-value warn">{{ summary.pendingCount || 0 }} 笔</div>
          <div class="summary-sub">
            <span v-if="summary.blockedCount">暂不可开票 {{ summary.blockedCount }}</span>
            <span v-if="summary.failedCount"> · 开票失败 {{ summary.failedCount }}</span>
            <span v-if="!summary.blockedCount && !summary.failedCount">无异常</span>
          </div>
        </div>
      </el-col>
    </el-row>

    <el-tabs v-model="activeTab" type="card" @tab-click="onTabClick">
      <el-tab-pane label="账单与开票" name="batch">
        <invoice-batch-panel
          ref="batchPanel"
          :month="month"
          :merchant-id="merchantId"
          :merchants="merchantList"
          @changed="loadSummary"
        />
      </el-tab-pane>
      <el-tab-pane label="发票记录" name="record">
        <invoice-record-panel
          :month="month"
          :merchant-id="merchantId"
          :merchants="merchantList"
        />
      </el-tab-pane>
      <el-tab-pane v-if="canSetting" label="设置（平台）" name="setting">
        <el-tabs v-model="settingTab" type="border-card">
          <el-tab-pane v-if="canConfig" label="开票主体" name="config">
            <invoice-config-panel v-if="loaded.setting" />
          </el-tab-pane>
          <el-tab-pane v-if="canAudit" label="商户收票资料" name="merchant">
            <merchant-info-panel v-if="loaded.setting && settingTab === 'merchant'" />
          </el-tab-pane>
        </el-tabs>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script>
import InvoiceConfigPanel from './components/InvoiceConfigPanel.vue'
import InvoiceBatchPanel from './components/InvoiceBatchPanel.vue'
import InvoiceRecordPanel from './components/InvoiceRecordPanel.vue'
import MerchantInfoPanel from './components/MerchantInfoPanel.vue'
import { batchSummary } from '@/api/platformInvoice'
import { getMerchant } from '@/api/merchant/merchant'

export default {
  name: 'PlatformInvoice',
  components: {
    InvoiceConfigPanel,
    InvoiceBatchPanel,
    InvoiceRecordPanel,
    MerchantInfoPanel
  },
  data() {
    const now = new Date()
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const pad = n => (n < 10 ? '0' + n : '' + n)
    return {
      activeTab: 'batch',
      settingTab: 'config',
      month: `${lastMonth.getFullYear()}-${pad(lastMonth.getMonth() + 1)}`,
      merchantId: '',
      merchantList: [],
      summary: {},
      loaded: { setting: false }
    }
  },
  computed: {
    // 「设置」属于平台操作范围，商户/无权限角色不展示
    canConfig() {
      return this.btnAuthen.permsVerifAuthention(':platformInvoice:config:save')
    },
    canAudit() {
      return this.btnAuthen.permsVerifAuthention(':platformInvoice:merchantInfo:audit')
    },
    // 商户(3)/站点(4) 角色即使误配权限也不展示「设置（平台）」
    isPlatformRole() {
      const user = this.$store.getters.adminUser || {}
      return user.roleType !== 3 && user.roleType !== 4
    },
    canSetting() {
      return this.isPlatformRole && (this.canConfig || this.canAudit)
    }
  },
  created() {
    this.initMerchant()
    this.loadSummary()
    if (!this.canConfig && this.settingTab === 'config') {
      this.settingTab = this.canAudit ? 'merchant' : 'config'
    }
  },
  methods: {
    money(v) {
      if (v === null || v === undefined || v === '') return '0.00'
      const n = Number(v)
      return Number.isNaN(n) ? String(v) : n.toFixed(2)
    },
    initMerchant() {
      getMerchant().then(res => {
        if (res.code === 200) {
          this.merchantList = res.data || []
        }
      })
    },
    onMonthChange() {
      this.loadSummary()
      // 等 month 传到子组件后再刷新，避免用旧月份请求
      this.$nextTick(() => {
        if (this.$refs.batchPanel) {
          this.$refs.batchPanel.reload()
        }
      })
    },
    reloadAll() {
      this.loadSummary()
      if (this.$refs.batchPanel) {
        this.$refs.batchPanel.reload()
      }
    },
    loadSummary() {
      batchSummary(this.month).then(res => {
        if (res.code === 200) {
          this.summary = res.data || {}
        }
      })
    },
    onTabClick(tab) {
      if (tab && tab.name === 'setting') {
        this.loaded.setting = true
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.pi-tip {
  margin-bottom: 12px;
}
.pi-filter {
  padding: 0;
  background: transparent;
}
.pi-summary {
  margin-bottom: 16px;
}
.summary-card {
  background: #f5f7fa;
  border-radius: 6px;
  padding: 12px 14px;
}
.summary-label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 6px;
}
.summary-value {
  font-size: 18px;
  font-weight: 600;
  color: #303133;

  &.primary {
    color: #409eff;
  }
  &.success {
    color: #67c23a;
  }
  &.warn {
    color: #e6a23c;
  }
}
.summary-sub {
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
}
</style>
