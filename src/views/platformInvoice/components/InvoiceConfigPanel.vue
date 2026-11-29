<template>
  <div class="platform-invoice-config">
    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="平台开票主体用于「平台 → 运营商户」开票，与商户给 C 端开票的发票配置相互独立。凭据仅用于渠道调用，入库前加密。"
      style="margin-bottom: 16px;"
    />

    <el-form ref="form" :model="form" :rules="rules" label-width="150px" style="max-width: 860px;">
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="开票渠道" prop="providerType">
            <el-select v-model="form.providerType" placeholder="请选择" style="width: 100%">
              <el-option :value="3" label="旺企数电" />
              <el-option :value="4" label="票通" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="纳税人类型" prop="taxpayerType">
            <el-radio-group v-model="form.taxpayerType">
              <el-radio :label="1">一般纳税人</el-radio>
              <el-radio :label="2">小规模纳税人</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="主体名称" prop="subjectName">
            <el-input v-model="form.subjectName" maxlength="128" placeholder="销方名称" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="纳税人识别号" prop="taxNumber">
            <el-input v-model="form.taxNumber" maxlength="32" placeholder="销方税号" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="地址">
            <el-input v-model="form.address" maxlength="255" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="电话">
            <el-input v-model="form.telephone" maxlength="64" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="开户行">
            <el-input v-model="form.bankName" maxlength="128" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="银行账号">
            <el-input v-model="form.bankAccount" maxlength="64" />
          </el-form-item>
        </el-col>

        <template v-if="form.taxpayerType === 1">
          <el-col :span="12">
            <el-form-item label="电费税率(%)" prop="electricityTaxRate">
              <el-input-number v-model="form.electricityTaxRate" :min="0" :max="100" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="服务费税率(%)" prop="serviceTaxRate">
              <el-input-number v-model="form.serviceTaxRate" :min="0" :max="100" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label=" ">
              <span class="pi-form-tip">一般纳税人：电费、服务费均为 13%，开具增值税专用发票。</span>
            </el-form-item>
          </el-col>
        </template>
        <template v-else>
          <el-col :span="12">
            <el-form-item label="征收率(%)" prop="smallScaleRate">
              <el-select v-model="form.smallScaleRate" style="width: 100%">
                <el-option :value="3" label="3%（标准征收率）" />
                <el-option :value="1" label="1%（优惠期减按）" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label=" ">
              <span class="pi-form-tip">小规模纳税人：电费、服务费统一按该征收率开具（3% 或优惠期 1%），可开普票/专票。</span>
            </el-form-item>
          </el-col>
        </template>

        <el-col :span="12">
          <el-form-item label="电费税收编码" prop="electricityTaxCode">
            <el-input v-model="form.electricityTaxCode" placeholder="*供电*电费" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="服务费税收编码" prop="serviceTaxCode">
            <el-input v-model="form.serviceTaxCode" placeholder="*供电*充电服务费" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="通道费税收编码">
            <el-input v-model="form.channelFeeTaxCode" placeholder="*经纪代理服务*代收手续费" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="通道费税率(%)">
            <el-input-number v-model="form.channelFeeTaxRate" :min="0" :max="100" :precision="2" style="width: 100%" />
          </el-form-item>
        </el-col>

        <el-col :span="12">
          <el-form-item label="开票人">
            <el-input v-model="form.drawer" maxlength="64" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="收款人 / 复核人">
            <el-input v-model="form.payee" placeholder="收款人" style="width: 48%; margin-right: 4%" />
            <el-input v-model="form.checker" placeholder="复核人" style="width: 48%" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="开票服务域名">
            <el-input v-model="form.apiUrl" maxlength="255" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="开票回调地址">
            <el-input v-model="form.callbackUrl" maxlength="255" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="渠道凭据">
            <el-input
              v-model="credential"
              type="textarea"
              :rows="3"
              placeholder="粘贴渠道凭据（JSON/私钥等）。已配置过时留空表示不修改，落库前 AES 加密。"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="状态">
            <el-radio-group v-model="form.status">
              <el-radio :label="0">启用</el-radio>
              <el-radio :label="1">停用</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
      </el-row>

      <el-form-item>
        <el-button type="primary" :loading="saving" @click="onSave">保存</el-button>
        <el-button @click="load">重置</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script>
import { getActiveConfig, saveConfig } from '@/api/platformInvoice'

const emptyForm = () => ({
  id: null,
  providerType: 4,
  taxpayerType: 1,
  subjectName: '',
  taxNumber: '',
  address: '',
  telephone: '',
  bankName: '',
  bankAccount: '',
  electricityTaxRate: 13,
  serviceTaxRate: 13,
  smallScaleRate: 3,
  electricityTaxCode: '*供电*电费',
  serviceTaxCode: '*供电*充电服务费',
  channelFeeTaxCode: '',
  channelFeeTaxRate: null,
  drawer: '',
  payee: '',
  checker: '',
  apiUrl: '',
  callbackUrl: '',
  status: 0
})

export default {
  name: 'InvoiceConfigPanel',
  data() {
    return {
      saving: false,
      credential: '',
      form: emptyForm(),
      rules: {
        providerType: [{ required: true, message: '请选择开票渠道', trigger: 'change' }],
        taxpayerType: [{ required: true, message: '请选择纳税人类型', trigger: 'change' }],
        subjectName: [{ required: true, message: '请填写主体名称', trigger: 'blur' }],
        taxNumber: [{ required: true, message: '请填写纳税人识别号', trigger: 'blur' }],
        electricityTaxRate: [{ required: true, message: '请填写电费税率', trigger: 'blur' }],
        serviceTaxRate: [{ required: true, message: '请填写服务费税率', trigger: 'blur' }],
        electricityTaxCode: [{ required: true, message: '请填写电费税收编码', trigger: 'blur' }],
        serviceTaxCode: [{ required: true, message: '请填写服务费税收编码', trigger: 'blur' }]
      }
    }
  },
  created() {
    this.load()
  },
  methods: {
    load() {
      getActiveConfig().then(res => {
        if (res.code === 200 && res.data) {
          this.form = { ...emptyForm(), ...res.data }
          this.credential = ''
        }
      })
    },
    onSave() {
      this.$refs.form.validate(valid => {
        if (!valid) return
        this.saving = true
        saveConfig(this.form, this.credential ? this.credential.trim() : undefined)
          .then(res => {
            if (res.code === 200) {
              this.$message.success(res.msg || '保存成功')
              this.credential = ''
              this.load()
            } else {
              this.$message.error(res.msg || '保存失败')
            }
          })
          .finally(() => {
            this.saving = false
          })
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.pi-form-tip {
  font-size: 12px;
  color: #909399;
  line-height: 1.6;
}
</style>
