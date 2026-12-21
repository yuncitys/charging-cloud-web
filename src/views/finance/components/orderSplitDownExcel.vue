<template>
  <div style="display: inline-block;">
    <el-button
      v-if="btnAuthen.permsVerifAuthention(':web:splitRecord:export')"
      style="margin-right: 20px ;"
      type="primary"
      class="filter-item"
      :loading="downloadLoading"
      icon="el-icon-download"
      @click="exportExcel"
    >
      导出Excel
    </el-button>

    <downloadProgress ref="downloadProgress" />
  </div>
</template>

<script>
import {
  exportExcel
} from '@/api/finance/orderSplitRecord.js'

import downloadProgress from '@/components/Common/downloadProgress.vue'

export default {
  name: 'ExportSplitRecordExcel',
  components: {
    downloadProgress
  },
  props: {
    queryData: {
      type: Object,
      default() {
        return {}
      }
    }
  },
  data() {
    return {
      downloadLoading: false
    }
  },
  computed: {

  },
  mounted() {

  },
  methods: {
    // 订单导出（进度条
    exportExcel() {
      const downloadData = {
        limit: 5000,
        orderCode: this.queryData.orderCode,
        bizOrderCode: this.queryData.bizOrderCode,
        splitOrderCode: this.queryData.splitOrderCode,
        status: this.queryData.status,
        merchantId: this.queryData.merchantId,
        createTimeStart: this.queryData.createTimeStart,
        createTimeEnd: this.queryData.createTimeEnd
      }
      exportExcel(downloadData).then(res => {
        if (res.code === 200) {
          const taskId = res.data.id
          this.$refs.downloadProgress.open(taskId)
        }
      })
    },
    created() {

    }
  }
}
</script>

<style>

</style>
