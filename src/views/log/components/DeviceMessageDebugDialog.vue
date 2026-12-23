<template>
  <el-dialog
    :visible="visible"
    title="按设备临时全量抓包"
    width="620px"
    append-to-body
    @close="onClose"
  >
    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="开启后该设备跳过周期采样、全量记录上报/下发报文；到期自动失效。"
      style="margin-bottom: 16px;"
    />
    <el-form :inline="true" size="small">
      <el-form-item label="设备号">
        <el-input
          v-model.trim="form.deviceCode"
          placeholder="请输入设备号"
          style="width: 220px;"
          clearable
        />
      </el-form-item>
      <el-form-item label="时长">
        <el-select v-model="form.ttlMinutes" style="width: 110px;">
          <el-option :value="10" label="10 分钟" />
          <el-option :value="30" label="30 分钟" />
          <el-option :value="60" label="60 分钟" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="saving" @click="onSave">开启全量</el-button>
      </el-form-item>
    </el-form>
    <el-table v-loading="loading" :data="list" size="mini" border style="width: 100%;">
      <el-table-column prop="deviceCode" label="设备号" align="center" min-width="160" />
      <el-table-column prop="expireTime" label="过期时间" align="center" width="170" />
      <el-table-column prop="operator" label="操作人" align="center" width="110" />
      <el-table-column label="操作" align="center" width="90">
        <template slot-scope="scope">
          <el-button size="mini" type="danger" @click="onCloseDevice(scope.row)">关闭</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-dialog>
</template>

<script>
import { getDebugList, saveDebug } from '@/api/log/deviceMessageLog'

export default {
  name: 'DeviceMessageDebugDialog',
  props: {
    visible: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      loading: false,
      saving: false,
      list: [],
      form: {
        deviceCode: '',
        ttlMinutes: 30
      }
    }
  },
  watch: {
    visible(val) {
      if (val) {
        this.loadList()
      }
    }
  },
  methods: {
    loadList() {
      this.loading = true
      getDebugList().then(res => {
        if (Number(res.code) === 200) {
          this.list = res.data || []
        } else {
          this.$message.error(res.msg || '查询失败')
        }
      }).catch(() => {}).finally(() => {
        this.loading = false
      })
    },
    onSave() {
      if (!this.form.deviceCode) {
        this.$message.warning('请输入设备号')
        return
      }
      this.saving = true
      saveDebug({
        deviceCode: this.form.deviceCode,
        ttlMinutes: this.form.ttlMinutes
      }).then(res => {
        if (Number(res.code) === 200) {
          this.$message.success(res.msg || '已开启')
          this.loadList()
        } else {
          this.$message.error(res.msg || '操作失败')
        }
      }).catch(() => {}).finally(() => {
        this.saving = false
      })
    },
    onCloseDevice(row) {
      saveDebug({ deviceCode: row.deviceCode, ttlMinutes: 0 }).then(res => {
        if (Number(res.code) === 200) {
          this.$message.success('已关闭')
          this.loadList()
        } else {
          this.$message.error(res.msg || '操作失败')
        }
      }).catch(() => {})
    },
    onClose() {
      this.$emit('update:visible', false)
    }
  }
}
</script>
