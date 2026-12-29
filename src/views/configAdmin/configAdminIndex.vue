<template>
  <div class="app-container">
    <el-tabs :tab-position="tabPosition" style="height: 100%;">
      <el-tab-pane label="充值规则配置">
        <el-form ref="form" :model="formData" label-width="80px">
          <el-form-item label="充值规则">
            <el-radio-group v-model="formData.IS_PRESTORE">
              <el-radio v-for="item in rechargeModeOptions" :key="item.value" :label="String(item.value)">
                {{ item.label }}
              </el-radio>
            </el-radio-group>
          </el-form-item>
        </el-form>
        <div class="" style="display: flex; margin-left: 50px;">
          <el-button type="primary" @click="onSubmit(1)">保存</el-button>
          <el-button>取消</el-button>
        </div>
      </el-tab-pane>
      <el-tab-pane label="支付方式配置" />
      <el-tab-pane label="提现规则配置">
        <el-form ref="form" :model="formData" label-width="80px">
          <el-form-item label="提现阈值">
            <el-input v-model="formData.MAX_CASH_WITHDRAW" style="width: 200px;" type="number" placeholder="提现阈值" clearable />
          </el-form-item>
          <el-form-item label="提现费率">
            <el-input v-model="formData.RATE_WITHDRAW" style="width: 200px;" type="number" placeholder="提现费率" clearable>
              <template slot="append">%</template>
            </el-input>
          </el-form-item>
        </el-form>
        <div class="" style="display: flex; margin-left: 50px;">
          <el-button type="primary" @click="onSubmit(2)">保存</el-button>
          <el-button>取消</el-button>
        </div>
      </el-tab-pane>
      <el-tab-pane label="微信小程序配置">
        <el-form ref="form" :model="formData" label-width="150px">
          <el-form-item label="小程序AppId">
            <el-input v-model="formData.MINI_APPID" style="width: 320px;" type="text" placeholder="微信小程序AppId" clearable />
          </el-form-item>
          <el-form-item label="小程序Secret">
            <el-input v-model="formData.MINI_APPSECRET" style="width: 320px;" type="text" placeholder="微信小程序Secret" clearable />
          </el-form-item>
          <div class="" style="display: flex; margin-left: 50px;">
            <el-button type="primary" @click="onSubmit(3)">保存</el-button>
            <el-button>取消</el-button>
          </div>
        </el-form>
      </el-tab-pane>
      <el-tab-pane label="微信公众号配置">
        <el-form ref="form" :model="formData" label-width="150px">
          <el-form-item label="公众号AppId">
            <el-input v-model="formData.WECHAT_MP_APPID" style="width: 320px;" type="text" placeholder="微信公众号AppId（H5 模板消息）" clearable />
          </el-form-item>
          <el-form-item label="公众号Secret">
            <el-input v-model="formData.WECHAT_MP_APPSECRET" style="width: 320px;" type="text" placeholder="微信公众号Secret" clearable />
          </el-form-item>
          <el-form-item label="公众号AccessToken">
            <el-input v-model="formData.WECHAT_ACCESS_TOKEN" style="width: 400px;" type="text" placeholder="公众号AccessToken（可留空）" clearable />
          </el-form-item>
          <div class="" style="display: flex; margin-left: 50px;">
            <el-button type="primary" @click="onSubmit(4)">保存</el-button>
            <el-button>取消</el-button>
          </div>
        </el-form>
      </el-tab-pane>
      <el-tab-pane label="支付宝小程序配置">
        <el-form ref="form" :model="formData" label-width="170px">
          <el-form-item label="支付宝小程序AppId">
            <el-input v-model="formData.ALIPAY_MINI_APPID" style="width: 320px;" type="text" placeholder="支付宝小程序AppId" clearable />
          </el-form-item>
          <el-form-item label="小程序应用私钥">
            <el-input v-model="formData.ALIPAY_MINI_PRIVATE_KEY" type="textarea" :rows="3" placeholder="支付宝小程序应用私钥（支持 file: 相对路径）" />
          </el-form-item>
          <el-form-item label="支付宝公钥">
            <el-input v-model="formData.ALIPAY_MINI_PUBLIC_KEY" type="textarea" :rows="3" placeholder="支付宝公钥（支持 file: 相对路径）" />
          </el-form-item>
          <el-form-item label="内容加密AES密钥">
            <el-input v-model="formData.ALIPAY_MINI_AES_KEY" style="width: 420px;" type="text" placeholder="支付宝小程序AES密钥（支持 file: 相对路径）" clearable />
          </el-form-item>
          <div class="" style="display: flex; margin-left: 50px;">
            <el-button type="primary" @click="onSubmit(5)">保存</el-button>
            <el-button>取消</el-button>
          </div>
        </el-form>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script>
import {
  getList,
  saveConfig
} from '@/api/configAdmin/configAdmin.js'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'configAdminIndex',
  data() {
    return {
      tabPosition: 'left',

      formData: {
        IS_PRESTORE: '',
        MAX_CASH_WITHDRAW: '',
        RATE_WITHDRAW: 0,
        MINI_APPID: '',
        MINI_APPSECRET: '',
        WECHAT_MP_APPID: '',
        WECHAT_MP_APPSECRET: '',
        WECHAT_ACCESS_TOKEN: '',
        ALIPAY_MINI_APPID: '',
        ALIPAY_MINI_PRIVATE_KEY: '',
        ALIPAY_MINI_PUBLIC_KEY: '',
        ALIPAY_MINI_AES_KEY: ''
      },
      rechargeModeOptions: []
    }
  },
  created() {
    this.$dict.getRechargeRuleModeOptions().then(list => {
      this.rechargeModeOptions = list || []
    })
    this.getLists()
  },
  methods: {
    onSubmit(type) {
      let data = ''
      if (type === 1) {
        const IS_PRESTORE = this.formData.IS_PRESTORE
        if (IS_PRESTORE == null) {
          this.$message.error('请选择充值类型')
          return false
        }
        data = {
          IS_PRESTORE: IS_PRESTORE
        }
      } else if (type === 2) {
        const MAX_CASH_WITHDRAW = this.formData.MAX_CASH_WITHDRAW
        const RATE_WITHDRAW = this.formData.RATE_WITHDRAW
        // 原判断是 == ''，数字 0 视为未填，字符串 '0' 不算
        if (MAX_CASH_WITHDRAW === '' || MAX_CASH_WITHDRAW == null || MAX_CASH_WITHDRAW === undefined || MAX_CASH_WITHDRAW === 0) {
          this.$message.error('请输入提现阈值')
          return false
        }
        if (RATE_WITHDRAW === '' || RATE_WITHDRAW == null || RATE_WITHDRAW === undefined || RATE_WITHDRAW === 0) {
          this.$message.error('请输入提现费率')
          return false
        }
        data = {
          MAX_CASH_WITHDRAW: MAX_CASH_WITHDRAW,
          RATE_WITHDRAW: RATE_WITHDRAW
        }
      } else if (type === 3) {
        const MINI_APPID = this.formData.MINI_APPID
        const MINI_APPSECRET = this.formData.MINI_APPSECRET
        if (MINI_APPID === '' || MINI_APPID == null || MINI_APPID === undefined || MINI_APPID === 0) {
          this.$message.error('小程序AppId不能为空')
          return false
        }
        if (MINI_APPSECRET === '' || MINI_APPSECRET == null || MINI_APPSECRET === undefined || MINI_APPSECRET === 0) {
          this.$message.error('小程序Secret不能为空')
          return false
        }
        data = {
          MINI_APPID: MINI_APPID,
          MINI_APPSECRET: MINI_APPSECRET
        }
      } else if (type === 4) {
        data = {
          WECHAT_MP_APPID: this.formData.WECHAT_MP_APPID,
          WECHAT_MP_APPSECRET: this.formData.WECHAT_MP_APPSECRET,
          WECHAT_ACCESS_TOKEN: this.formData.WECHAT_ACCESS_TOKEN
        }
      } else if (type === 5) {
        data = {
          ALIPAY_MINI_APPID: this.formData.ALIPAY_MINI_APPID,
          ALIPAY_MINI_PRIVATE_KEY: this.formData.ALIPAY_MINI_PRIVATE_KEY,
          ALIPAY_MINI_PUBLIC_KEY: this.formData.ALIPAY_MINI_PUBLIC_KEY,
          ALIPAY_MINI_AES_KEY: this.formData.ALIPAY_MINI_AES_KEY
        }
      }
      if (data === '' || data == null || data === undefined) {
        this.$message.error('参数不能为空')
        return false
      }
      saveConfig(data).then(res => {
        if (res.code === 200) {
          this.$message.success(res.msg)
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    getLists() {
      getList().then(res => {
        console.log(res)
        if (res.code === 200) {
          this.formData = Object.assign({}, this.formData, res.data || {})
        } else {
          this.$message.error(res.msg)
        }
      })
    }
  }
}
</script>

<style>
  .itemBody{
    display: flex;
  }
</style>
