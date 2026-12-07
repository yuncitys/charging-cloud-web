<template>
  <el-drawer
    :title="title"
    :visible.sync="dialogVisible"
    direction="rtl"
    size="62%"
    append-to-body
    :destroy-on-close="true"
    @close="dialogVisible = false"
  >
    <div style="padding: 0 24px 24px;">
      <el-alert
        v-if="form.prefillRemark"
        :title="form.prefillRemark"
        type="info"
        :closable="false"
        show-icon
        style="margin-bottom: 16px;"
      />
      <el-alert
        v-if="statusHint"
        :title="statusHint"
        :type="form.status === 2 ? 'success' : 'warning'"
        :closable="false"
        show-icon
        style="margin-bottom: 16px;"
      />

      <el-tabs v-model="activeTab">
        <el-tab-pane label="开票档案" name="form">
          <el-form ref="form" :model="form" :rules="rules" label-width="140px" size="small">
            <el-divider content-position="left">纳税人身份</el-divider>
            <el-row :gutter="16">
              <el-col :span="12">
                <el-form-item label="纳税人性质" prop="taxpayerType">
                  <el-radio-group v-model="form.taxpayerType" :disabled="readonly" @change="onTaxpayerTypeChange">
                    <el-radio :label="1">小规模纳税人</el-radio>
                    <el-radio :label="2">一般纳税人</el-radio>
                  </el-radio-group>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item v-if="isSmallScale" label="征收率">
                  <el-select v-model="form.levyRate" :disabled="readonly" style="width: 100%" @change="onSmallScaleRateChange">
                    <el-option v-for="r in smallScaleRates" :key="'levy-' + r" :label="r + '%'" :value="r" />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>
            <el-row :gutter="16">
              <el-col :span="12">
                <el-form-item label="票种">
                  <el-radio-group v-model="form.invoiceType" :disabled="readonly">
                    <el-radio :label="0">不开票</el-radio>
                    <el-radio :label="1">普票</el-radio>
                    <el-radio :label="2">专票</el-radio>
                    <el-radio :label="3">都支持</el-radio>
                  </el-radio-group>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="开票渠道" prop="channelId">
                  <el-select v-model="form.channelId" :disabled="readonly" style="width: 100%" placeholder="选择平台已配置的渠道">
                    <el-option
                      v-for="c in channels"
                      :key="'ch-' + c.id"
                      :label="c.channelName + (c.isDefault === 1 ? '（默认）' : '') + (c.credentialMask ? ' · ' + c.credentialMask : '')"
                      :value="c.id"
                    />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>

            <el-divider content-position="left">票面销方信息（须与入驻主体一致）</el-divider>
            <el-row :gutter="16">
              <el-col :span="12">
                <el-form-item label="企业抬头" prop="sellerName">
                  <el-input v-model="form.sellerName" :disabled="readonly" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="纳税人识别号" prop="sellerTaxNo">
                  <el-input v-model="form.sellerTaxNo" :disabled="readonly" placeholder="15~20 位，须与统一社会信用代码一致" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row :gutter="16">
              <el-col :span="12">
                <el-form-item label="地址">
                  <el-input v-model="form.sellerAddress" :disabled="readonly" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="电话">
                  <el-input v-model="form.sellerTel" :disabled="readonly" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row :gutter="16">
              <el-col :span="12">
                <el-form-item label="开户行">
                  <el-input v-model="form.sellerBankName" :disabled="readonly" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="银行账号">
                  <el-input v-model="form.sellerBankAccount" :disabled="readonly" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row :gutter="16">
              <el-col :span="8">
                <el-form-item label="开票人">
                  <el-input v-model="form.drawer" :disabled="readonly" />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="收款人">
                  <el-input v-model="form.payee" :disabled="readonly" />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="复核人">
                  <el-input v-model="form.checker" :disabled="readonly" />
                </el-form-item>
              </el-col>
            </el-row>

            <el-divider content-position="left">税率与税收分类编码</el-divider>
            <el-row :gutter="16">
              <el-col :span="12">
                <el-form-item label="电费税率">
                  <el-select v-model="form.elecTaxRate" :disabled="readonly || !isSmallScale" style="width: 100%" @change="onRateChange(1)">
                    <el-option v-for="r in elecRateOptions" :key="'elec-' + r" :label="r + '%'" :value="r" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="电费税收编码">
                  <el-input v-model="form.elecTaxCode" :disabled="readonly" placeholder="如 *供电*电费" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row :gutter="16">
              <el-col :span="12">
                <el-form-item label="服务费税率">
                  <el-select v-model="form.svcTaxRate" :disabled="readonly" style="width: 100%" @change="onRateChange(2)">
                    <el-option v-for="r in svcRateOptions" :key="'svc-' + r" :label="r + '%（' + rateHint(r) + '）'" :value="r" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="服务费税收编码">
                  <el-input v-model="form.svcTaxCode" :disabled="readonly" placeholder="13% 用供电口径，6% 用现代服务口径" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row :gutter="16">
              <el-col :span="12">
                <el-form-item label="通道费税率">
                  <el-select v-model="form.channelFeeTaxRate" :disabled="readonly" clearable placeholder="为空=不单独开通道费" style="width: 100%">
                    <el-option v-for="r in channelRateOptions" :key="'cf-' + r" :label="r + '%'" :value="r" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="通道费税收编码">
                  <el-input v-model="form.channelFeeTaxCode" :disabled="readonly" placeholder="如 *经纪代理服务*充电通道服务费" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-alert
              type="warning"
              :closable="false"
              show-icon
              title="电费与服务费税率变更后需重新审核，审核通过前该商户无法开票；已开出的历史票按开票时点快照，不受影响。"
            />
          </el-form>
        </el-tab-pane>

        <el-tab-pane label="变更留痕" name="log">
          <el-table :data="logs" size="mini" style="width: 100%">
            <el-table-column prop="operateTime" label="时间" width="170">
              <template slot-scope="scope">{{ scope.row.operateTime | formatDate }}</template>
            </el-table-column>
            <el-table-column prop="operator" label="操作人" width="120" />
            <el-table-column prop="version" label="版本" width="70" />
            <el-table-column prop="changeFields" label="变更字段" width="220" show-overflow-tooltip />
            <el-table-column prop="remark" label="备注" show-overflow-tooltip />
          </el-table>
        </el-tab-pane>
      </el-tabs>

      <div style="margin-top: 20px; text-align: right;">
        <el-button @click="dialogVisible = false">关闭</el-button>
        <el-button v-if="!readonly" type="primary" @click="handleSave">保存</el-button>
        <el-button v-if="form.status === 0 && form.id" type="primary" plain @click="handleSubmit">提交审核</el-button>
        <el-button v-if="form.status === 1" type="success" @click="handleAudit(true)">审核通过</el-button>
        <el-button v-if="form.status === 1" type="danger" plain @click="handleAudit(false)">驳回</el-button>
        <el-button v-if="form.status === 2" type="danger" plain @click="handleToggle(false)">停用</el-button>
        <el-button v-if="form.status === 3" type="primary" plain @click="handleToggle(true)">启用</el-button>
      </div>
    </div>
  </el-drawer>
</template>

<script>
import { getByMerchant, save, submit, audit, toggle, logList, channelList, taxPolicyList } from '@/api/merchant/invoiceProfile'
import { parseTime } from '@/utils/index'

export default {
  name: 'InvoiceProfileDialog',
  filters: {
    formatDate: function(time) {
      if (!time) return ''
      return parseTime(time)
    }
  },
  data() {
    return {
      dialogVisible: false,
      activeTab: 'form',
      readonly: false,
      merchant: null,
      channels: [],
      policies: [],
      logs: [],
      smallScaleRates: [1, 3],
      form: {},
      rules: {
        taxpayerType: [{ required: true, message: '请选择纳税人性质', trigger: 'change' }],
        sellerName: [{ required: true, message: '请输入企业抬头', trigger: 'blur' }],
        sellerTaxNo: [{ required: true, message: '请输入纳税人识别号', trigger: 'blur' }],
        channelId: [{ required: true, message: '请选择开票渠道', trigger: 'change' }]
      }
    }
  },
  computed: {
    title() {
      const name = this.merchant ? this.merchant.name : ''
      return '开票设置' + (name ? ' · ' + name : '')
    },
    isSmallScale() {
      return this.form.taxpayerType === 1
    },
    elecRateOptions() {
      return this.isSmallScale ? this.smallScaleRates : [13]
    },
    svcRateOptions() {
      return this.isSmallScale ? this.smallScaleRates : [13, 6]
    },
    channelRateOptions() {
      return this.isSmallScale ? [] : [6]
    },
    statusHint() {
      const map = {
        0: '档案待补全：补齐必填项后可提交审核，审核通过前该商户无法开票',
        1: '档案待审核：审核通过后生效',
        2: '档案已生效：可正常开具 C 端发票',
        3: '档案已停用：该商户暂不能开票'
      }
      return map[this.form.status]
    }
  },
  methods: {
    open(row) {
      this.merchant = row
      this.activeTab = 'form'
      this.logs = []
      this.dialogVisible = true
      this.loadChannels().then(() => this.loadProfile())
    },
    loadChannels() {
      return channelList().then(res => {
        this.channels = (res && res.data) || []
      }).catch(() => { this.channels = [] })
    },
    loadProfile() {
      return getByMerchant(this.merchant.id).then(res => {
        const data = (res && res.data) || {}
        this.applyProfile(data)
      })
    },
    applyProfile(data) {
      const form = Object.assign({
        merchantId: this.merchant.id,
        taxpayerType: 2,
        invoiceType: 1,
        channelId: this.channels.length ? this.channels[0].id : null,
        elecTaxRate: 13,
        svcTaxRate: 13,
        channelFeeTaxRate: null
      }, data || {})
      // 数值化，字典返回的是 BigDecimal 序列化后的数字/字符串
      ;['taxpayerType', 'invoiceType', 'channelId', 'status', 'version'].forEach(k => {
        if (form[k] !== null && form[k] !== undefined) form[k] = Number(form[k])
      })
      ;['elecTaxRate', 'svcTaxRate', 'channelFeeTaxRate', 'levyRate'].forEach(k => {
        if (form[k] !== null && form[k] !== undefined && form[k] !== '') form[k] = Number(form[k])
      })
      this.form = form
      this.loadPolicies()
      if (form.id) this.loadLogs(form.id)
    },
    loadPolicies() {
      if (!this.form.taxpayerType) return
      taxPolicyList(this.form.taxpayerType).then(res => {
        this.policies = (res && res.data) || []
        // 税率已定时按字典对齐税收编码（《A2》编码与税率成对）
        this.onRateChange(1)
        this.onRateChange(2)
      }).catch(() => { this.policies = [] })
    },
    loadLogs(profileId) {
      logList(profileId).then(res => {
        this.logs = (res && res.data) || []
      }).catch(() => { this.logs = [] })
    },
    onTaxpayerTypeChange(type) {
      if (type === 1) {
        this.form.levyRate = 3
        this.form.elecTaxRate = 3
        this.form.svcTaxRate = 3
        this.form.channelFeeTaxRate = null
        this.form.channelFeeTaxCode = null
      } else {
        this.form.levyRate = null
        this.form.elecTaxRate = 13
        this.form.svcTaxRate = 13
      }
      this.loadPolicies()
    },
    onSmallScaleRateChange(rate) {
      this.form.elecTaxRate = rate
      this.form.svcTaxRate = rate
      this.loadPolicies()
    },
    onRateChange(feeType) {
      const rate = feeType === 1 ? this.form.elecTaxRate : this.form.svcTaxRate
      if (rate === null || rate === undefined) return
      const hit = this.policies.find(p => Number(p.feeType) === feeType && Number(p.taxRate) === Number(rate))
      if (!hit) return
      if (feeType === 1) {
        this.form.elecTaxCode = hit.taxCode
      } else {
        this.form.svcTaxCode = hit.taxCode
      }
    },
    rateHint(rate) {
      if (rate === 13) return '供电口径'
      if (rate === 6) return '现代服务口径'
      return '征收率'
    },
    handleSave() {
      this.$refs.form.validate(valid => {
        if (!valid) return
        const payload = Object.assign({}, this.form)
        save(payload).then(res => {
          this.$message.success(res.msg || '保存成功')
          this.loadProfile()
          this.$emit('saved')
        })
      })
    },
    handleSubmit() {
      submit(this.form.id).then(res => {
        this.$message.success(res.msg || '已提交审核')
        this.loadProfile()
        this.$emit('saved')
      })
    },
    handleAudit(pass) {
      this.$prompt(pass ? '审核意见（可空）' : '请填写驳回原因', pass ? '审核通过' : '驳回', {
        inputPlaceholder: pass ? '可留空' : '如：开户行信息不完整',
        inputValidator: value => (pass ? true : (value ? true : '驳回必须填写原因'))
      }).then(({ value }) => {
        audit(this.form.id, pass, value).then(res => {
          this.$message.success(res.msg || '操作成功')
          this.loadProfile()
          this.$emit('saved')
        })
      }).catch(() => {})
    },
    handleToggle(enable) {
      const text = enable ? '启用' : '停用'
      this.$confirm('确认' + text + '该商户开票档案？' + (enable ? '' : '停用后该商户将无法开票'), '提示', {
        type: 'warning'
      }).then(() => {
        toggle(this.form.id, enable).then(res => {
          this.$message.success(res.msg || '操作成功')
          this.loadProfile()
          this.$emit('saved')
        })
      }).catch(() => {})
    }
  }
}
</script>
