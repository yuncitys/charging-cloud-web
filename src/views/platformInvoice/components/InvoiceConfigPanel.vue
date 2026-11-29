<template>
  <div class="platform-invoice-config">
    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="平台开票主体用于「平台 → 运营商户」开票，与商户给 C 端开票的发票配置相互独立。凭据仅用于渠道调用，入库前加密。"
      style="margin-bottom: 16px;"
    />

    <el-form ref="form" :model="form" :rules="rules" label-width="140px">
      <!-- 基础信息 -->
      <el-card shadow="never" class="pi-card">
        <div slot="header" class="pi-card__title">基础信息</div>
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="开票渠道" prop="providerType">
              <el-select v-model="form.providerType" placeholder="请选择" style="width: 100%">
                <el-option :value="3" label="旺企数电" />
                <el-option :value="4" label="票通" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="纳税人类型" prop="taxpayerType">
              <el-radio-group v-model="form.taxpayerType">
                <el-radio :label="1">一般纳税人</el-radio>
                <el-radio :label="2">小规模纳税人</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="状态">
              <el-radio-group v-model="form.status">
                <el-radio :label="0">启用</el-radio>
                <el-radio :label="1">停用</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="主体名称" prop="subjectName">
              <el-input v-model="form.subjectName" maxlength="128" placeholder="销方名称" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="纳税人识别号" prop="taxNumber">
              <el-input v-model="form.taxNumber" maxlength="32" placeholder="销方税号" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-card>

      <!-- 税率与税收分类编码 -->
      <el-card shadow="never" class="pi-card">
        <div slot="header" class="pi-card__title">
          税率与税收分类编码
          <span class="pi-card__tip">
            {{ form.taxpayerType === 1 ? '一般纳税人：电费、服务费均 13%，开专用发票' : '小规模：电费、服务费统一按征收率（3% 或优惠期 1%）' }}
          </span>
        </div>
        <!-- 第一行：税率 -->
        <el-row :gutter="16">
          <template v-if="form.taxpayerType === 1">
            <el-col :span="8">
              <el-form-item label="电费税率(%)" prop="electricityTaxRate">
                <el-input-number v-model="form.electricityTaxRate" :min="0" :max="100" :precision="2" style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="服务费税率(%)" prop="serviceTaxRate">
                <el-input-number v-model="form.serviceTaxRate" :min="0" :max="100" :precision="2" style="width: 100%" />
              </el-form-item>
            </el-col>
          </template>
          <el-col v-else :span="8">
            <el-form-item label="征收率(%)" prop="smallScaleRate">
              <el-select v-model="form.smallScaleRate" style="width: 100%">
                <el-option :value="3" label="3%（标准征收率）" />
                <el-option :value="1" label="1%（优惠期减按）" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="通道费税率(%)">
              <el-input-number v-model="form.channelFeeTaxRate" :min="0" :max="100" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>

        <!-- 第二行：税收分类编码 -->
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="电费税收编码" prop="electricityTaxCode">
              <el-input v-model="form.electricityTaxCode" placeholder="*供电*电费" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="服务费税收编码" prop="serviceTaxCode">
              <el-input v-model="form.serviceTaxCode" placeholder="*供电*充电服务费" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="通道费编码">
              <el-input v-model="form.channelFeeTaxCode" placeholder="留空表示不开通道费票" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-card>

      <!-- 地址与银行 -->
      <el-card shadow="never" class="pi-card">
        <div slot="header" class="pi-card__title">
          地址与银行
          <span class="pi-card__tip">票面销方信息，建议与营业执照、对公账户一致</span>
        </div>
        <el-row :gutter="16">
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
        </el-row>
      </el-card>

      <!-- 开票人 -->
      <el-card shadow="never" class="pi-card">
        <div slot="header" class="pi-card__title">开票人信息</div>
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="开票人">
              <el-input v-model="form.drawer" maxlength="64" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="收款人">
              <el-input v-model="form.payee" maxlength="64" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="复核人">
              <el-input v-model="form.checker" maxlength="64" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-card>

      <!-- 高级：渠道对接 -->
      <el-collapse v-model="advancedPanels" class="pi-advanced">
        <el-collapse-item name="channel">
          <template slot="title">
            <span class="pi-advanced__title">高级：渠道对接（API 地址 / 回调 / 凭据）</span>
          </template>
          <el-row :gutter="16">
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
          </el-row>
        </el-collapse-item>
      </el-collapse>

      <el-form-item class="pi-actions">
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
      advancedPanels: [],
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
.pi-card {
  margin-bottom: 14px;
}

.pi-card ::v-deep .el-card__header {
  padding: 10px 16px;
  background: #fafbfc;
}

.pi-card__title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.pi-card__tip {
  margin-left: 8px;
  font-size: 12px;
  font-weight: 400;
  color: #909399;
}

.pi-card ::v-deep .el-form-item {
  margin-bottom: 14px;
}

.pi-advanced {
  margin-bottom: 16px;
  border-top: none;
}

.pi-advanced__title {
  font-size: 13px;
  color: #606266;
}

.pi-actions {
  margin-top: 4px;
}
</style>
