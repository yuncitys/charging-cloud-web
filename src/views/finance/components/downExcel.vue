<template>
  <div style="display: inline-block;">
    <el-button
      v-if="btnAuthen.permsVerifAuthention(':sys:payDetails:downloadPayDetails')"
      style="margin-right: 20px ;"
      type="primary"
      class="filter-item"
      :loading="downloadLoading"
      icon="el-icon-download"
      @click="exportExcel"
    >导出Excel
    </el-button>

    <downloadProgress ref="downloadProgress" />
  </div>
</template>

<script>
import {
  downloadExcel
} from '@/api/finance/rechargeRecord.js'
import downloadProgress from '@/components/Common/downloadProgress.vue'
import {
  getNowTime
} from '@/utils/index'
import { formatDictLabel, getSelector } from '@/utils/dictionary'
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
    // 交易记录导出（进度条
    exportExcel() {
      const downloadData = {
        limit: 3000,
        payCode: this.queryData.payCode,
        userName: this.queryData.userName,
        userId: this.queryData.userId,
        phone: this.queryData.phone,
        type: this.queryData.type,
        createTimeStart: this.queryData.createTimeStart,
        createTimeEnd: this.queryData.createTimeEnd
      }
      downloadExcel(downloadData).then(res => {
        if (res.code === 200) {
          const taskId = res.data.id
          this.$refs.downloadProgress.open(taskId)
        }
      })
    },
    // 导出订单
    handleDownload() {
      this.downloadLoading = true
      const downloadData = {
        payCode: this.queryData.payCode,
        userName: this.queryData.userName,
        userId: this.queryData.userId,
        phone: this.queryData.phone,
        type: this.queryData.type,
        createTimeStart: this.queryData.createTimeStart,
        createTimeEnd: this.queryData.createTimeEnd
      }
      downloadExcel(downloadData).then(res => {
        this.downloadLoading = false
        if (res.code === 200) {
          import('@/vendor/Export2Excel').then(excel => {
            const tHeader = ['付款编号', '用户id', '用户昵称', '主体', '付款金额', '赠送金额', '充值类型', '状态', '创建时间']
            const filterVal = ['payCode', 'userCode', 'userName', 'wxName', 'payMoeny', 'giftMoney', 'typeStr', 'payStatusStr', 'createTime']
            const list = res.data || []
            Promise.all([
              getSelector('recharge_trade_type'),
              getSelector('recharge_pay_status')
            ]).then(() => {
              list.forEach((item) => {
                item.typeStr = formatDictLabel('recharge_trade_type', item.type)
                item.payStatusStr = formatDictLabel('recharge_pay_status', item.payStatus)
              })
              const data = this.formatJson(filterVal, list)
              const filename = '充值记录' + getNowTime()
              excel.export_json_to_excel({
                header: tHeader,
                data,
                filename: filename
              })
              this.downloadLoading = false
            })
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
    },
    // 获取当前时间
    getTime() {
      var date = new Date()
      var y = date.getFullYear()
      var m = (date.getMonth() + 1 < 10 ? '0' + (date.getMonth() + 1) : date.getMonth() + 1)
      var d = (date.getDate() < 10 ? '0' + (date.getDate()) : date.getDate())
      var hh = (date.getHours() < 10 ? '0' + (date.getHours()) : date.getHours())
      var mm = (date.getMinutes() < 10 ? '0' + (date.getMinutes()) : date.getMinutes())
      var ss = (date.getSeconds() < 10 ? '0' + (date.getSeconds()) : date.getSeconds())
      return y + '-' + m + '-' + d + ' ' + hh + ':' + mm + ':' + ss
    }
  }
}
</script>

<style>

</style>
