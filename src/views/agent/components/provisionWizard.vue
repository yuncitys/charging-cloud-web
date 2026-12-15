<template>
  <el-dialog
    :title="dialogTitle"
    :visible.sync="visible"
    :close-on-click-modal="false"
    :show-close="!submitting"
    :close-on-press-escape="!submitting"
    :before-close="handleBeforeClose"
    :append-to-body="true"
    :destroy-on-close="true"
    width="720px"
    @close="handleClose"
  >
    <el-steps :active="activeStep" simple style="margin-bottom: 20px;">
      <el-step title="基本信息" icon="el-icon-edit" />
      <el-step title="开通模块" icon="el-icon-menu" />
      <el-step title="授权渠道" icon="el-icon-connection" />
      <el-step title="管理员账号" icon="el-icon-user" />
    </el-steps>

    <el-alert
      v-if="catalogError"
      type="error"
      :closable="false"
      show-icon
      title="产品目录加载失败，无法继续开通（否则会漏开模块/渠道）"
      style="margin-bottom: 12px;"
    >
      <el-button type="text" size="mini" @click="loadCatalog">重新加载</el-button>
    </el-alert>

    <!-- 步骤 1：基本信息 -->
    <el-form
      v-if="activeStep === 0"
      ref="basicForm"
      :model="form"
      :rules="basicRules"
      label-width="130px"
    >
      <el-form-item label="租户名称" prop="name">
        <el-input v-model="form.name" placeholder="中文/英文/数字，最多 30 字，不可重复" maxlength="30" />
      </el-form-item>
      <el-form-item label="公司名称" prop="companyName">
        <el-input v-model="form.companyName" placeholder="请输入公司名称" maxlength="50" />
      </el-form-item>
      <el-form-item label="统一社会信用代码" prop="socialCreditCode">
        <el-input v-model="form.socialCreditCode" placeholder="18 位，不可重复" maxlength="50" />
      </el-form-item>
      <el-form-item label="租户管理员" prop="manageName">
        <el-input v-model="form.manageName" placeholder="管理员姓名" maxlength="20" />
      </el-form-item>
      <el-form-item label="联系方式" prop="contactInfo">
        <el-input v-model="form.contactInfo" placeholder="手机号 / 座机 / 邮箱" maxlength="50" />
      </el-form-item>
      <el-form-item label="备注">
        <el-input v-model="form.operatorRemark" type="textarea" :rows="2" maxlength="200" show-word-limit />
      </el-form-item>
    </el-form>

    <!-- 步骤 2：开通模块 -->
    <div v-if="activeStep === 1" v-loading="catalogLoading">
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="按需勾选业务模块；基础平台所有租户必有。只开单车的租户登录后看不到汽车相关菜单与订单 tab。"
        style="margin-bottom: 12px;"
      />
      <el-checkbox-group v-model="form.moduleCodes">
        <el-checkbox
          v-for="item in modules"
          :key="item.productCode"
          :label="item.productCode"
          :disabled="item.productCode === 'core'"
        >
          {{ item.productName }}
          <span class="code-tag">{{ item.productCode }}</span>
        </el-checkbox>
      </el-checkbox-group>
    </div>

    <!-- 步骤 3：授权渠道 -->
    <div v-if="activeStep === 2" v-loading="catalogLoading">
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="不勾选表示该租户不能使用对应渠道（支付发起会被拒、开票渠道下拉不展示）。未接入的渠道不可选。"
        style="margin-bottom: 12px;"
      />
      <div v-for="group in serviceGroups" :key="group.code" class="service-group">
        <div class="group-title">{{ group.label }}</div>
        <el-checkbox-group v-model="form.serviceProducts">
          <el-checkbox
            v-for="item in group.items"
            :key="item.productCode"
            :label="item.productCode"
            :disabled="item.status !== 0"
          >
            {{ item.productName }}
            <span class="code-tag">{{ item.productCode }}</span>
            <el-tag v-if="item.status !== 0" size="mini" type="info">未接入</el-tag>
          </el-checkbox>
        </el-checkbox-group>
      </div>
    </div>

    <!-- 步骤 4：管理员账号 -->
    <el-form
      v-if="activeStep === 3"
      ref="adminForm"
      :model="form"
      :rules="adminRules"
      label-width="130px"
    >
      <el-form-item label="登录账号" prop="adminName">
        <el-input v-model="form.adminName" placeholder="留空则用租户名称（最多 20 字）" maxlength="20" />
      </el-form-item>
      <el-form-item label="姓名" prop="adminFullname">
        <el-input v-model="form.adminFullname" placeholder="留空则用租户管理员姓名" maxlength="20" />
      </el-form-item>
      <el-form-item label="手机号" prop="adminPhone">
        <el-input v-model="form.adminPhone" placeholder="留空则用联系方式（联系方式为邮箱时必须填手机号）" maxlength="20" />
      </el-form-item>
      <el-form-item label="初始密码" prop="adminPassword">
        <el-input v-model="form.adminPassword" placeholder="留空默认 888888" maxlength="20" show-password />
      </el-form-item>
      <el-form-item label="授权有效期">
        <el-radio-group v-model="form.expireMode">
          <el-radio label="forever">永久</el-radio>
          <el-radio label="days">限期</el-radio>
        </el-radio-group>
        <el-input-number
          v-if="form.expireMode === 'days'"
          v-model="form.expireDays"
          :min="1"
          :max="3650"
          :step="30"
          controls-position="right"
          style="margin-left: 8px;"
        />
        <span v-if="form.expireMode === 'days'" class="hint">天</span>
      </el-form-item>
    </el-form>

    <!-- 成功结果 -->
    <div v-if="result" class="result">
      <el-result icon="success" title="租户已开通" :sub-title="'租户ID：' + result.tenantId">
        <template slot="extra">
          <el-descriptions :column="1" border size="small" style="text-align: left;">
            <el-descriptions-item label="登录账号">{{ result.adminName }}</el-descriptions-item>
            <el-descriptions-item label="初始密码">
              <span class="pwd">{{ result.initialPassword }}</span>
              <el-button type="text" size="mini" @click="copyPassword">复制</el-button>
            </el-descriptions-item>
            <el-descriptions-item label="已开通">{{ result.products.join('、') }}</el-descriptions-item>
            <el-descriptions-item label="可用菜单">{{ result.menus }} 条（角色绑定 {{ result.roleMenus }} 条）</el-descriptions-item>
            <el-descriptions-item label="有效期">{{ result.expireTime || '永久' }}</el-descriptions-item>
          </el-descriptions>
        </template>
      </el-result>
    </div>

    <div slot="footer" class="dialog-footer">
      <template v-if="!result">
        <el-button v-if="activeStep > 0" @click="prevStep">上一步</el-button>
        <el-button
          v-if="activeStep < 3"
          type="primary"
          :loading="catalogLoading"
          :disabled="catalogError && activeStep >= 1"
          @click="nextStep"
        >下一步</el-button>
        <el-button
          v-else
          type="primary"
          :loading="submitting"
          :disabled="!!catalogError"
          @click="submit"
        >提交开通</el-button>
      </template>
      <el-button v-else type="primary" @click="handleClose">完成</el-button>
    </div>
  </el-dialog>
</template>

<script>
import { getEntitlementCatalog } from '@/api/operator/entitlement'
import { provisionTenant } from '@/api/operator/operator'

const SERVICE_LABELS = {
  pay: '支付渠道',
  invoice: '开票渠道',
  map: '地图渠道',
  interconnection: '互联互通'
}

export default {
  name: 'TenantProvisionWizard',
  data() {
    const phoneOrMail = (_rule, value, callback) => {
      const ok = /^(?:1[3-9]\d{9}|0\d{2,3}[-#]?\d{7,8}|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})$/.test(value)
      ok ? callback() : callback(new Error('请输入正确的手机号/座机/邮箱'))
    }
    // 留空时后端会用「联系方式」当管理员手机号：若联系方式不是手机号，必须在这里就提示
    const phoneOnly = (_rule, value, callback) => {
      if (value) {
        /^1[3-9]\d{9}$/.test(value) ? callback() : callback(new Error('请输入正确的手机号'))
        return
      }
      const contact = (this.form.contactInfo || '').trim()
      if (!/^1[3-9]\d{9}$/.test(contact)) {
        callback(new Error('联系方式不是手机号，请填写管理员手机号'))
        return
      }
      callback()
    }
    // 登录账号留空时后端用租户名称，而 admin_name 只有 20 位
    const adminNameRule = (_rule, value, callback) => {
      const actual = (value || '').trim() || (this.form.name || '').trim()
      if (actual.length > 20) {
        callback(new Error('登录账号不能超过 20 个字符（留空时取租户名称，请显式填写）'))
        return
      }
      callback()
    }
    return {
      visible: false,
      activeStep: 0,
      submitting: false,
      catalogLoading: false,
      catalogError: false,
      modules: [],
      services: [],
      result: null,
      form: this.defaultForm(),
      basicRules: {
        name: [{ required: true, message: '请输入租户名称', trigger: 'blur' }],
        companyName: [{ required: true, message: '请输入公司名称', trigger: 'blur' }],
        socialCreditCode: [
          { required: true, message: '请输入统一社会信用代码', trigger: 'blur' },
          { min: 18, message: '统一社会信用代码不能低于 18 位', trigger: 'blur' }
        ],
        manageName: [{ required: true, message: '请输入租户管理员', trigger: 'blur' }],
        contactInfo: [
          { required: true, message: '请输入联系方式', trigger: 'blur' },
          { validator: phoneOrMail, trigger: 'blur' }
        ]
      },
      adminRules: {
        adminName: [{ validator: adminNameRule, trigger: 'blur' }],
        adminFullname: [{ max: 20, message: '姓名不能超过 20 个字符', trigger: 'blur' }],
        adminPhone: [{ validator: phoneOnly, trigger: 'blur' }]
      }
    }
  },
  computed: {
    dialogTitle() {
      return this.result ? '开通成功' : '开通租户（' + (this.activeStep + 1) + '/4）'
    },
    serviceGroups() {
      const groups = {}
      this.services.forEach(item => {
        const code = String(item.productCode || '').split('.')[0]
        if (!groups[code]) {
          groups[code] = { code, label: SERVICE_LABELS[code] || code, items: [] }
        }
        groups[code].items.push(item)
      })
      return Object.keys(groups).map(key => groups[key])
    }
  },
  methods: {
    defaultForm() {
      return {
        name: '',
        companyName: '',
        socialCreditCode: '',
        manageName: '',
        contactInfo: '',
        operatorRemark: '',
        moduleCodes: ['core'],
        serviceProducts: [],
        adminName: '',
        adminFullname: '',
        adminPhone: '',
        adminPassword: '',
        expireMode: 'forever',
        expireDays: 30
      }
    },
    open() {
      this.visible = true
      this.activeStep = 0
      this.result = null
      this.form = this.defaultForm()
      this.loadCatalog()
      this.$nextTick(() => {
        this.$refs.basicForm && this.$refs.basicForm.clearValidate()
      })
    },
    loadCatalog() {
      this.catalogLoading = true
      this.catalogError = false
      getEntitlementCatalog()
        .then(res => {
          if (res && res.code === 200) {
            this.modules = (res.data && res.data.modules) || []
            this.services = (res.data && res.data.services) || []
          } else {
            this.catalogError = true
            this.$message.error((res && res.msg) || '产品目录加载失败')
          }
        })
        .catch(() => {
          // 目录拿不到就无法选模块/渠道，必须拦住后续步骤，否则会静默只开 core
          this.catalogError = true
        })
        .finally(() => {
          this.catalogLoading = false
        })
    },
    nextStep() {
      if (this.activeStep === 0) {
        this.$refs.basicForm.validate(valid => {
          if (valid) {
            this.activeStep = 1
          }
        })
        return
      }
      this.activeStep += 1
    },
    prevStep() {
      if (this.activeStep > 0) {
        this.activeStep -= 1
      }
    },
    submit() {
      if (this.submitting || this.catalogError) {
        return
      }
      if (this.form.expireMode === 'days' && !(this.form.expireDays >= 1)) {
        this.$message.error('请填写授权天数（至少 1 天）')
        return
      }
      this.$refs.adminForm.validate(valid => {
        if (!valid) {
          return
        }
        const payload = {
          name: this.form.name,
          companyName: this.form.companyName,
          socialCreditCode: this.form.socialCreditCode,
          manageName: this.form.manageName,
          contactInfo: this.form.contactInfo,
          operatorRemark: this.form.operatorRemark,
          moduleCodes: this.form.moduleCodes,
          serviceProducts: this.form.serviceProducts,
          adminName: this.form.adminName,
          adminFullname: this.form.adminFullname,
          adminPhone: this.form.adminPhone,
          adminPassword: this.form.adminPassword,
          expireDays: this.form.expireMode === 'days' ? this.form.expireDays : 0
        }
        this.submitting = true
        provisionTenant(payload)
          .then(res => {
            if (res && res.code === 200) {
              this.result = res.data
              this.$message.success('租户开通成功')
              this.$emit('success')
            } else {
              this.$message.error((res && res.msg) || '开通失败')
            }
          })
          .catch(err => {
            this.$message.error((err && err.message) || '开通失败，请稍后重试')
          })
          .finally(() => {
            this.submitting = false
          })
      })
    },
    copyPassword() {
      const pwd = this.result && this.result.initialPassword
      if (!pwd) {
        return
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(pwd).then(() => this.$message.success('已复制'))
      } else {
        this.$message.warning('当前浏览器不支持一键复制，请手动记录')
      }
    },
    handleBeforeClose(done) {
      // 提交中不允许关闭：否则租户已建但「只返回一次」的初始密码会被丢掉
      if (this.submitting) {
        return
      }
      done()
    },
    handleClose() {
      this.visible = false
      this.result = null
    }
  }
}
</script>

<style scoped>
.service-group {
  margin-bottom: 8px;
}
.group-title {
  font-weight: 600;
  color: #303133;
  margin: 10px 0 6px;
}
.code-tag {
  color: #909399;
  font-size: 12px;
  margin-left: 4px;
}
.hint {
  color: #909399;
  font-size: 12px;
}
.pwd {
  font-family: Menlo, Monaco, monospace;
  font-weight: 600;
  margin-right: 8px;
}
.result {
  padding: 4px 0 12px;
}
</style>
