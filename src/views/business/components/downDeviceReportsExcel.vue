<template>
  <div style="display: inline-block;">
    <el-button
      v-if="btnAuthen.permsVerifAuthention(':web:reports:export')"
      style="margin-right: 20px ;"
      type="primary"
      class="filter-item"
      :loading="downloadLoading"
      icon="el-icon-download"
      @click="exportDeviceReports"
    >
      导出Excel
    </el-button>

    <downloadProgress ref="downloadProgress" />
  </div>
</template>

<script>
import {
  exportDeviceReport
} from '@/api/business/businessStatistics.js'
import downloadProgress from '@/components/Common/downloadProgress.vue'
export default {
  name: 'DownDeviceReportsExcel',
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
  created() {

  },
  methods: {
    // 订单导出（进度条
    exportDeviceReports() {
      const downloadData = {
        limit: 2000,
        dealerId: this.queryData.dealerId,
        allocationStatus: this.queryData.allocationStatus,
        chargingStationIds: this.queryData.chargingStationIds,
        deviceCode: this.queryData.deviceCode,
        createTimeStart: this.queryData.createTimeStart,
        createTimeEnd: this.queryData.createTimeEnd
      }
      exportDeviceReport(downloadData).then(res => {
        if (res.code === 200) {
          const taskId = res.data.id
          this.$refs.downloadProgress.open(taskId)
        }
      })
    }
  }
}
</script>

<style>

</style>
