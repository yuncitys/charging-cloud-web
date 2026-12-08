<template>
  <div>
    <!-- <el-button style="margin: 15px 0;" type="primary" @click="openDialog">
      {{ isEdit? '编辑':'新增' }} 
    </el-button> -->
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
          </el-steps>
          <el-form ref="form" v-show="currentStep === 1" :model="form" :rules="rules" label-width="120px" label-position="left" style="width: 680px; margin-left:80px;">
            <el-form-item label="商户名称" prop="name">
              <el-input v-model="form.name" placeholder="中文,英文,数字(长度1-30字数),不可重复" :disabled="isDetail" maxlength="30"></el-input>
            </el-form-item>
            <el-form-item label="公司名称" prop="companyName">
              <el-input v-model="form.companyName" placeholder="请输入公司名称" :disabled="isDetail"></el-input>
            </el-form-item>
            <el-form-item label="归属地区" prop="areaPath">
              <el-cascader
                :key="cascaderKey"
                v-model="form.areaPath"
                :options="areaOptions"
                :props="areaCascaderProps"
                :disabled="isDetail"
                clearable
                filterable
                style="width: 100%"
                @change="handleAreaPathChange"
              />
            </el-form-item>
            <el-form-item label="统一社会信用码" prop="socialCreditCode">
              <el-input v-model="form.socialCreditCode" placeholder="请输入统一社会信用代码" :disabled="isDetail"></el-input>
              <!-- <div style="color:#409EFF;margin-top:6px;">温馨提示：请认真核对营业执照上的18位编码</div> -->
            </el-form-item>
            <el-form-item label="商户管理员" prop="manageName">
              <el-input v-model="form.manageName" placeholder="请输入租户管理员" :disabled="isDetail"></el-input>
            </el-form-item>
            <el-form-item label="联系方式" prop="contactInfo">
              <el-input v-model="form.contactInfo" placeholder="请输入联系方式" :disabled="isDetail"></el-input>
            </el-form-item>
            <el-form-item label="角色类型" prop="roleType">
              <el-select v-model="form.roleType" multiple filterable clearable placeholder="请选择角色类型" style="width: 100%;" :disabled="isDetail">
                <el-option v-for="item in roleTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-form>
          <el-form v-show="currentStep === 2" :model="form" :rules="rules" label-width="120px" label-position="left" style="width: 680px; margin-left:80px;">
            <el-divider content-position="left">证照信息</el-divider>
            <el-form-item label="营业执照" prop="businessLicence">
              <div style="display:flex;align-items:center;gap:20px;">
                <el-upload
                  action=""
                  :show-file-list="false"
                  :http-request="handleBusinessUpload"
                  accept=".jpg,.jpeg,.png">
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
            <el-row :gutter="16">
              <el-col :span="12">
                <el-form-item label="平台展示名">
                  <template slot="label">
                    平台展示名
                    <el-tooltip effect="dark" placement="top" content="小程序和充电页展示给司机看的名称，留空则使用商户名称。">
                      <i class="el-icon-warning-outline hint-icon" />
                    </el-tooltip>
                  </template>
                  <el-input v-model="form.displayName" maxlength="50" placeholder="小程序/充电页展示名，空则用商户名称" :disabled="isDetail" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="平台LOGO">
                  <template slot="label">
                    平台LOGO
                    <el-tooltip effect="dark" placement="top" content="小程序和充电页展示的商户标识，建议使用正方形图片（PNG/JPG）。">
                      <i class="el-icon-warning-outline hint-icon" />
                    </el-tooltip>
                  </template>
                  <div style="display:flex;align-items:center;gap:12px;">
                    <el-upload action="" :show-file-list="false" :http-request="handlePlatformLogoUpload" accept=".jpg,.jpeg,.png">
                      <el-button size="small" :disabled="isDetail">上传</el-button>
                    </el-upload>
                    <el-image v-if="form.platformLogo" :src="form.platformLogo" style="width:48px;height:48px;" fit="contain">
                      <div slot="error" style="width:48px;height:48px;background:#f5f7fa;" />
                    </el-image>
                  </div>
                </el-form-item>
              </el-col>
            </el-row>
            <el-row :gutter="16">
              <el-col :span="8">
                <el-form-item label="财务联系人">
                  <template slot="label">
                    财务联系人
                    <el-tooltip effect="dark" placement="top" content="平台给商户开销项票、对账通知会用到这里的联系人、电话和邮箱，建议填财务而不是商户管理员。">
                      <i class="el-icon-warning-outline hint-icon" />
                    </el-tooltip>
                  </template>
                  <el-input v-model="form.financeContactName" placeholder="对接开票/对账的人" :disabled="isDetail" />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="财务电话">
                  <el-input v-model="form.financeContactPhone" placeholder="手机号" :disabled="isDetail" />
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item label="财务邮箱">
                  <el-input v-model="form.financeContactEmail" placeholder="收票/对账邮箱" :disabled="isDetail" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-form-item label="备注" prop="remark">
              <el-input v-model="form.remark" placeholder="请输入备注" type="textarea" :disabled="isDetail"></el-input>
            </el-form-item>
          </el-form>

          <!-- 第 ③ 步：开票设置（SPEC 平台商户开票档案 §7.3）；票种只在这里维护 -->
          <el-form v-show="currentStep === 3" :model="invoiceProfileForm" label-width="120px" label-position="left" style="width: 680px; margin-left:80px;">
            <el-alert v-if="invoiceProfileLoaded === false" type="warning" :closable="false" show-icon style="margin-bottom: 12px;"
              title="该商户的开票档案读取失败，本次保存只会更新商户信息；请稍后到「发票管理 → 商户开票档案」维护。" />
            <el-alert type="info" :closable="false" show-icon style="margin-bottom: 16px;"
              title="可按商户维护开票信息（纳税人性质与税率），审核通过后生效；渠道为平台级配置，无需在此重复维护。" />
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
              <el-select v-model="invoiceProfileForm.levyRate" :disabled="isDetail" style="width: 100%" @change="onSmallScaleRateChange">
                <el-option v-for="r in smallScaleRates" :key="'levy-' + r" :label="r + '%'" :value="r" />
              </el-select>
            </el-form-item>
            <el-form-item label="开票票种">
              <template slot="label">
                开票票种
                <el-tooltip effect="dark" placement="top" content="选「不开票」则不生成开票档案，该商户不能给 C 端开票；选专票需地址、电话、开户行、账号齐全。">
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
              <template slot="label">
                开票渠道
                <el-tooltip effect="dark" placement="top" content="平台级渠道（票通/数电），多个商户共用；留空取平台默认渠道。凭据在「开票渠道配置」维护。">
                  <i class="el-icon-warning-outline hint-icon" />
                </el-tooltip>
              </template>
              <el-select v-model="invoiceProfileForm.channelId" :disabled="isDetail" clearable placeholder="默认取平台默认渠道" style="width: 100%">
                <el-option v-for="c in invoiceChannels" :key="'ch-' + c.id" :label="c.channelName" :value="c.id" />
              </el-select>
            </el-form-item>
            <el-row :gutter="16">
              <el-col :span="12">
                <el-form-item label="电费税率">
                  <template slot="label">
                    电费税率
                    <el-tooltip effect="dark" placement="top" content="一般纳税人固定 13%；小规模只能 1% 或 3%，税收编码使用「*供电*」口径。">
                      <i class="el-icon-warning-outline hint-icon" />
                    </el-tooltip>
                  </template>
                  <el-select v-model="invoiceProfileForm.elecTaxRate" :disabled="isDetail || !invoiceFormIsSmallScale" style="width: 100%" @change="onRateChange(1)">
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
                  <template slot="label">
                    服务费税率
                    <el-tooltip effect="dark" placement="top" content="一般纳税人可选 13%（供电）或 6%（现代服务），切换时编码自动同步；小规模与电费同值。">
                      <i class="el-icon-warning-outline hint-icon" />
                    </el-tooltip>
                  </template>
                  <el-select v-model="invoiceProfileForm.svcTaxRate" :disabled="isDetail" style="width: 100%" @change="onRateChange(2)">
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
                  <el-input v-model="invoiceProfileForm.sellerAddress" :disabled="isDetail" placeholder="专票必填，票通可用 县&村" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="销方电话">
                  <el-input v-model="invoiceProfileForm.sellerTel" :disabled="isDetail" />
                </el-form-item>
              </el-col>
            </el-row>
          </el-form>
        </div>
        <div class="merchant-drawer-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button v-if="!isDetail && currentStep === 1" type="primary" @click="nextStep">下一步</el-button>
          <el-button v-if="!isDetail && currentStep === 2" @click="prevStep">上一步</el-button>
          <el-button v-if="!isDetail && currentStep === 2" type="primary" @click="nextInvoiceStep">下一步</el-button>
          <el-button v-if="!isDetail && currentStep === 3" @click="prevInvoiceStep">上一步</el-button>
          <el-button v-if="!isDetail && currentStep === 3" type="primary" @click="saveOrUpdate">保存</el-button>
        </div>
      </div>
    </el-drawer>
  </div>
</template>
  
<script>
  import {
    addMerchant,
		updateMerchant
	} from '@/api/merchant/merchant.js'
  import { getByMerchant } from '@/api/merchant/invoiceProfile'
  import invoiceProfileTaxMixin from '@/views/merchant/mixins/invoiceProfileTaxMixin'
  import { getAreaSelector } from '@/api/area/index'
  import { upload } from '@/api/upload/file'
  export default {
    mixins: [invoiceProfileTaxMixin],
    props:{
        row_data:{
            type:Object
        }
	  },
    computed: {
      invoiceFormModel() {
        return this.invoiceProfileForm
      }
    },
  data() {
      let checkPhone = (rule, value, callback) => {
        if (!(/^(?:1[3-9]\d{9}|0\d{2,3}[-#]?\d{7,8}|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})$/.test(value))) {
          callback(new Error('手机号码格式有误，请重填'))
          return false;
        } else {
          callback()
        }
      };
      let checkNameLength = (rule, value, callback) => {
        if (value.length > 30) {
          callback(new Error('中文,英文,数字(长度1-30字数),不可重复'))
          return false;
        } else {
          callback()
        }
      };
      let checkSocialCreditCodeLength = (rule, value, callback) => {
        if (value.length < 18) {
          callback(new Error('英文,数字(长度不能低于18位字数),不可重复'))
          return false;
        } else {
          callback()
        }
      }
      return {
        cascaderKey: 1,
        invoiceProfileForm: {},
        invoiceProfileLoaded: true,
        dialogVisible: false,
        visibleStep: true,
        rules: {
					name: [{
						required: true,
						message: '请输入商户名称',
						trigger: 'blur'
					}, {
						validator: checkNameLength,
						trigger: 'blur'
					}],
					companyName: [{
						required: true,
						message: '请输入公司名称',
						trigger: 'blur'
					}],
          areaPath: [{
            type: 'array',
            required: true,
            message: '请选择归属地区',
            trigger: 'change'
          }],
          socialCreditCode: [{
						required: true,
						message: '请输入统一社会信用代码',
						trigger: 'blur'
					}, {
						validator: checkSocialCreditCodeLength,
						trigger: 'blur'
					}],
          manageName: [{
						required: true,
						message: '请输入管理员名称',
						trigger: 'blur'
					}],
          contactInfo: [{
						required: true,
						message: '请输入联系方式',
						trigger: 'blur'
					}, {
						validator: checkPhone,
						trigger: 'blur'
					}],
          roleType: [{
						required: true,
						validator: (rule, value, callback) => {
              if (!Array.isArray(value) || value.length === 0) callback(new Error('请选择角色类型'))
              else callback()
            },
						trigger: 'change'
					}],
          businessLicence: [{
            required: false,
            trigger: 'change'
          }]
        },
        currentStep: 1,
        isDetail: false,
        isSave: false,
        title: '新增',
        areaOptions: [],
        areaCascaderProps: {
          value: 'id',
          label: 'fullName',
          children: 'children',
          emitPath: true,
          lazy: true,
          lazyLoad: (node, resolve) => {
            if (!node) {
              resolve([])
              return
            }
            this.loadAreaChildren(node, resolve)
          }
        },
        roleTypeOptions: [],
        form: {
          id: '',
          typq: 1,
          name: '',
          companyName: '',
          provinceId: '',
          regionId: '',
          countyId: '',
          areaPath: [],
          socialCreditCode: '',
          manageName: '',
          contactInfo: '',
          roleType: [],
          invoiceType: 0,
          displayName: '',
          partnerType: null,
          settleMode: null,
          businessLicenceExpire: '',
          financeContactName: '',
          financeContactPhone: '',
          financeContactEmail: '',
          businessLicence: '',
          businessLicenceExpire: '',
          platformLogo: '',
          displayName: '',
          partnerType: null,
          settleMode: null,
          financeContactName: '',
          financeContactPhone: '',
          financeContactEmail: '',
          remark: ''
        },
      };
    },
    methods: {
      nextStep() {
        const fs = ['name', 'companyName', 'areaPath', 'socialCreditCode', 'manageName', 'contactInfo', 'roleType']
        const tasks = fs.map(f => new Promise(resolve => {
          this.$refs['form'].validateField(f, (errorMessage) => {
            resolve(errorMessage === '')
          })
        }))
        Promise.all(tasks).then((results) => {
          if (results.every(res => res)) {
            this.currentStep = 2
          }
        })
      },
      prevStep() {
        this.currentStep = 1
      },
      nextInvoiceStep() {
        this.prefillInvoiceProfile()
        this.loadInvoiceChannels().then(list => {
          if (!this.invoiceProfileForm.channelId && list.length) {
            this.invoiceProfileForm.channelId = list[0].id
          }
        })
        this.loadInvoicePolicies()
        this.currentStep = 3
      },
      prevInvoiceStep() {
        this.currentStep = 2
      },
      defaultInvoiceProfile() {
        const rawType = this.form ? this.form.invoiceType : ''
        // 0=不开票 是合法取值，不能用 || 兜底，否则会被静默改成专票
        const invoiceType = (rawType === 0 || rawType === '0' || rawType) ? Number(rawType) : 2
        return {
          taxpayerType: 2,
          invoiceType,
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
      },
      /** 抬头/税号/电话从商户主体带出，保证与入驻主体一致（V11） */
      prefillInvoiceProfile() {
        const p = this.invoiceProfileForm
        if (!p.sellerName) {
          p.sellerName = this.form.companyName || this.form.name || ''
        }
        if (!p.sellerTaxNo) {
          p.sellerTaxNo = this.form.socialCreditCode || ''
        }
        if (!p.sellerTel) {
          p.sellerTel = this.form.contactInfo || ''
        }
      },
      loadMerchantInvoiceProfile() {
        this.invoiceProfileLoaded = true
        if (!this.form.id) {
          this.invoiceProfileForm = this.defaultInvoiceProfile()
          return Promise.resolve()
        }
        return getByMerchant(this.form.id).then(res => {
          const data = (res && res.data) || {}
          const merged = this.defaultInvoiceProfile()
          // prefill 返回的 null 字段不覆盖默认值（如 taxpayerType 为空时仍保留默认一般纳税人）
          Object.keys(data || {}).forEach(k => {
            if (data[k] !== null && data[k] !== undefined) {
              merged[k] = data[k]
            }
          })
          ;['taxpayerType', 'invoiceType', 'channelId', 'status', 'id'].forEach(k => {
            if (merged[k] !== null && merged[k] !== undefined) merged[k] = Number(merged[k])
          })
          ;['elecTaxRate', 'svcTaxRate', 'levyRate'].forEach(k => {
            if (merged[k] !== null && merged[k] !== undefined && merged[k] !== '') merged[k] = Number(merged[k])
          })
          this.invoiceProfileForm = merged
          this.loadInvoicePolicies()
        }).catch(() => {
          // 读取失败时不要臆测票种：只保存商户本身，不下载发票种与档案
          this.invoiceProfileLoaded = false
          this.invoiceProfileForm = this.defaultInvoiceProfile()
        })
      },
      loadDictOptions() {
        this.$dict.getSelectorOptions('merchant_role_type').then(list => {
          this.roleTypeOptions = list || []
        })
      },
      handlePlatformLogoUpload(params) {
        const file = params.file
        const formData = new FormData()
        formData.append('file', file)
        upload('WebAnnexFile', formData).then(res => {
          const url = res && res.data && (res.data.url || res.data)
          this.form.platformLogo = url || res.data
          this.$message.success('上传成功')
        }).catch(() => {
          this.$message.error('上传失败')
        })
      },
      handleBusinessUpload(params) {
        const file = params.file
        const formData = new FormData()
        formData.append('file', file)
        upload('WebAnnexFile', formData).then(res => {
          const url = res && res.data && (res.data.url || res.data)
          this.form.businessLicence = url || res.data
          this.$message.success('上传成功')
        }).catch(() => {
          this.$message.error('上传失败')
        })
      },
      normalizeAreaList(res) {
        const data = res && res.data
        const list = Array.isArray(data) ? data : (data && Array.isArray(data.list) ? data.list : (Array.isArray(res) ? res : []))
        return list.map(item => ({
          ...item,
          id: item && item.id != null ? String(item.id) : item.id
        }))
      },
      loadAreaChildren(node, resolve) {
        if (!node) {
          resolve([])
          return
        }
        const level = node.level
        const parentId = level === 0 ? '-1' : (node.value != null ? String(node.value) : '')
        getAreaSelector(parentId).then(res => {
          const nodes = this.normalizeAreaList(res).map(item => ({
            ...item,
            leaf: level >= 2
          }))
          resolve(nodes)
        }).catch(() => {
          resolve([])
        })
      },
      handleAreaPathChange(val) {
        const path = Array.isArray(val) ? val.map(v => String(v)) : []
        this.$set(this.form, 'areaPath', path)
        this.form.provinceId = path[0] || ''
        this.form.regionId = path[1] || ''
        this.form.countyId = path[2] || ''
        this.$refs['form'].validateField('areaPath')
      },
      normalizeAreaIdsInForm() {
        this.form.provinceId = this.form.provinceId != null && this.form.provinceId !== '' ? String(this.form.provinceId) : ''
        this.form.regionId = this.form.regionId != null && this.form.regionId !== '' ? String(this.form.regionId) : ''
        this.form.countyId = this.form.countyId != null && this.form.countyId !== '' ? String(this.form.countyId) : ''
      },
      getProvinceList() {
        return getAreaSelector('-1').then(res => {
          this.areaOptions = this.normalizeAreaList(res).map(item => ({
            ...item,
            leaf: false
          }))
        }).catch(() => {
          this.areaOptions = []
        })
      },
      loadAreaOptionsForCurrentForm() {
        const provinceId = this.form.provinceId
        const regionId = this.form.regionId
        const countyId = this.form.countyId
        return getAreaSelector('-1').then(res => {
          const provinces = this.normalizeAreaList(res)
          provinces.forEach(p => { p.leaf = false })
          this.areaOptions = provinces
          if (!provinceId) return Promise.resolve()
          const provinceNode = this.areaOptions.find(p => String(p.id) === String(provinceId))
          if (!provinceNode) return Promise.resolve()
          if (!regionId) return Promise.resolve()
          return getAreaSelector(provinceId).then(res2 => {
            const cities = this.normalizeAreaList(res2)
            cities.forEach(c => { c.leaf = false })
            this.$set(provinceNode, 'children', cities)
            const cityNode = cities.find(c => String(c.id) === String(regionId))
            if (!cityNode || !countyId) return Promise.resolve()
            return getAreaSelector(regionId).then(res3 => {
              const counties = this.normalizeAreaList(res3)
              counties.forEach(a => { a.leaf = true })
              this.$set(cityNode, 'children', counties)
            })
          })
        }).catch(() => {
          this.areaOptions = []
        })
      },
      normalizeRoleType(val) {
        if (Array.isArray(val)) return val
        if (val === null || val === undefined || val === '') return []
        if (typeof val === 'string') return val.split(',').map(s => s.trim()).filter(Boolean)
        return []
      },
      openDialog(formData,isDetail) {
        this.loadDictOptions()
        this.dialogVisible = true;
        this.areaOptions = []
        
        const defaultForm = {
          id: '',
          type: 1,
          name: '',
          companyName: '',
          provinceId: '',
          regionId: '',
          countyId: '',
          areaPath: [],
          socialCreditCode: '',
          manageName: '',
          contactInfo: '',
          roleType: [],
          invoiceType: 0,
          businessLicence: '',
          remark: ''
        }

        if(formData == null){
          this.isDetail = false
          this.visibleStep = true
          this.isSave = true
          this.title = '新增'
          this.currentStep = 1
          this.form = { ...defaultForm }
          this.invoiceProfileLoaded = true
          this.invoiceProfileForm = this.defaultInvoiceProfile()
          this.loadInvoiceChannels()
          this.getProvinceList().then(() => {
            this.cascaderKey++
          })
          this.$nextTick(() => {
            this.$refs['form'] && this.$refs['form'].clearValidate()
          })
        } else if (!isDetail) {
          this.title = '编辑'
          this.currentStep = 1
          this.isDetail = false
          this.visibleStep = false
          this.isSave = false
          this.form = Object.assign({}, defaultForm, JSON.parse(JSON.stringify(formData)));
          this.form.roleType = this.normalizeRoleType(this.form.roleType)
          this.normalizeAreaIdsInForm()
          const areaPath = [this.form.provinceId, this.form.regionId, this.form.countyId].filter(Boolean)
          this.form.areaPath = areaPath
          this.loadInvoiceChannels()
          this.loadMerchantInvoiceProfile()
          this.loadAreaOptionsForCurrentForm().then(() => {
            this.cascaderKey++
            this.$nextTick(() => {
              this.$set(this.form, 'areaPath', areaPath)
              this.$refs['form'] && this.$refs['form'].clearValidate()
            })
          })
        } else {
          this.title = '详情'
          this.currentStep = 1
          this.isDetail = true
          this.visibleStep = false
          this.isSave = false
          this.form = Object.assign({}, defaultForm, JSON.parse(JSON.stringify(formData)));
          this.form.roleType = this.normalizeRoleType(this.form.roleType)
          this.normalizeAreaIdsInForm()
          const areaPath = [this.form.provinceId, this.form.regionId, this.form.countyId].filter(Boolean)
          this.form.areaPath = areaPath
          this.loadInvoiceChannels()
          this.loadMerchantInvoiceProfile()
          this.loadAreaOptionsForCurrentForm().then(() => {
            this.cascaderKey++
            this.$nextTick(() => {
              this.$set(this.form, 'areaPath', areaPath)
            })
          })
        }
      },
      saveOrUpdate(){
        let isValid = false;
        this.$refs['form'].validate(valid => {
					isValid = valid
				})
        let data = this.form
        if (this.invoiceProfileLoaded === false) {
          // 档案读取失败：只保存商户本身，不臆测票种、不下载档案
          return this.saveMerchant(data, isValid)
        }
        // 票种只在第 ③ 步维护：商户表与档案共用一个来源
        const profile = this.invoiceProfileForm
        if (profile && profile.taxpayerType) {
          data.invoiceType = Number(profile.invoiceType)
          if (Number(profile.invoiceType) !== 0) {
            this.prefillInvoiceProfile()
            data.invoiceProfile = profile
          }
        }
        return this.saveMerchant(data, isValid)
      },
      saveMerchant(data, isValid) {
        if (isValid === false) return false
        if (data.id) {
          // 编辑时让后端把「经营属性」可选字段（含清空）显式同步
          data.syncOptionalFields = true
          return this.update(data)
        }
        return this.save(data)
      },
      save(data) {
        addMerchant(data).then(res => {
        	if (res.code == 200) {
            this.dialogVisible = false;
            this.$refs['form'].resetFields();
            this.$emit('getLists')
            this.$message.success(res.msg)
        	} else {
            this.dialogVisible = true;
        		this.$message.error(res.msg)
        	}
        })
      },
      update(data) {
        updateMerchant(data).then(res => {
        	if (res.code == 200) {
            this.dialogVisible = false;
        		this.$message.success(res.msg)
            this.$emit('getLists')
        	} else {
            this.dialogVisible = true;
        		this.$message.error(res.msg)
        	}
        })
      }
    }
  };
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

>>> .el-form {
  .el-form-item {
    display: flex;
    width: 100%;
    padding-right: 10px;
    margin-bottom: 20px;

    .el-form-item__label-wrap {
      margin-left: 0;
    }

    .el-date-editor,
    .el-select,
    .el-form-item__content {
      width: 100%;
      flex: 1;
    }
  }
}
</style>

<style scoped>
.hint-icon {
  color: #909399;
  font-size: 14px;
  cursor: help;
  vertical-align: middle;
}
</style>
