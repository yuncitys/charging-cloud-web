<template>
  <div class="app-container platform-invoice-page">
    <el-tabs v-model="activeTab" type="border-card" @tab-click="onTabClick">
      <el-tab-pane label="开票主体" name="config">
        <invoice-config-panel v-if="loaded.config" />
      </el-tab-pane>
      <el-tab-pane label="开票批次" name="batch">
        <invoice-batch-panel v-if="loaded.batch" />
      </el-tab-pane>
      <el-tab-pane label="开票记录" name="record">
        <invoice-record-panel v-if="loaded.record" />
      </el-tab-pane>
      <el-tab-pane label="商户收票资料" name="merchant">
        <merchant-info-panel v-if="loaded.merchant" />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script>
import InvoiceConfigPanel from './components/InvoiceConfigPanel.vue'
import InvoiceBatchPanel from './components/InvoiceBatchPanel.vue'
import InvoiceRecordPanel from './components/InvoiceRecordPanel.vue'
import MerchantInfoPanel from './components/MerchantInfoPanel.vue'

export default {
  name: 'PlatformInvoice',
  components: {
    InvoiceConfigPanel,
    InvoiceBatchPanel,
    InvoiceRecordPanel,
    MerchantInfoPanel
  },
  data() {
    return {
      activeTab: 'batch',
      loaded: { config: false, batch: false, record: false, merchant: false }
    }
  },
  created() {
    // 默认进批次页（日常操作最频繁）
    this.activeTab = 'batch'
    this.loaded.batch = true
  },
  methods: {
    onTabClick(tab) {
      const name = tab && tab.name ? tab.name : this.activeTab
      if (this.loaded[name]) return
      this.$set(this.loaded, name, true)
    }
  }
}
</script>

<style lang="scss" scoped>
.platform-invoice-page {
  ::v-deep .el-tabs__content {
    padding: 16px;
  }
}
</style>
