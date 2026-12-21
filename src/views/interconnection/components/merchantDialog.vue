<template>
  <el-drawer
    custom-class="merchant-form-drawer"
    :title="title"
    :visible.sync="dialogVisible"
    direction="rtl"
    size="50%"
    append-to-body
    :destroy-on-close="true"
    @close="dialogVisible = false"
  >
    <div class="merchant-drawer-inner">
      <div class="merchant-drawer-main">
        <el-steps :active="currentStep - 1" align-center style="margin: 0 80px 20px;">
          <el-step title="商户属性" />
          <el-step title="经营属性" />
          <el-step title="开票设置" />
          <el-step title="密钥信息" />
        </el-steps>

        <el-form
          v-show="currentStep === 1"
          ref="form"
          :model="form"
          :rules="rules"
          label-width="120px"
          label-position="left"
          style="width: calc(100% - 120px); margin-left: 60px;"
        >
          <el-form-item label="商户名称" prop="name">
            <el-input v-model="form.name" placeholder="中文,英文,数字(长度1-30字数),不可重复" :disabled="isDetail" />
          </el-form-item>
          <el-form-item label="公司名称" prop="companyName">
            <el-input v-model="form.companyName" placeholder="请输入公司名称" :disabled="isDetail" />
          </el-form-item>
          <el-form-item label="信用代码" prop="socialCreditCode">
            <el-input v-model="form.socialCreditCode" placeholder="请输入统一社会信用代码" :disabled="isDetail" />
          </el-form-item>
          <el-form-item label="机构管理员" prop="manageName">
            <el-input v-model="form.manageName" placeholder="请输入机构管理员" :disabled="isDetail" />
          </el-form-item>
          <el-form-item label="联系方式" prop="contactInfo">
            <el-input v-model="form.contactInfo" placeholder="请输入联系方式" :disabled="isDetail" />
          </el-form-item>
        </el-form>

        <el-form
          v-show="currentStep === 2"
          :model="form"
          label-width="120px"
          label-position="left"
          style="width: calc(100% - 120px); margin-left: 60px;"
        >
          <el-divider content-position="left">证照信息</el-divider>
          <el-form-item label="营业执照">
            <div style="display: flex; align-items: center; gap: 20px;">
              <el-upload action="" :show-file-list="false" :http-request="handleBusinessUpload" accept=".jpg,.jpeg,.png">
                <el-button size="small" type="primary" :disabled="isDetail">上传图片</el-button>
              </el-upload>
              <el-image v-if="form.businessLicence" :src="form.businessLicence" style="width:80px;height:80px;" fit="contain">
                <div slot="error" style="width:80px;height:80px;background:#f5f7fa;display:flex;align-items:center;justify-content:center;">无</div>
              </el-image>
            </div>
          </el-form-item>
          <el-form-item label="执照有效期至">
            <template slot="label">
              执照有效期至
              <el-tooltip effect="dark" placement="top" content="营业执照到期后合同与开票主体会失效，建议填写到期日；长期有效可留空。">
                <i class="el-icon-warning-outline hint-icon" />
              </el-tooltip>
            </template>
            <el-date-picker v-model="form.businessLicenceExpire" type="date" value-format="yyyy-MM-dd" placeholder="可不填，长期有效可不填" :disabled="isDetail" style="width: 100%;" />
          </el-form-item>

          <el-divider content-position="left">经营与财务</el-divider>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="合作模式">
                <template slot="label">
                  合作模式
                  <el-tooltip effect="dark" placement="top" content="直营：平台自己拓展运营；代理：代理商拓展、按约定分佣；渠道商：渠道合作分成。影响分成与结算优先级，按商务约定填写。">
                    <i class="el-icon-warning-outline hint-icon" />
                  </el-tooltip>
                </template>
                <el-select v-model="form.partnerType" clearable placeholder="请选择" :disabled="isDetail" style="width: 100%;">
                  <el-option :value="1" label="直营" />
                  <el-option :value="2" label="代理" />
                  <el-option :value="3" label="渠道商" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="电费结算方式">
                <template slot="label">
                  电费结算方式
                  <el-tooltip effect="dark" placement="top" content="电网直供：直接向电网购电；转供电：从物业/业主转供。决定电费发票项目与合规口径，请按实际供电关系选择。">
                    <i class="el-icon-warning-outline hint-icon" />
                  </el-tooltip>
                </template>
                <el-select v-model="form.settleMode" clearable placeholder="请选择" :disabled="isDetail" style="width: 100%;">
                  <el-option :value="1" label="电网直供" />
                  <el-option :value="2" label="转供电" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>
          <el-form-item label="平台展示名">
            <template slot="label">
              平台展示名
              <el-tooltip effect="dark" placement="top" content="小程序和充电页展示给司机看的名称，留空则使用商户名称。">
                <i class="el-icon-warning-outline hint-icon" />
              </el-tooltip>
            </template>
            <el-input v-model="form.displayName" maxlength="50" placeholder="空则用商户名称" :disabled="isDetail" />
          </el-form-item>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="财务联系人">
                <template slot="label">
                  财务联系人
                  <el-tooltip effect="dark" placement="top" content="平台给商户开销项票、对账通知会用到这里的联系人、电话和邮箱，建议填财务而不是管理员。">
                    <i class="el-icon-warning-outline hint-icon" />
                  </el-tooltip>
                </template>
                <el-input v-model="form.financeContactName" placeholder="对接开票/对账的人" :disabled="isDetail" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="财务电话">
                <el-input v-model="form.financeContactPhone" placeholder="手机号" :disabled="isDetail" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-form-item label="财务邮箱">
            <el-input v-model="form.financeContactEmail" placeholder="收票/对账邮箱，如 finance@example.com" :disabled="isDetail" />
          </el-form-item>
        </el-form>

        <el-form
          v-show="currentStep === 3"
          :model="invoiceProfileForm"
          label-width="120px"
          label-position="left"
          style="width: calc(100% - 120px); margin-left: 60px;"
        >
          <el-alert
            v-if="invoiceProfileLoaded === false"
            type="warning"
            :closable="false"
            show-icon
            style="margin-bottom: 12px;"
            title="该商户的开票档案读取失败，本次保存只会更新互联信息；请稍后到「发票管理 → 商户开票档案」维护。"
          />
          <el-alert
            type="info"
            :closable="false"
            show-icon
            style="margin-bottom: 16px;"
            title="与平台商户一致：维护销方抬头与税率；保存后档案为「待审核/待补全」，审核通过后该商户才能给司机开票。渠道为平台统一配置，无需重复维护。"
          />
          <el-form-item label="纳税人性质">
            <template slot="label">
              纳税人性质
              <el-tooltip effect="dark" placement="top" content="一般纳税人：电费固定 13%，服务费可选 13% 或 6%；小规模：电费与服务费只能 1% 或 3%。">
                <i class="el-icon-warning-outline hint-icon" />
              </el-tooltip>
            </template>
            <el-radio-group v-model="invoiceProfileForm.taxpayerType" :disabled="isDetail" @change="onTaxpayerTypeChange">
              <el-radio :label="1">小规模纳税人</el-radio>
              <el-radio :label="2">一般纳税人</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item v-if="invoiceFormIsSmallScale" label="征收率">
            <el-select v-model="invoiceProfileForm.levyRate" :disabled="isDetail" style="width: 100%;" @change="onSmallScaleRateChange">
              <el-option v-for="r in smallScaleRates" :key="'levy-' + r" :label="r + '%'" :value="r" />
            </el-select>
          </el-form-item>
          <el-form-item label="开票票种">
            <template slot="label">
              开票票种
              <el-tooltip effect="dark" placement="top" content="选「不开票」则不建开票档案，该商户不能给司机开票；选专票需地址、电话、开户行、账号齐全。">
                <i class="el-icon-warning-outline hint-icon" />
              </el-tooltip>
            </template>
            <el-radio-group v-model="invoiceProfileForm.invoiceType" :disabled="isDetail">
              <el-radio :label="0">不开票</el-radio>
              <el-radio :label="1">普票</el-radio>
              <el-radio :label="2">专票</el-radio>
              <el-radio :label="3">都支持</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="开票渠道">
            <el-select v-model="invoiceProfileForm.channelId" :disabled="isDetail" clearable placeholder="默认取平台默认渠道" style="width: 100%;">
              <el-option v-for="c in invoiceChannels" :key="'ch-' + c.id" :label="c.channelName" :value="c.id" />
            </el-select>
          </el-form-item>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="电费税率">
                <el-select v-model="invoiceProfileForm.elecTaxRate" :disabled="isDetail || !invoiceFormIsSmallScale" style="width: 100%;" @change="onRateChange(1)">
                  <el-option v-for="r in elecRateOptions" :key="'elec-' + r" :label="r + '%'" :value="r" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="电费税收编码">
                <el-input v-model="invoiceProfileForm.elecTaxCode" :disabled="isDetail" placeholder="如 *供电*电费" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="服务费税率">
                <el-select v-model="invoiceProfileForm.svcTaxRate" :disabled="isDetail" style="width: 100%;" @change="onRateChange(2)">
                  <el-option v-for="r in svcRateOptions" :key="'svc-' + r" :label="r + '%（' + rateHint(r) + '）'" :value="r" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="服务费税收编码">
                <el-input v-model="invoiceProfileForm.svcTaxCode" :disabled="isDetail" placeholder="13% 用供电口径，6% 用现代服务口径" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="销方开户行">
                <el-input v-model="invoiceProfileForm.sellerBankName" :disabled="isDetail" placeholder="专票必填" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="销方银行账号">
                <el-input v-model="invoiceProfileForm.sellerBankAccount" :disabled="isDetail" placeholder="专票必填" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="销方地址">
                <el-input v-model="invoiceProfileForm.sellerAddress" :disabled="isDetail" placeholder="专票必填" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="销方电话">
                <el-input v-model="invoiceProfileForm.sellerTel" :disabled="isDetail" />
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>

        <el-form
          v-show="currentStep === 4"
          ref="keyForm"
          :model="form"
          :rules="keyRules"
          label-width="120px"
          label-position="left"
          style="width: calc(100% - 120px); margin-left: 60px;"
        >
          <el-form-item label="接口URL" prop="interconnectionUrl">
            <el-input v-model="form.interconnectionUrl" placeholder="请输入接口URL" :disabled="isDetail" />
          </el-form-item>
          <el-form-item label="商户密钥" prop="secretKey">
            <el-input v-model="form.secretKey" placeholder="请输入商户密钥" :disabled="isDetail" />
          </el-form-item>
          <el-form-item label="签名密钥" prop="signKey">
            <el-input v-model="form.signKey" placeholder="请输入签名密钥" :disabled="isDetail" />
          </el-form-item>
          <el-form-item label="初始化向量" prop="initializationVector">
            <el-input v-model="form.initializationVector" placeholder="请输入初始化向量" :disabled="isDetail" />
          </el-form-item>
          <el-form-item label="消息密钥" prop="dataEncryptionKey">
            <el-input v-model="form.dataEncryptionKey" placeholder="请输入消息密钥" :disabled="isDetail" />
          </el-form-item>
        </el-form>

      </div>
      <div class="merchant-drawer-footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button v-if="currentStep > 1" @click="prevStep">上一步</el-button>
        <el-button v-if="currentStep < 4" type="primary" @click="nextStep">下一步</el-button>
        <el-button v-if="currentStep === 4 && !isDetail" type="primary" @click="saveOrUpdate">保存</el-button>
      </div>
    </div>
  </el-drawer>
</template>

<script>
import { addMerchant, updateMerchant } from '@/api/interconnection/merchant.js'
import { getByMerchant } from '@/api/merchant/invoiceProfile'
import invoiceProfileTaxMixin from '@/views/merchant/mixins/invoiceProfileTaxMixin'
import { upload } from '@/api/upload/file'

export default {
  name: 'InterconnectionMerchantDialog',
  mixins: [invoiceProfileTaxMixin],
  props: {
    row_data: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    const checkPhone = (rule, value, callback) => {
      if (!(/^(?:1[3-9]\d{9}|0\d{2,3}[-#]?\d{7,8}|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})$/.test(value))) {
        callback(new Error('手机号码格式有误，请重填'))
        return false
      }
      callback()
    }
    return {
      dialogVisible: false,
      currentStep: 1,
      isEdit: false,
      isDetail: false,
      title: '新增',
      invoiceProfileForm: {},
      invoiceProfileLoaded: true,
      form: {},
      rules: {
        name: [{ required: true, message: '请输入商户名称', trigger: 'blur' }],
        companyName: [{ required: true, message: '请输入公司名称', trigger: 'blur' }],
        socialCreditCode: [{ required: true, message: '请输入统一社会信用代码', trigger: 'blur' }],
        manageName: [{ required: true, message: '请输入管理员名称', trigger: 'blur' }],
        contactInfo: [
          { required: true, message: '请输入联系方式', trigger: 'blur' },
          { validator: checkPhone, trigger: 'blur' }
        ]
      },
      keyRules: {
        interconnectionUrl: [{ required: true, message: '请输入接口地址', trigger: 'blur' }],
        secretKey: [{ required: true, message: '请输入商户密钥', trigger: 'blur' }],
        signKey: [{ required: true, message: '请输入签名密码', trigger: 'blur' }],
        initializationVector: [{ required: true, message: '请输入初始化向量', trigger: 'blur' }],
        dataEncryptionKey: [{ required: true, message: '请输入消息密钥', trigger: 'blur' }]
      }
    }
  },
  computed: {
    invoiceFormModel() {
      return this.invoiceProfileForm
    }
  },
  methods: {
    emptyForm() {
      return {
        id: '',
        name: '',
        companyName: '',
        socialCreditCode: '',
        manageName: '',
        contactInfo: '',
        businessLicence: '',
        businessLicenceExpire: '',
        displayName: '',
        partnerType: null,
        settleMode: null,
        financeContactName: '',
        financeContactPhone: '',
        financeContactEmail: '',
        interconnectionUrl: '',
        secretKey: '',
        signKey: '',
        initializationVector: '',
        dataEncryptionKey: ''
      }
    },
    openDialog(formData, isDetail, startStep) {
      this.dialogVisible = true
      this.currentStep = startStep || 1
      if (formData == null) {
        this.isEdit = false
        this.isDetail = false
        this.title = '新增'
        this.form = this.emptyForm()
        this.invoiceProfileLoaded = true
        this.invoiceProfileForm = {
          taxpayerType: 2,
          invoiceType: 2,
          channelId: null,
          elecTaxRate: null,
          elecTaxCode: '',
          svcTaxRate: null,
          svcTaxCode: '',
          sellerBankName: '',
          sellerBankAccount: '',
          sellerAddress: '',
          sellerTel: ''
        }
        this.loadInvoiceChannels().then(list => {
          if (!this.invoiceProfileForm.channelId && list.length) {
            this.invoiceProfileForm.channelId = list[0].id
          }
        })
        this.loadInvoicePolicies()
      } else {
        this.isEdit = !isDetail
        this.isDetail = !!isDetail
        this.title = isDetail ? '详情' : '编辑'
        this.form = Object.assign(this.emptyForm(), JSON.parse(JSON.stringify(formData)))
        this.loadInvoiceChannels()
        this.loadMerchantInvoiceProfile()
      }
    },
    loadMerchantInvoiceProfile() {
      this.invoiceProfileLoaded = true
      if (!this.form.id) {
        return Promise.resolve()
      }
      return getByMerchant(this.form.id).then(res => {
        const data = (res && res.data) || {}
        const merged = {
          taxpayerType: 2,
          invoiceType: this.form.invoiceType || 2,
          channelId: null,
          elecTaxRate: null,
          elecTaxCode: '',
          svcTaxRate: null,
          svcTaxCode: '',
          sellerBankName: '',
          sellerBankAccount: '',
          sellerAddress: '',
          sellerTel: ''
        }
        Object.keys(data || {}).forEach(k => {
          if (data[k] !== null && data[k] !== undefined) {
            merged[k] = data[k]
          }
        })
        ;['elecTaxRate', 'svcTaxRate', 'levyRate'].forEach(k => {
          if (merged[k] !== null && merged[k] !== undefined && merged[k] !== '') merged[k] = Number(merged[k])
        })
        this.invoiceProfileForm = merged
        this.loadInvoicePolicies()
      }).catch(() => {
        this.invoiceProfileLoaded = false
      })
    },
    handleBusinessUpload(params) {
      const formData = new FormData()
      formData.append('file', params.file)
      upload('WebAnnexFile', formData).then(res => {
        const url = res && res.data && (res.data.url || res.data)
        this.form.businessLicence = url || res.data
        this.$message.success('上传成功')
      }).catch(() => {
        this.$message.error('上传失败')
      })
    },
    validateStep(step) {
      if (step === 1) {
        return new Promise(resolve => {
          this.$refs.form.validate(valid => resolve(valid))
        })
      }
      if (step === 4) {
        return new Promise(resolve => {
          this.$refs.keyForm.validate(valid => resolve(valid))
        })
      }
      return Promise.resolve(true)
    },
    nextStep() {
      this.validateStep(this.currentStep).then(valid => {
        if (!valid) return
        if (this.currentStep < 4) this.currentStep += 1
      })
    },
    prevStep() {
      if (this.currentStep > 1) this.currentStep -= 1
    },
    saveOrUpdate() {
      this.validateStep(4).then(valid => {
        if (!valid) return
        const data = Object.assign({}, this.form)
        if (this.invoiceProfileLoaded === false) {
          // 档案读取失败：只保存互联信息，不臆测票种
        } else if (this.invoiceProfileForm && this.invoiceProfileForm.taxpayerType) {
          data.invoiceType = Number(this.invoiceProfileForm.invoiceType)
          if (Number(this.invoiceProfileForm.invoiceType) !== 0) {
            const p = this.invoiceProfileForm
            if (!p.sellerName) p.sellerName = data.companyName || data.name
            if (!p.sellerTaxNo) p.sellerTaxNo = data.socialCreditCode
            if (!p.sellerTel) p.sellerTel = data.contactInfo
            data.invoiceProfile = p
          }
        }
        if (data.id) {
          data.syncOptionalFields = true
          this.update(data)
        } else {
          this.save(data)
        }
      })
    },
    save(data) {
      addMerchant(data).then(res => {
        if (res.code === 200) {
          this.dialogVisible = false
          this.currentStep = 1
          this.$emit('getMerchantList')
          this.$message.success(res.msg)
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    update(data) {
      updateMerchant(data).then(res => {
        if (res.code === 200) {
          this.dialogVisible = false
          this.$message.success(res.msg)
          this.$emit('getMerchantList')
        } else {
          this.$message.error(res.msg)
        }
      })
    }
  }
}
</script>

<style lang="scss" scoped>
::v-deep .merchant-form-drawer.el-drawer .el-drawer__body {
  height: 100%;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.merchant-drawer-inner {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  width: 100%;
}

.merchant-drawer-main {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-bottom: 8px;
}

.merchant-drawer-footer {
  box-sizing: border-box;
  flex-shrink: 0;
  width: 100%;
  max-width: 100%;
  margin-top: 0;
  padding: 16px 12px 8px;
  border-top: 1px solid #ebeef5;
  background: #fff;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
}

.hint-icon {
  color: #909399;
  font-size: 14px;
  cursor: help;
  vertical-align: middle;
}
</style>
