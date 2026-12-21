<template>
  <el-drawer
    :title="param.title"
    :visible.sync="propVisible"
    direction="rtl"
    size="880px"
    :wrapper-closable="false"
    append-to-body
    custom-class="payment-channel-drawer"
    :before-close="close"
  >
    <div class="payment-channel-drawer__body">
      <!-- 固定 label 宽，避免汇付长字段把输入顶到下一行；双列用 el-row 排布，不用 inline -->
      <el-form ref="form" class="drawer-form" :model="form" :rules="channelRule" label-width="158px" label-position="right">
        <el-row>
          <el-col :span="12">
            <el-form-item label="渠道名称" prop="channelCode">
              <el-select v-model="form.channelCode" clearable placeholder="支付方式" @change="onChannelCodeChange">
                <el-option
                  v-for="item in serviceProviderList"
                  :key="item.code"
                  :label="item.name"
                  :value="item.code"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="服务提供商" prop="serviceProviderId">
              <el-select v-model="form.serviceProviderId" clearable placeholder="请选择服务提供商">
                <el-option
                  v-for="(item,index) in serviceProviderList"
                  :key="index"
                  :label="item.name"
                  :value="item.code"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="渠道账户" prop="channelAccount">
              <el-input v-model="form.channelAccount" clearable placeholder="请输入渠道账户" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="渠道密码" prop="channelPassword">
              <el-input v-model="form.channelPassword" show-password clearable placeholder="请输入渠道账户" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="账户负责人" prop="adminPeople">
              <el-input v-model="form.adminPeople" placeholder="账户负责人" clearable />
            </el-form-item>
          </el-col>
        </el-row>
        <div v-if="form.channelCode" class="box-config">
          <el-divider><i class="el-icon-setting" />{{ channelTypeLabel }}渠道配置</el-divider>
          <div v-if="form.channelCode === 'wxpay'" class="wxConfig">
            <el-row>
              <el-col :span="12">
                <el-form-item label="小程序id">
                  <el-input v-model="wxConfig.appletAccount.id" clearable placeholder="小程序id" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="小程序secret">
                  <el-input v-model="wxConfig.appletAccount.secret" clearable placeholder="小程序secret" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="公众号id">
                  <el-input v-model="wxConfig.officialAccount.id" clearable placeholder="公众号APPID" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="公众号secret">
                  <el-input v-model="wxConfig.officialAccount.secret" clearable placeholder="公众号secret" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="应用APPID">
                  <el-input v-model="wxConfig.appId" clearable placeholder="应用APPID" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="签名方式">
                  <el-input v-model="wxConfig.signType" clearable placeholder="签名方式" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="商户号">
                  <el-input v-model="wxConfig.mchId" clearable placeholder="商户号" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="API密钥">
                  <el-input v-model="wxConfig.key" clearable placeholder="API密钥" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="API版本">
                  <el-input v-model="wxConfig.apiVersion" clearable placeholder="API版本" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="API V3秘钥">
                  <el-input v-model="wxConfig.apiV3Key" clearable placeholder="API V3秘钥" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="证书序列号">
                  <el-input v-model="wxConfig.serialNo" clearable placeholder="序列号" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="回调域名">
                  <el-input v-model="wxConfig.callbackDomain" clearable placeholder="回调域名" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <!-- <el-form-item label="API证书文件">
                <el-upload class="upload-demo" ref="uploadCertificateFile" :on-remove="handleRemoveCertificateFile" :file-list="certificateFileList"
                  :http-request="uploadCertificateFile" action='' :on-change="handleChangeCertificateFile">
                  <el-button slot="trigger" size="small" type="text" >选取.p12文件</el-button>
                </el-upload>
            </el-form-item> -->
                <el-form-item label="API证书文件">
                  <el-input v-model="wxConfig.cert" clearable placeholder=".p12文件" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <!-- <el-form-item label="API私钥文件">
              <el-upload class="upload-demo" ref="uploadCertificateKeyFile" :on-remove="handleRemoveCertificateKeyFile" :file-list="certificateKeyFileList"
                :http-request="uploadCertificateKeyFile" action='' :on-change="handleChangeCertificateKeyFile">
                <el-button slot="trigger" size="small" type="text">选取.pem文件</el-button>
              </el-upload>
            </el-form-item> -->
                <el-form-item label="API私钥文件">
                  <el-input v-model="wxConfig.pemCert" clearable placeholder=".pem文件" />
                </el-form-item>
              </el-col>
              <!-- <el-col :span="8">
            <el-button size="small" type="primary" @click="submitUpload()" :loading="loading">
              上传文件
            </el-button>
          </el-col> -->
            </el-row>
          </div>
          <div v-else-if="form.channelCode === 'wxpay_partner'" class="wxPartnerConfig">
            <el-row>
              <el-col :span="12">
                <el-form-item label="服务商商户号">
                  <el-input v-model="wxPartnerConfig.spMchId" clearable placeholder="服务商商户号" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="服务商AppId">
                  <el-input v-model="wxPartnerConfig.spAppId" clearable placeholder="服务商AppId" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="平台收单子商户号">
                  <el-input v-model="wxPartnerConfig.collectionSubMchId" clearable placeholder="平台收单子商户号" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="启用分账">
                  <el-switch v-model="wxPartnerConfig.profitSharingEnabled" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="小程序id">
                  <el-input v-model="wxPartnerConfig.appletAccount.id" clearable placeholder="小程序id" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="小程序secret">
                  <el-input v-model="wxPartnerConfig.appletAccount.secret" clearable placeholder="小程序secret" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="公众号id">
                  <el-input v-model="wxPartnerConfig.officialAccount.id" clearable placeholder="公众号APPID" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="公众号secret">
                  <el-input v-model="wxPartnerConfig.officialAccount.secret" clearable placeholder="公众号secret" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="API V3秘钥">
                  <el-input v-model="wxPartnerConfig.apiV3Key" clearable placeholder="API V3秘钥" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="证书序列号">
                  <el-input v-model="wxPartnerConfig.serialNo" clearable placeholder="序列号" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="API私钥文件">
                  <el-input v-model="wxPartnerConfig.pemCert" clearable placeholder=".pem文件" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="回调域名">
                  <el-input v-model="wxPartnerConfig.callbackDomain" clearable placeholder="回调域名" />
                </el-form-item>
              </el-col>
            </el-row>
          </div>
          <div v-else-if="form.channelCode === 'huifu'" class="huifuConfig">
            <el-row>
              <el-col :span="12">
                <el-form-item label="系统号(sys_id)" required>
                  <el-input v-model="huifuConfig.sysId" clearable placeholder="渠道商号，如 6666000245654642" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="产品号(product_id)" required>
                  <el-input v-model="huifuConfig.productId" clearable placeholder="汇付分配的产品号" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="收款商户号(huifu_id)" required>
                  <el-input v-model="huifuConfig.huifuId" clearable placeholder="租户收款子商户号" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="小程序AppId" required>
                  <el-input v-model="huifuConfig.wxAppId" clearable placeholder="已在汇付绑定的小程序appid" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="商户私钥" required>
                  <el-input v-model="huifuConfig.rsaPrivateKey" show-password clearable placeholder="RSA私钥(PKCS8)" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="汇付公钥" required>
                  <el-input v-model="huifuConfig.huifuPublicKey" show-password clearable placeholder="汇付RSA公钥" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="回调域名" required>
                  <el-input v-model="huifuConfig.callbackDomain" clearable placeholder="https://域名/api/payment/Notify" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="请求域名">
                  <el-input v-model="huifuConfig.requestDomain" clearable placeholder="默认 https://api.huifu.com" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="24">
                <el-form-item label="延迟入账" class="huifu-delay-item">
                  <div class="huifu-delay-control">
                    <el-switch v-model="huifuConfig.delayAcctFlag" />
                    <span class="huifu-tip">开启后参与分账的订单资金先冻结，结算后再分给运营商</span>
                  </div>
                </el-form-item>
              </el-col>
            </el-row>
            <el-row v-if="huifuConfig.delayAcctFlag">
              <el-col :span="24">
                <el-form-item label="超期兜底天数" class="huifu-delay-item">
                  <div class="huifu-delay-control">
                    <el-input-number v-model="huifuConfig.delayConfirmMaxDays" :min="1" :max="179" :step="1" controls-position="right" />
                    <span class="huifu-tip">超过该天数仍未分完的资金确认到收款商户，默认 150</span>
                  </div>
                </el-form-item>
              </el-col>
            </el-row>
          </div>
          <div v-else-if="form.channelCode === 'alipay'" class="aliConfig">
            <el-row>
              <el-col :span="12">
                <el-form-item label="应用 AppId">
                  <el-input v-model="aliConfig.appId" clearable placeholder="发起 OpenAPI 的小程序/应用 AppId" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="唤起小程序 AppId">
                  <div class="ali-field-with-tip">
                    <el-input v-model="aliConfig.opAppId" clearable placeholder="可空，默认与应用 AppId 相同" />
                    <span class="huifu-tip">op_app_id；须在商家中心绑定 JSAPI</span>
                  </div>
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="应用私钥">
                  <el-input
                    v-model="aliConfig.privateKey"
                    type="textarea"
                    :rows="3"
                    clearable
                    placeholder="PKCS8 私钥，或 file:相对路径（相对 pay-server 系统文件目录）"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="支付宝公钥">
                  <el-input
                    v-model="aliConfig.alipayPublicKey"
                    type="textarea"
                    :rows="3"
                    clearable
                    placeholder="支付宝公钥，或 file:相对路径"
                  />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="回调域名">
                  <el-input
                    v-model="aliConfig.callbackDomain"
                    clearable
                    placeholder="如 https://host/api/payment/Notify"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="签名方式">
                  <el-input v-model="aliConfig.signType" clearable placeholder="默认 RSA2" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="网关">
                  <div class="ali-field-with-tip">
                    <el-input v-model="aliConfig.gateway" clearable placeholder="可空，默认正式网关" />
                    <span class="huifu-tip">沙箱可改为 openapi.alipaydev.com</span>
                  </div>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="内容加密 AES">
                  <div class="ali-field-with-tip">
                    <el-input v-model="aliConfig.aesKey" clearable show-password placeholder="可空；支付创单一般不需要" />
                    <span class="huifu-tip">与登录解密共用时可填；仅支付可留空</span>
                  </div>
                </el-form-item>
              </el-col>
            </el-row>
          </div>
          <div v-else-if="form.channelCode === 'tzbank'" class="tzbankConfig">
            <el-row>
              <el-col :span="12">
                <el-form-item label="平台商户号">
                  <el-input v-model="tzbankConfig.platMerCstNo" clearable placeholder="平台商户号" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="平台商户名称">
                  <el-input v-model="tzbankConfig.platMerCstName" clearable placeholder="平台商户名称" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="应用ID">
                  <el-input v-model="tzbankConfig.appKey" clearable placeholder="应用APPID" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="密钥">
                  <el-input v-model="tzbankConfig.appSecret" clearable placeholder="密钥" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="私钥">
                  <el-input v-model="tzbankConfig.privateKey" clearable placeholder="私钥" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="平台公钥">
                  <el-input v-model="tzbankConfig.publicKey" clearable placeholder="公钥" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-row>
              <el-col :span="12">
                <el-form-item label="签名方式">
                  <el-input v-model="tzbankConfig.signType" clearable placeholder="签名方式" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="请求域名">
                  <el-input v-model="tzbankConfig.requestDomain" clearable placeholder="请求域名" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="回调域名">
                  <el-input v-model="tzbankConfig.callbackDomain" clearable placeholder="回调域名" />
                </el-form-item>
              </el-col>
            </el-row>
          </div>
        </div>
      </el-form>
    </div>
    <div class="payment-channel-drawer__footer">
      <el-button @click="close">取 消</el-button>
      <el-button type="primary" @click="confirm">确定</el-button>
    </div>
  </el-drawer>
</template>

<script>

import { getInfo, update, save } from '@/api/channelConfigInfo'
import { upload } from '@/api/upload/file.js'
import { loadServiceProviderDict } from '@/utils/payChannel'

export default {
  name: 'ChannelConfigInfo',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    param: {
      type: Object,
      default: () => {
      }
    }
  },
  data() {
    return {
      options: [],
      form: {
        'adminPeople': '',
        'channelAccount': '',
        'channelCode': '',
        'channelName': '',
        'channelPassword': '',
        'configStr': '',
        'serviceProviderId': ''
      },
      wxConfig: {
        'officialAccount': { 'id': '', 'secret': '' },
        'appletAccount': { 'id': '', 'secret': '' },
        'appId': '',
        'mchId': '',
        'key': '',
        'signType': '',
        'apiVersion': null,
        'apiV3Key': '',
        'serialNo': '',
        'cert': null,
        'pemCert': '',
        'callbackDomain': ''
      },
      wxPartnerConfig: {
        merchantMode: 'PARTNER',
        spMchId: '',
        spAppId: '',
        collectionSubMchId: '',
        profitSharingEnabled: false,
        officialAccount: { id: '', secret: '' },
        appletAccount: { id: '', secret: '' },
        apiV3Key: '',
        serialNo: '',
        pemCert: '',
        callbackDomain: ''
      },
      aliConfig: {
        appId: '',
        opAppId: '',
        privateKey: '',
        alipayPublicKey: '',
        signType: 'RSA2',
        callbackDomain: '',
        gateway: '',
        aesKey: ''
      },
      tzbankConfig: {
        platMerCstNo: '',
        appKey: '',
        appSecret: '',
        privateKey: '',
        publicKey: '',
        signType: '',
        callbackDomain: '',
        requestDomain: ''
      },
      huifuConfig: {
        sysId: '',
        productId: '',
        huifuId: '',
        rsaPrivateKey: '',
        huifuPublicKey: '',
        wxAppId: '',
        callbackDomain: '',
        requestDomain: 'https://api.huifu.com',
        delayAcctFlag: false,
        delayConfirmMaxDays: 150
      },
      serviceProviderList: [],
      channelRule: {
        channelCode: [
          { required: true, message: '请选择支付方式', trigger: 'change' }
        ],
        serviceProviderId: [
          { required: true, message: '请选择渠道商', trigger: 'blur' }
        ],
        channelAccount: [
          { required: true, message: '请输入渠道账户', trigger: 'blur' }
        ],
        channelPassword: [
          { required: true, message: '请输入渠道密码', trigger: 'blur' }
        ],
        adminPeople: [
          { required: true, message: '请输入账户负责人', trigger: 'blur' }
        ]
      },
      loading: false,
      fileList: [{
        name: 'certificateFile',
        file: null
      }, {
        name: 'certificateKeyFile',
        file: null
      }],
      certificateFileList: [],
      certificateKeyFileList: []
    }
  },
  computed: {
    propVisible: {
      get() {
        return this.visible
      },
      set() {
      }
    },
    channelTypeLabel() {
      const item = this.serviceProviderList.find(i => i.code === this.form.channelCode)
      return (item && item.name) || this.form.channelName || this.form.channelCode || ''
    }
  },
  created() {
    this.init()
    loadServiceProviderDict().then(list => {
      this.serviceProviderList = list
      this.syncChannelNameFromCode()
    })
    console.log('param:', this.param)
    if (this.param.id) {
      getInfo(this.param.id).then(res => {
        this.form = res.data || this.form
        this.syncChannelNameFromCode()
        const code = this.form.channelCode
        if (code === 'wxpay') {
          this.wxConfig = JSON.parse(this.form.configStr)
        } else if (code === 'wxpay_partner') {
          this.wxPartnerConfig = JSON.parse(this.form.configStr)
        } else if (code === 'alipay') {
          this.aliConfig = Object.assign({}, this.aliConfig, JSON.parse(this.form.configStr || '{}'))
          if (!this.aliConfig.signType) {
            this.aliConfig.signType = 'RSA2'
          }
        } else if (code === 'tzbank') {
          this.tzbankConfig = JSON.parse(this.form.configStr)
        } else if (code === 'huifu') {
          this.huifuConfig = Object.assign({}, this.huifuConfig, JSON.parse(this.form.configStr))
        }
      })
    }
  },
  methods: {
    syncChannelNameFromCode() {
      const item = this.serviceProviderList.find(i => i.code === this.form.channelCode)
      if (item) {
        this.form.channelName = item.name
      }
    },
    onChannelCodeChange(code) {
      this.form.channelCode = code || ''
      const item = this.serviceProviderList.find(i => i.code === code)
      this.form.channelName = item ? item.name : ''
    },
    // 选择文件
    uploadCertificateFile(files) {
      console.log(files)
      this.fileList[0].file = files
    },
    // 选择文件
    uploadCertificateKeyFile(files) {
      console.log(files)
      this.fileList[1].file = files
    },
    // 上传服务器
    submitUpload() {
      if (this.fileList[0].file == null) {
        this.$message.error('请选择.p12文件')
        return false
      }
      if (this.fileList[1].file == null) {
        this.$message.error('请选择.pem文件')
        return false
      }
      this.loading = true
      for (let i = 0; i < this.fileList.length; i++) {
        const param = new FormData()
        param.append('file', this.fileList[i].file.file)
        console.log(param, '上传文件')
        upload('PaymentFile', param).then(res => {
          this.loading = false
          if (res.code === 200) {
            if (this.fileList[i].name === 'certificateFile') {
              this.wxConfig.cert = res.data.url
            } else {
              this.wxConfig.pemCert = res.data.url
            }
            this.$message.success('上传成功')
          } else {
            this.$message.error(res.msg)
          }
        }).catch(() => {
          this.loading = false
          this.$message.error('上传失败，请重试')
        })
      }
    },
    handleRemoveCertificateFile(file, certificateFileList) {
      this.fileList[0].file = null
    },
    handleChangeCertificateFile(file, certificateFileList) {
      if (certificateFileList.length > 1) {
        certificateFileList.splice(0, 1)
      }
    },
    handleRemoveCertificateKeyFile(file, certificateKeyFileList) {
      this.fileList[1].file = null
    },
    handleChangeCertificateKeyFile(file, certificateKeyFileList) {
      if (certificateKeyFileList.length > 1) {
        certificateKeyFileList.splice(0, 1)
      }
    },
    async init() {

    },
    close(done) {
      this.$emit('update:visible', false)
      if (typeof done === 'function') {
        done()
      }
    },
    confirm() {
      if (this.form.channelCode === 'huifu') {
        this.form.serviceProviderId = 'huifu'
        const required = ['sysId', 'productId', 'huifuId', 'rsaPrivateKey', 'huifuPublicKey', 'wxAppId', 'callbackDomain']
        if (required.some(k => !this.huifuConfig[k] || !String(this.huifuConfig[k]).trim())) {
          this.$message.warning('请完整填写汇付配置（请求域名、延迟入账除外）')
          return
        }
      }
      if (this.form.channelCode === 'alipay') {
        this.form.serviceProviderId = 'alipay'
        if (!this.aliConfig.signType || !String(this.aliConfig.signType).trim()) {
          this.aliConfig.signType = 'RSA2'
        }
        const required = ['appId', 'privateKey', 'alipayPublicKey', 'callbackDomain']
        if (required.some(k => !this.aliConfig[k] || !String(this.aliConfig[k]).trim())) {
          this.$message.warning('请完整填写支付宝直连配置：应用 AppId、私钥、支付宝公钥、回调域名')
          return
        }
      }
      this.$refs.form.validate(valid => {
        const code = this.form.channelCode
        this.syncChannelNameFromCode()
        if (code === 'wxpay') {
          this.form.configStr = JSON.stringify(this.wxConfig)
        } else if (code === 'wxpay_partner') {
          this.form.serviceProviderId = 'wxpay_partner'
          this.wxPartnerConfig.merchantMode = 'PARTNER'
          this.form.configStr = JSON.stringify(this.wxPartnerConfig)
        } else if (code === 'alipay') {
          // 只落直连支付识别的字段，避免旧表单杂项写入 config_str
          this.form.configStr = JSON.stringify({
            appId: (this.aliConfig.appId || '').trim(),
            opAppId: (this.aliConfig.opAppId || '').trim(),
            privateKey: (this.aliConfig.privateKey || '').trim(),
            alipayPublicKey: (this.aliConfig.alipayPublicKey || '').trim(),
            signType: (this.aliConfig.signType || 'RSA2').trim(),
            callbackDomain: (this.aliConfig.callbackDomain || '').trim(),
            gateway: (this.aliConfig.gateway || '').trim(),
            aesKey: (this.aliConfig.aesKey || '').trim()
          })
        } else if (code === 'tzbank') {
          this.form.configStr = JSON.stringify(this.tzbankConfig)
        } else if (code === 'huifu') {
          this.form.configStr = JSON.stringify(this.huifuConfig)
        }
        if (valid) {
          if (this.param.id) {
            update(this.param.id, this.form).then(response => {
              this.$message.success(response.msg)
              this.$emit('search')
              this.close()
            })
          } else {
            save(this.form).then(response => {
              this.$message.success(response.msg)
              this.$emit('search')
              this.close()
            })
          }
        }
      })
    }
  }
}
</script>
<style lang="scss">
.payment-channel-drawer .el-drawer__body {
  display: flex;
  flex-direction: column;
  padding: 0;
  height: 100%;
  overflow: hidden;
  background: #f5f7fa;
}
.payment-channel-drawer .el-drawer__header {
  margin-bottom: 0;
  padding: 16px 24px;
  border-bottom: 1px solid #ebeef5;
  background: #fff;
  flex-shrink: 0;
}
</style>

<style lang="scss" scoped>
.payment-channel-drawer__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 20px 20px;
  background: #fff;
}
.payment-channel-drawer__footer {
  flex-shrink: 0;
  padding: 12px 24px;
  border-top: 1px solid #ebeef5;
  text-align: right;
  background: #fff;
}

.huifu-delay-control {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  min-height: 32px;
}

.ali-field-with-tip {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 100%;
  gap: 4px;
}

.huifu-tip {
  margin-left: 10px;
  color: #909399;
  font-size: 12px;
  line-height: 1.4;
}

.ali-field-with-tip .huifu-tip {
  margin-left: 0;
}

.huifu-delay-item {
  >>> .el-form-item__content {
    display: flex;
    align-items: center;
  }
}

.drawer-form {
  >>> .el-form-item {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    width: 100%;
    margin-right: 0;
    padding-right: 8px;
    box-sizing: border-box;

    .el-form-item__label {
      flex: 0 0 158px;
      float: none;
      text-align: right;
      line-height: 36px;
      padding-right: 12px;
      box-sizing: border-box;
      white-space: nowrap;
    }

    .el-form-item__label-wrap {
      margin-left: 0 !important;
      flex: 0 0 auto;
    }

    .el-form-item__content {
      flex: 1 1 auto;
      min-width: 0;
      width: auto !important;
      margin-left: 0 !important;
      line-height: 36px;
    }

    .el-date-editor,
    .el-select,
    .el-input,
    .el-input-number {
      width: 100%;
    }
  }
}
</style>
