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
                  <template slot="label">
                    纳税人性质
                    <el-tooltip effect="dark" placement="top" content="一般纳税人：电费固定 13%，服务费可选 13%（供电口径）或 6%（现代服务口径）；小规模：电费与服务费只能 1% 或 3%。">
                      <i class="el-icon-warning-outline hint-icon" />
                    </el-tooltip>
                  </template>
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
                  <template slot="label">
                    票种
                    <el-tooltip effect="dark" placement="top" content="C 端用户可申请的发票类型；专票需销方地址、电话、开户行与账号齐全，缺一不可。">
                      <i class="el-icon-warning-outline hint-icon" />
                    </el-tooltip>
                  </template>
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
                  <template slot="label">
                    开票渠道
                    <el-tooltip effect="dark" placement="top" content="平台级渠道（票通/数电），多个商户共用；此处只选择用哪个渠道，凭据在「开票渠道配置」维护。">
                      <i class="el-icon-warning-outline hint-icon" />
                    </el-tooltip>
                  </template>
                  <span v-if="!canSave" style="color: #606266;">{{ form.channelId ? ('渠道 #' + form.channelId) : '-' }}</span>
                  <el-select v-else v-model="form.channelId" style="width: 100%" placeholder="选择平台已配置的渠道">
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
                  <template slot="label">
                    电费税率
                    <el-tooltip effect="dark" placement="top" content="一般纳税人固定 13%（不可改）；小规模只能 1% 或 3%。税收编码固定用「*供电*」口径。">
                      <i class="el-icon-warning-outline hint-icon" />
                    </el-tooltip>
                  </template>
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
                  <template slot="label">
                    服务费税率
                    <el-tooltip effect="dark" placement="top" content="一般纳税人可选 13%（供电口径）或 6%（现代服务口径），切换时税收编码会同步切换；小规模与电费联动同值。">
                      <i class="el-icon-warning-outline hint-icon" />
                    </el-tooltip>
                  </template>
                  <el-select v-model="form.svcTaxRate" :disabled="readonly" style="width: 100%" @change="onRateChange(2)">
                    <el-option v-for="r in svcRateOptions" :key="'svc-' + r" :label="r + '%（' + rateHint(r) + '）'" :value="r" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="服务费税收编码">
                  <template slot="label">
                    服务费税收编码
                    <el-tooltip effect="dark" placement="top" content="13% 用「供电」口径（如 *供电*充电服务费），6% 用现代服务/经纪代理口径，两者不能混用。">
                      <i class="el-icon-warning-outline hint-icon" />
                    </el-tooltip>
                  </template>
                  <el-input v-model="form.svcTaxCode" :disabled="readonly" placeholder="13% 用供电口径，6% 用现代服务口径" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-alert
              type="warning"
              :closable="false"
              show-icon
              title="电费与服务费税率变更后需重新审核，审核通过前该商户无法开票；已开出的历史票按开票时点快照，不受影响。通道费只存在于平台向商户开票，不在此维护。"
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
        <el-button v-if="!readonly && canSave" type="primary" @click="handleSave">保存</el-button>
        <el-button v-if="form.status === 4" disabled>等待商户确认</el-button>
        <el-button v-if="form.status === 0 && form.id && canSubmit" @click="handleSubmit">提交审核</el-button>
        <el-button v-if="form.status === 1 && canAudit" type="success" @click="handleAudit(true)">审核通过</el-button>
        <el-button v-if="form.status === 1 && canAudit" type="danger" plain @click="handleAudit(false)">驳回</el-button>
        <el-button v-if="form.status === 2 && canToggle" type="danger" plain @click="handleToggle(false)">停用</el-button>
        <el-button v-if="form.status === 3 && canToggle" type="primary" @click="handleToggle(true)">启用</el-button>
      </div>
    </div>
  </el-drawer>
</template>

<script>
import { getByMerchant, save, submit, audit, toggle, logList } from '@/api/merchant/invoiceProfile'
import invoiceProfileTaxMixin from '@/views/merchant/mixins/invoiceProfileTaxMixin'
import { parseTime } from '@/utils/index'

export default {
  name: 'InvoiceProfileDialog',
  filters: {
    formatDate: function(time) {
      if (!time) return ''
      return parseTime(time)
    }
  },
  mixins: [invoiceProfileTaxMixin],
  data() {
    return {
      dialogVisible: false,
      activeTab: 'form',
      readonly: false,
      merchant: null,
      logs: [],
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
    invoiceFormModel() {
      return this.form
    },
    // 模板沿用旧变量名，行为统一由 mixin 提供
    isSmallScale() {
      return this.invoiceFormIsSmallScale
    },
    channels() {
      return this.invoiceChannels
    },
    canSave() {
      return this.btnAuthen.permsVerifAuthention(':merchantInvoiceProfile:save')
    },
    canSubmit() {
      return this.btnAuthen.permsVerifAuthention(':merchantInvoiceProfile:submit')
    },
    canAudit() {
      return this.btnAuthen.permsVerifAuthention(':merchantInvoiceProfile:audit')
    },
    canToggle() {
      return this.btnAuthen.permsVerifAuthention(':merchantInvoiceProfile:toggle')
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
      this.readonly = !this.canSave
      this.dialogVisible = true
      if (this.canSave) {
        this.loadInvoiceChannels().then(() => this.loadProfile())
      } else {
        // 仅查看/审核/启停权限：渠道下拉与税率字典接口要求 save 权限，跳过避免 403
        this.invoiceChannels = []
        this.loadProfile()
      }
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
        svcTaxRate: 13
      }, data || {})
      // 数值化，字典返回的是 BigDecimal 序列化后的数字/字符串
      ;['taxpayerType', 'invoiceType', 'channelId', 'status', 'version'].forEach(k => {
        if (form[k] !== null && form[k] !== undefined) form[k] = Number(form[k])
      })
      ;['elecTaxRate', 'svcTaxRate', 'levyRate'].forEach(k => {
        if (form[k] !== null && form[k] !== undefined && form[k] !== '') form[k] = Number(form[k])
      })
      this.form = form
      if (this.canSave) {
        this.loadInvoicePolicies()
      } else {
        this.invoicePolicies = []
      }
      if (form.id) this.loadLogs(form.id)
    },
    loadLogs(profileId) {
      logList(profileId).then(res => {
        this.logs = (res && res.data) || []
      }).catch(() => { this.logs = [] })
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

<style scoped>
.hint-icon {
  color: #909399;
  font-size: 14px;
  cursor: help;
  vertical-align: middle;
}
</style>
