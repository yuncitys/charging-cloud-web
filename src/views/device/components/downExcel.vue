<template>
  <div style="display: inline-flex; align-items: center;">
    <el-button
      v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:download'))"
      type="primary"
      size="medium"
      class="filter-item"
      :loading="downloadLoading"
      icon="el-icon-download"
      @click="downloadDevice"
    >导出Excel
    </el-button>

    <downloadProgress ref="downloadProgress" />
  </div>
</template>

<script>
import {
  downloadExcel
} from '@/api/device/deviceList.js'
import {
  getNowTime
} from '@/utils/index'
import downloadProgress from '@/components/Common/downloadProgress.vue'
export default {
  name: 'DownExcel',
  components: {
    downloadProgress
  },
  props: {
    queryData: {
      type: Object,
      default() {
        return {}
      }
    },
    exportKeys: {
      type: Array,
      default() {
        return []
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
    // 设备导出（进度条
    downloadDevice() {
      const downloadData = {
        limit: 2000,
        deviceCode: this.queryData.deviceCode,
        networkName: this.queryData.networkName,
        networkAddress: this.queryData.networkAddress,
        deviceStatus: this.queryData.deviceStatus,
        dealerId: this.queryData.dealerId,
        allocationStatus: this.queryData.allocationStatus !== undefined ? this.queryData.allocationStatus : '',
        ruleId: this.queryData.ruleId,
        chargingStationIds: this.queryData.chargingStationIds !== undefined ? this.queryData.chargingStationIds : '',
        deviceChargePattern: this.queryData.deviceChargePattern !== undefined ? this.queryData.deviceChargePattern : '',
        devicePurpose: this.queryData.devicePurpose !== undefined ? this.queryData.devicePurpose : '',
        exportKeys: this.exportKeys.join(',')
      }
      downloadExcel(downloadData).then(res => {
        if (res.code === 200) {
          const taskId = res.data.id
          this.$refs.downloadProgress.open(taskId)
        }
      })
    },
    // 导出设备(流)
    handleDownload() {
      this.downloadLoading = true
      const downloadData = {
        deviceCode: this.queryData.deviceCode,
        networkName: this.queryData.networkName,
        networkAddress: this.queryData.networkAddress,
        deviceStatus: this.queryData.deviceStatus,
        dealerId: this.queryData.dealerId,
        allocationStatus: this.queryData.allocationStatus,
        ruleId: this.queryData.ruleId,
        chargingStationIds: this.queryData.chargingStationIds !== undefined ? this.queryData.chargingStationIds : '',
        deviceChargePattern: this.queryData.deviceChargePattern !== undefined ? this.queryData.deviceChargePattern : '',
        devicePurpose: this.queryData.devicePurpose !== undefined ? this.queryData.devicePurpose : ''
      }
      const tHeader = downloadData.allocationStatus === 0 ? ['设备号', '设备类型', '设备信号', '设备版本', 'imei号', 'sim号', '设备状态', '收费方案类型', '收费方案', '激活时间', '创建时间'] : ['设备号', '设备类型', '设备信号', '设备版本', 'imei号', 'sim号', '站点名称', '设备地址', '设备状态', '收费方案类型', '收费方案', '激活时间', '创建时间']
      const filterVal = downloadData.allocationStatus === 0 ? ['deviceCode', 'deviceTypeName', 'deviceSignal', 'deviceVersion', 'deviceImei', 'deviceSim', 'deviceStatusText', 'priceTypeText', 'feeName', 'activateTime', 'createTime'] : ['deviceCode', 'deviceTypeName', 'deviceSignal', 'deviceVersion', 'deviceImei', 'deviceSim', 'networkName', 'networkAddress', 'deviceStatusText', 'priceTypeText', 'feeName', 'activateTime', 'createTime']
      downloadExcel(downloadData).then(res => {
        this.downloadLoading = false
        if (res.code === 200) {
          import('@/vendor/Export2Excel').then(excel => {
            const list = res.data || []
            list.forEach((item, index) => {
              item.deviceStatusText = this.$dict.formatDeviceStatus(item.deviceStatus)
              item.priceTypeText = this.$dict.formatPriceType(item.priceType)
              item.onLineTimeStr = this.$common.setSeconds(item.onLineTime)
            })
            const data = this.formatJson(filterVal, list)
            const filename = '设备列表' + getNowTime()
            excel.export_json_to_excel({
              header: tHeader,
              data,
              filename: filename
            })
            this.downloadLoading = false
          })
        } else {
          this.$message({
            message: '导出失败，请重试',
            type: 'warning'
          })
        }
      }).catch(() => {
        this.downloadLoading = false
      })
    },
    formatJson(filterVal, jsonData) {
      return jsonData.map(v => filterVal.map(j => v[j]))
    }
  }
}
</script>

<style>

</style>
