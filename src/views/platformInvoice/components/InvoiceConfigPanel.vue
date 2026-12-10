<template>
  <div class="platform-invoice-config">
    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="平台开票主体用于「平台 → 运营商户」开票，与商户给 C 端开票的发票配置相互独立。开票渠道取「开票渠道配置」，与商户开票档案共用同一份渠道与凭据。"
      style="margin-bottom: 16px;"
    />

    <el-form ref="form" :model="form" :rules="rules" label-width="140px">
      <!-- 基础信息 -->
      <el-card shadow="never" class="pi-card">
        <div slot="header" class="pi-card__title">基础信息</div>
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item prop="channelId">
              <template slot="label">
                开票渠道
                <el-tooltip effect="dark" placement="top" content="取自「开票渠道配置」，与商户开票档案选择的是同一份渠道；渠道类型、地址与凭据都在那里维护。">
                  <i class="el-icon-warning-outline hint-icon" />
                </el-tooltip>
              </template>
              <el-select v-model="form.channelId" placeholder="选择已启用的开票渠道" style="width: 100%">
                <el-option
                  v-for="c in channels"
                  :key="'ch-' + c.id"
                  :label="channelLabel(c)"
                  :value="c.id"
                />
              </el-select>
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
          <el-col :span="8">
            <el-form-item label="地址">
              <el-input v-model="form.address" maxlength="255" placeholder="票面销方地址" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="电话">
              <el-input v-model="form.telephone" maxlength="64" placeholder="票面销方电话" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="开户行">
              <el-input v-model="form.bankName" maxlength="128" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="银行账号">
              <el-input v-model="form.bankAccount" maxlength="64" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-card>

      <!-- 税率与税收分类编码 -->
      <el-card shadow="never" class="pi-card">
        <div slot="header" class="pi-card__title">
          税率与税收分类编码（默认值）
          <span class="pi-card__tip">
            电费/服务费按每个商户「商户开票档案」里配置的税率与编码开票（如 13%/6%）；此处仅在该商户档案缺项时兜底，留空表示不兜底。
          </span>
        </div>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="电费税率(%)">
              <el-input-number v-model="form.electricityTaxRate" :min="0" :max="100" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="电费税收编码">
              <el-input v-model="form.electricityTaxCode" placeholder="*供电*电费（默认值）" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="服务费税率(%)">
              <el-input-number v-model="form.serviceTaxRate" :min="0" :max="100" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="服务费税收编码">
              <el-input v-model="form.serviceTaxCode" placeholder="*供电*充电服务费（默认值）" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="通道费税率(%)">
              <el-input-number v-model="form.channelFeeTaxRate" :min="0" :max="100" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="通道费编码">
              <el-input v-model="form.channelFeeTaxCode" placeholder="留空表示不开通道费票" />
            </el-form-item>
          </el-col>
        </el-row>
        <div class="pi-hint">
          通道费只按平台配置，与商户无关。税率与编码必须成对填写；平台票的实际税率以开票时该商户档案的快照为准。
        </div>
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

      <el-form-item class="pi-actions">
        <el-button type="primary" :loading="saving" @click="onSave">保存</el-button>
        <el-button @click="load">重置</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script>
import { getActiveConfig, saveConfig, configChannels } from '@/api/platformInvoice'

const PROVIDER_LABELS = {
  1: '诺诺',
  2: '旺企税控',
  3: '旺企数电',
  4: '票通'
}

const emptyForm = () => ({
  id: null,
  channelId: null,
  subjectName: '',
  taxNumber: '',
  address: '',
  telephone: '',
  bankName: '',
  bankAccount: '',
  electricityTaxRate: null,
  serviceTaxRate: null,
  electricityTaxCode: '',
  serviceTaxCode: '',
  channelFeeTaxCode: '',
  channelFeeTaxRate: null,
  drawer: '',
  payee: '',
  checker: ''
})

export default {
  name: 'InvoiceConfigPanel',
  data() {
    return {
      saving: false,
      channels: [],
      form: emptyForm(),
      rules: {
        channelId: [{ required: true, message: '请选择开票渠道', trigger: 'change' }],
        subjectName: [{ required: true, message: '请填写主体名称', trigger: 'blur' }],
        taxNumber: [{ required: true, message: '请填写纳税人识别号', trigger: 'blur' }]
      }
    }
  },
  created() {
    this.loadChannels()
    this.load()
  },
  methods: {
    providerTypeLabel(type) {
      return PROVIDER_LABELS[Number(type)] || ('类型 ' + type)
    },
    channelLabel(channel) {
      const parts = [channel.channelName || ('渠道 ' + channel.id)]
      if (channel.providerType) parts.push(this.providerTypeLabel(channel.providerType))
      if (Number(channel.isDefault) === 1) parts.push('默认')
      if (Number(channel.status) === 1) parts.push('已停用，开票前需启用或换渠道')
      if (channel.credentialMask) parts.push(channel.credentialMask)
      return parts.join(' · ')
    },
    loadChannels() {
      configChannels()
        .then(res => {
          this.channels = (res && res.data) || []
        })
        .catch(() => {
          this.channels = []
        })
    },
    load() {
      getActiveConfig().then(res => {
        if (res.code === 200 && res.data) {
          const config = res.data.config || {}
          const channel = res.data.channel
          // 主体引用的渠道若已停用，启用列表里没有它，补一条带「已停用」的选项，避免下拉显示裸 ID
          if (channel && channel.id != null && !this.channels.some(c => c.id === channel.id)) {
            this.channels = [Object.assign({}, channel, { status: channel.status == null ? 1 : channel.status })].concat(this.channels)
          }
          const form = { ...emptyForm(), ...config }
          // 主体状态不再由本页维护（新建默认启用）；不传 status 时不修改库里已有值
          delete form.status
          this.form = form
        }
      })
    },
    /** 税率与编码必须成对：要么都填，要么都留空；否则后端会拼出 6% + *供电* 这类非法组合 */
    checkTaxPairs() {
      const pairs = [
        ['电费', this.form.electricityTaxRate, this.form.electricityTaxCode],
        ['服务费', this.form.serviceTaxRate, this.form.serviceTaxCode],
        ['通道费', this.form.channelFeeTaxRate, this.form.channelFeeTaxCode]
      ]
      for (const [label, rate, code] of pairs) {
        const hasRate = rate !== null && rate !== undefined && rate !== ''
        const hasCode = !!(code && String(code).trim())
        if (hasRate !== hasCode) {
          this.$message.error(`${label}的税率与税收编码必须成对填写（或都留空）`)
          return false
        }
      }
      return true
    },
    onSave() {
      this.$refs.form.validate(valid => {
        if (!valid) return
        if (!this.checkTaxPairs()) return
        this.saving = true
        saveConfig(this.form)
          .then(res => {
            if (res.code === 200) {
              this.$message.success(res.msg || '保存成功')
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

.pi-hint {
  font-size: 12px;
  color: #909399;
  line-height: 20px;
}

.hint-icon {
  color: #e6a23c;
}

.pi-actions {
  margin-top: 4px;
}
</style>
