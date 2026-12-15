<template>
  <!-- Element UI 2.15 的 el-drawer 只在 mounted 时 visible 为 true 才渲染 body，故加 v-if -->
  <el-drawer
    v-if="visible"
    :title="drawerTitle"
    :visible.sync="visible"
    :show-close="!submitting"
    :close-on-press-escape="!submitting"
    :before-close="handleBeforeClose"
    :append-to-body="true"
    :destroy-on-close="true"
    :wrapper-closable="false"
    direction="rtl"
    size="820px"
    custom-class="tenant-provision-drawer"
    @close="handleClose"
  >
    <div v-loading="catalogLoading" class="tenant-drawer-body">
      <div class="section-card">
        <el-steps :active="activeStep" align-center finish-status="success" class="provision-steps">
          <el-step title="基本信息" description="租户主体与联系人" />
          <el-step title="开通模块" description="决定能看到哪些菜单" />
          <el-step title="授权渠道" description="支付 / 开票 / 互联" />
          <el-step title="管理员账号" description="开通后即可登录" />
        </el-steps>
      </div>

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

      <!-- 成功结果 -->
      <div v-if="result" class="section-card">
        <el-result icon="success" title="租户已开通" :sub-title="'租户ID：' + result.tenantId">
          <template slot="extra">
            <el-descriptions :column="1" border size="small" style="text-align: left;">
              <el-descriptions-item label="登录账号">{{ result.adminName }}</el-descriptions-item>
              <el-descriptions-item label="初始密码">
                <span class="pwd">{{ result.initialPassword }}</span>
                <el-button type="text" size="mini" @click="copyPassword">复制</el-button>
                <span class="hint">（只显示这一次，关闭后不可再查看）</span>
              </el-descriptions-item>
              <el-descriptions-item label="已开通">{{ result.products.join('、') }}</el-descriptions-item>
              <el-descriptions-item label="可用菜单">
                {{ result.menus }} 条（角色绑定 {{ result.roleMenus }} 条）
              </el-descriptions-item>
              <el-descriptions-item label="有效期">{{ result.expireTime || '永久' }}</el-descriptions-item>
            </el-descriptions>
          </template>
        </el-result>
      </div>

      <!-- 步骤 1：基本信息 -->
      <div v-if="!result && activeStep === 0" class="section-card">
        <div class="section-card__head">
          <div class="section-card__title">租户主体信息</div>
        </div>
        <el-form ref="basicForm" :model="form" :rules="basicRules" label-position="top" class="two-col-form">
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="租户名称" prop="name">
                <el-input v-model="form.name" placeholder="中文/英文/数字，最多 30 字，不可重复" maxlength="30" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="公司名称" prop="companyName">
                <el-input v-model="form.companyName" placeholder="营业执照上的公司全称" maxlength="50" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="统一社会信用代码" prop="socialCreditCode">
                <el-input v-model="form.socialCreditCode" placeholder="18 位，用于生成电桩编码" maxlength="50" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="租户管理员" prop="manageName">
                <el-input v-model="form.manageName" placeholder="对接人姓名" maxlength="20" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="联系方式" prop="contactInfo">
                <el-input v-model="form.contactInfo" placeholder="手机号 / 座机 / 邮箱" maxlength="50" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="备注">
                <el-input v-model="form.operatorRemark" placeholder="选填，如合作模式、归属渠道" maxlength="200" />
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>
      </div>

      <!-- 步骤 2：开通模块 -->
      <div v-if="!result && activeStep === 1" class="section-card">
        <div class="section-card__head">
          <div class="section-card__title">
            业务模块<small>勾选后该租户才能看到对应菜单与按钮；点标题展开可查看具体范围</small>
          </div>
        </div>
        <div
          v-for="item in modules"
          :key="item.productCode"
          class="module-item"
          :class="{ 'is-on': form.moduleCodes.includes(item.productCode), 'is-fixed': item.productCode === 'core' }"
        >
          <div class="module-item__row">
            <el-checkbox
              :value="form.moduleCodes.includes(item.productCode)"
              :disabled="item.productCode === 'core'"
              class="module-item__check"
              @click.native.prevent.stop="toggleModule(item)"
              @keyup.native.stop
            >
              {{ item.productName }}
            </el-checkbox>
            <span class="code-tag">{{ item.productCode }}</span>
            <el-tag v-if="item.productCode === 'core'" size="mini" type="info" effect="plain">必有</el-tag>
            <span class="module-item__meta">
              <template v-if="summaryFor(item.productCode)">
                页面 {{ summaryFor(item.productCode).pages }} · 按钮 {{ summaryFor(item.productCode).buttons }}
              </template>
            </span>
            <el-button type="text" size="mini" class="module-item__toggle" @click="toggleExpand(item.productCode)">
              {{ expandedModules.includes(item.productCode) ? '收起' : '查看菜单' }}
              <i :class="expandedModules.includes(item.productCode) ? 'el-icon-arrow-up' : 'el-icon-arrow-down'" />
            </el-button>
          </div>
          <div v-if="expandedModules.includes(item.productCode)" v-loading="menuLoading[item.productCode]" class="tree-panel">
            <div v-if="menuError[item.productCode] && !menuLoading[item.productCode]" class="menu-error">
              <span class="hint">菜单加载失败</span>
              <el-button type="text" size="mini" @click="loadModuleTree(item.productCode)">重试</el-button>
            </div>
            <el-tree
              v-else-if="moduleTrees[item.productCode] && moduleTrees[item.productCode].length"
              :data="moduleTrees[item.productCode]"
              :props="{ label: 'title', children: 'children' }"
              node-key="id"
              :default-expanded-keys="defaultExpandKeys(item.productCode)"
              class="module-tree"
            >
              <span slot-scope="{ data }" class="tree-node" :class="{ 'is-context': data.context }">
                <span class="tree-node__type" :class="'type-' + data.menuType">{{ menuTagText(data.menuType) }}</span>
                <span class="tree-node__title">{{ data.title }}</span>
                <span v-if="data.context" class="tree-node__ctx">共用</span>
                <span v-if="data.href" class="tree-node__href">{{ data.href }}</span>
              </span>
            </el-tree>
            <div v-else-if="!menuLoading[item.productCode]" class="hint">该模块暂无菜单</div>
          </div>
        </div>
      </div>

      <!-- 步骤 3：授权渠道 -->
      <div v-if="!result && activeStep === 2" class="section-card">
        <div class="section-card__head">
          <div class="section-card__title">
            三方渠道<small>不勾选＝不允许使用；未接入的渠道暂不可选</small>
          </div>
        </div>
        <div v-for="group in serviceGroups" :key="group.code" class="service-group">
          <div class="service-group__head">
            <div class="service-group__title">
              {{ group.label }}<small>{{ serviceGroupHint(group) }}</small>
            </div>
            <span class="hint">已选 {{ selectedServiceCount(group) }} / {{ group.items.length }}</span>
          </div>
          <el-checkbox-group v-model="form.serviceProducts" class="service-grid">
            <el-checkbox
              v-for="item in group.items"
              :key="item.productCode"
              :label="item.productCode"
              :disabled="item.status !== 0"
              class="service-item"
              :class="{ 'is-offline': item.status !== 0 }"
            >
              <span class="service-item__row">
                <span class="service-item__name">{{ item.productName }}</span>
                <el-tag v-if="item.status !== 0" size="mini" type="info" effect="plain">未接入</el-tag>
              </span>
              <span class="service-item__code">{{ item.productCode }}</span>
            </el-checkbox>
          </el-checkbox-group>
        </div>
      </div>

      <!-- 步骤 4：管理员账号 -->
      <div v-if="!result && activeStep === 3" class="section-card">
        <div class="section-card__head">
          <div class="section-card__title">
            管理员账号<small>开通后可用该账号直接登录；初始密码只展示一次</small>
          </div>
        </div>
        <el-form ref="adminForm" :model="form" :rules="adminRules" label-position="top" class="two-col-form">
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="登录账号" prop="adminName">
                <el-input v-model="form.adminName" placeholder="留空则用租户名称（最多 20 字）" maxlength="20" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="姓名" prop="adminFullname">
                <el-input v-model="form.adminFullname" placeholder="留空则用租户管理员姓名" maxlength="20" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="手机号" prop="adminPhone">
                <el-input v-model="form.adminPhone" placeholder="留空则用联系方式（邮箱时必须填）" maxlength="20" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="初始密码" prop="adminPassword">
                <el-input v-model="form.adminPassword" placeholder="留空默认 888888" maxlength="20" show-password />
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="授权有效期">
                <div class="expire-row">
                  <el-radio-group v-model="form.expireMode">
                    <el-radio-button label="forever">永久</el-radio-button>
                    <el-radio-button label="days">限期</el-radio-button>
                  </el-radio-group>
                  <template v-if="form.expireMode === 'days'">
                    <el-input-number
                      v-model="form.expireDays"
                      :min="1"
                      :max="3650"
                      :step="30"
                      controls-position="right"
                    />
                    <span class="hint">天</span>
                  </template>
                </div>
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>
      </div>
    </div>

    <div class="drawer-footer">
      <div class="drawer-footer__left">
        <template v-if="!result">
          第 {{ activeStep + 1 }} / 4 步 · {{ stepTips[activeStep] }}
        </template>
        <template v-else>可关闭，账号初始密码请及时转交给租户</template>
      </div>
      <div class="drawer-footer__right">
        <template v-if="!result">
          <el-button v-if="activeStep > 0" @click="prevStep">上一步</el-button>
          <el-button v-if="activeStep < 3" type="primary" :disabled="catalogError && activeStep >= 1" @click="nextStep">
            下一步
          </el-button>
          <el-button v-else type="primary" :loading="submitting" :disabled="!!catalogError" @click="submit">
            提交开通
          </el-button>
        </template>
        <el-button v-else type="primary" @click="handleClose">完成</el-button>
      </div>
    </div>
  </el-drawer>
</template>

<script>
import { getEntitlementCatalog, getModuleMenus } from '@/api/operator/entitlement'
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
      catalogStats: {},
      result: null,
      expandedModules: [],
      moduleTrees: {},
      menuLoading: {},
      menuError: {},
      treeReqSeq: 0,
      stepTips: ['填写租户主体与对接人信息', '决定该租户能看到哪些菜单', '决定能用哪些支付/开票/互联渠道', '创建可登录的租户管理员'],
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
    drawerTitle() {
      return this.result ? '开通成功' : '开通租户'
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
    },
    menuSummary() {
      const summary = {}
      Object.keys(this.moduleTrees).forEach(code => {
        let pages = 0
        let buttons = 0
        const walk = nodes => (nodes || []).forEach(n => {
          // context=true 是挂靠祖先（共用目录/页面），不属于该模块，不计入页面/按钮统计
          if (!n.context) {
            if (n.menuType === 2) {
              buttons += 1
            } else if (n.menuType === 1) {
              pages += 1
            }
          }
          walk(n.children)
        })
        walk(this.moduleTrees[code])
        summary[code] = { pages, buttons }
      })
      return summary
    }
  },
  methods: {
    selectedServiceCount(group) {
      const chosen = this.form.serviceProducts || []
      return group.items.filter(item => chosen.indexOf(item.productCode) >= 0).length
    },
    serviceGroupHint(group) {
      const offline = group.items.filter(item => item.status !== 0).length
      if (!offline) {
        return group.items.length + ' 个渠道'
      }
      return group.items.length + ' 个渠道，' + offline + ' 个未接入不可选'
    },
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
      this.catalogError = false
      this.expandedModules = []
      this.moduleTrees = {}
      this.menuLoading = {}
      this.menuError = {}
      // 重开向导时让上一次的在途请求作废，避免旧响应回写
      this.treeReqSeq = (this.treeReqSeq || 0) + 1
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
            // 每个模块的页面/按钮数量（后端 catalog 直出，卡片不用先展开才能看到）
            this.catalogStats = (res.data && res.data.stats) || {}
          } else {
            this.catalogError = true
            this.$message.error((res && res.msg) || '产品目录加载失败')
          }
        })
        .catch(() => {
          this.catalogError = true
        })
        .finally(() => {
          this.catalogLoading = false
        })
    },
    toggleModule(item) {
      if (item.productCode === 'core') {
        return
      }
      const idx = this.form.moduleCodes.indexOf(item.productCode)
      if (idx >= 0) {
        this.form.moduleCodes.splice(idx, 1)
      } else {
        this.form.moduleCodes.push(item.productCode)
      }
    },
    toggleExpand(code) {
      const idx = this.expandedModules.indexOf(code)
      if (idx >= 0) {
        this.expandedModules.splice(idx, 1)
        return
      }
      this.expandedModules.push(code)
      if (!this.moduleTrees[code] && !this.menuLoading[code]) {
        this.loadModuleTree(code)
      }
    },
    loadModuleTree(code) {
      const seq = this.treeReqSeq
      this.menuLoading = Object.assign({}, this.menuLoading, { [code]: true })
      getModuleMenus([code])
        .then(res => {
          if (seq !== this.treeReqSeq) {
            return
          }
          if (res && res.code === 200) {
            const tree = (res.data && res.data.tree) || []
            this.moduleTrees = Object.assign({}, this.moduleTrees, { [code]: tree })
            this.menuError = Object.assign({}, this.menuError, { [code]: false })
          } else {
            this.menuError = Object.assign({}, this.menuError, { [code]: true })
            this.$message.error((res && res.msg) || ('模块菜单加载失败：' + code))
          }
        })
        .catch(() => {
          if (seq === this.treeReqSeq) {
            this.menuError = Object.assign({}, this.menuError, { [code]: true })
            this.$message.error('模块菜单加载失败：' + code)
          }
        })
        .finally(() => {
          if (seq === this.treeReqSeq) {
            this.menuLoading = Object.assign({}, this.menuLoading, { [code]: false })
          }
        })
    },
    defaultExpandKeys(code) {
      // 默认全展开（含共用祖先链与模块自身的目录/页面），打开就能看到模块给到的所有页面与按钮
      const keys = []
      const walk = nodes => (nodes || []).forEach(n => {
        if (n.children && n.children.length) {
          keys.push(n.id)
          walk(n.children)
        }
      })
      walk(this.moduleTrees[code])
      return keys
    },
    summaryFor(code) {
      // 优先用已加载的树统计（与实际展开内容一致），否则用 catalog 直出的统计
      return this.menuSummary[code] || this.catalogStats[code] || null
    },
    menuTagText(menuType) {
      if (menuType === 0) return '目录'
      if (menuType === 1) return '页面'
      return '按钮'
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

<style lang="scss" scoped>
@import '~@/views/agent/styles/tenant-common.scss';

.provision-steps {
  ::v-deep .el-step__title {
    font-size: 13px;
  }
  ::v-deep .el-step__description {
    font-size: 12px;
  }
}

.two-col-form {
  ::v-deep .el-form-item {
    margin-bottom: 14px;
  }
  ::v-deep .el-form-item__label {
    padding-bottom: 4px;
    color: #606266;
    font-size: 13px;
    line-height: 1.4;
  }
}

.module-item {
  border: 1px solid $border;
  border-radius: 8px;
  margin-bottom: 10px;
  overflow: hidden;
  transition: border-color 0.2s;

  &.is-on {
    border-color: rgba(64, 158, 255, 0.45);
    background: #fafcff;
  }

  &__row {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 10px 12px;
  }

  &__check {
    margin-right: 2px;
  }

  &__meta {
    margin-left: auto;
    font-size: 12px;
    color: #909399;
  }

  &__toggle {
    margin-left: 8px;
  }
}

.tree-panel {
  border-top: 1px dashed #ebeef5;
  background: #fafbfc;
  max-height: 300px;
  overflow: auto;
  padding: 8px 12px;
}

.module-tree {
  background: transparent;
}

.tree-node {
  display: inline-flex;
  align-items: center;
  gap: 6px;

  &__type {
    display: inline-block;
    min-width: 34px;
    text-align: center;
    font-size: 11px;
    line-height: 16px;
    border-radius: 3px;
    padding: 0 4px;

    &.type-0 {
      color: #b88230;
      background: #fdf6ec;
    }
    &.type-1 {
      color: #409eff;
      background: #ecf5ff;
    }
    &.type-2 {
      color: #909399;
      background: #f4f4f5;
    }
  }

  &__title {
    color: #303133;
  }

  &__ctx {
    font-size: 11px;
    line-height: 16px;
    color: #909399;
    background: #f4f4f5;
    border-radius: 3px;
    padding: 0 4px;
  }

  &__href {
    color: #c0c4cc;
    font-size: 12px;
  }

  &.is-context .tree-node__title {
    color: #a8abb2;
  }
}

.menu-error {
  padding: 6px 0;
}

.service-group {
  margin-bottom: 14px;

  &:last-child {
    margin-bottom: 0;
  }

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }

  &__title {
    font-size: 13px;
    color: $text-main;
    font-weight: 500;

    small {
      font-weight: 400;
      color: $text-sub;
      margin-left: 6px;
      font-size: 12px;
    }
  }
}

.pwd {
  font-family: Menlo, Monaco, monospace;
  font-weight: 600;
  margin-right: 8px;
}
</style>
