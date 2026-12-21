<template>
  <div style="display: inline-block;">
    <el-button
      v-if="btnAuthen.permsVerifAuthention(':reports:chargingUserTradingSection:export')"
      style="margin-right: 20px ;"
      type="primary"
      class="filter-item"
      :loading="downloadLoading"
      icon="el-icon-download"
      @click="exportChargingUserTradingSection"
    >
      导出
    </el-button>
    <downloadProgress ref="downloadProgress" />
  </div>
</template>

<script>
import {
  exportChargingUserTradingSection
} from '@/api/business/businessStatistics.js'
import downloadProgress from '@/components/Common/downloadProgress.vue'
export default {
  name: 'DownChargingTrendStatistics',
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
    exportChargingUserTradingSection() {
      const downloadData = JSON.parse(JSON.stringify(this.queryData))
      downloadData.limit = 2000
      exportChargingUserTradingSection(downloadData).then(res => {
        if (res.code === 200) {
          const taskId = res.data.id
          this.$refs.downloadProgress.open(taskId)
        } else {
          this.$message.error(res.msg)
        }
      })
    }
  }
}
</script>

<style>

</style>
