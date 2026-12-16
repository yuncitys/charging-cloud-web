<template>
  <!-- Element UI 2.15 的 el-drawer 只在 mounted 时 visible 为 true 才渲染 body，故加 v-if -->
  <el-drawer
    v-if="visible"
    :title="mode === 'edit' ? '编辑租户' : '租户详情'"
    :visible.sync="visible"
    :before-close="handleBeforeClose"
    :append-to-body="true"
    :destroy-on-close="true"
    :wrapper-closable="mode !== 'edit' && !saving"
    :close-on-press-escape="mode !== 'edit' && !saving"
    direction="rtl"
    size="760px"
    custom-class="tenant-detail-drawer"
    @close="handleClose"
  >
    <div v-loading="loading" class="tenant-drawer-body">
      <div class="section-card tenant-hero">
        <div class="tenant-hero__main">
          <div class="tenant-hero__name">{{ detail.name || '租户' }}</div>
          <div class="tenant-hero__sub">{{ detail.companyName || '-' }}</div>
        </div>
        <div class="tenant-hero__meta">
          <span>租户ID {{ detail.operatorId || detail.tenantId || '-' }}</span>
          <span>创建于 {{ formatTime(detail.createTime) }}</span>
        </div>
      </div>

      <div class="section-card">
        <div class="section-card__head">
          <div class="section-card__title">基本信息</div>
          <el-button v-if="mode === 'detail' && canEdit" type="text" size="mini" @click="switchToEdit">编辑</el-button>
        </div>

        <el-descriptions v-if="mode === 'detail'" :column="2" size="small" :colon="false" class="detail-descriptions">
          <el-descriptions-item label="租户名称">{{ detail.name || '-' }}</el-descriptions-item>
          <el-descriptions-item label="公司名称">{{ detail.companyName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="统一社会信用代码">{{ detail.socialCreditCode || '-' }}</el-descriptions-item>
          <el-descriptions-item label="商户序号">{{ detail.seq || '-' }}</el-descriptions-item>
          <el-descriptions-item label="租户管理员">{{ detail.manageName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="联系方式">{{ detail.contactInfo || '-' }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ formatTime(detail.updateTime) }}</el-descriptions-item>
          <el-descriptions-item label="备注" :span="2">{{ detail.operatorRemark || '-' }}</el-descriptions-item>
        </el-descriptions>

        <el-form v-else ref="form" :model="form" :rules="rules" label-position="top" class="two-col-form">
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="租户名称" prop="name">
                <el-input v-model="form.name" maxlength="30" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="公司名称" prop="companyName">
                <el-input v-model="form.companyName" maxlength="50" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="统一社会信用代码" prop="socialCreditCode">
                <el-input v-model="form.socialCreditCode" maxlength="50" placeholder="18 位" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="租户管理员" prop="manageName">
                <el-input v-model="form.manageName" maxlength="20" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="联系方式" prop="contactInfo">
                <el-input v-model="form.contactInfo" maxlength="50" placeholder="手机号 / 座机 / 邮箱" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="备注">
                <el-input v-model="form.operatorRemark" maxlength="200" />
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-alert
                type="info"
                :closable="false"
                show-icon
                title="修改统一社会信用代码会同步重算商户序号（用于生成电桩编码），请谨慎操作。"
              />
            </el-col>
          </el-row>
        </el-form>
      </div>

      <div class="section-card">
        <div class="section-card__head">
          <div class="section-card__title">已开通能力</div>
          <el-button v-if="canViewEntitlement" type="text" size="mini" @click="$emit('entitlement', detail)">管理能力</el-button>
        </div>
        <div v-if="!canViewEntitlement" class="hint">当前账号无查看能力的权限</div>
        <div v-else class="stat-grid">
          <div class="stat-card">
            <div class="stat-card__label">业务模块</div>
            <div class="stat-card__value">{{ modulesText }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-card__label">三方渠道</div>
            <div class="stat-card__value">{{ servicesText }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-card__label">可用菜单</div>
            <div class="stat-card__value">
              <template v-if="entitlement.unlimited">不限制<small class="hint">（未物化）</small></template>
              <template v-else>{{ menuCount }} 条</template>
            </div>
          </div>
        </div>

        <div v-if="canViewEntitlement && !loading" class="capability-block">
          <div class="capability-row">
            <div class="capability-row__label">业务模块</div>
            <div class="capability-row__chips">
              <el-tag
                v-for="mod in grantedModules"
                :key="mod.code"
                size="mini"
                effect="plain"
                class="cap-chip"
              >{{ mod.name }}<span class="cap-chip__code">{{ mod.code }}</span></el-tag>
              <span v-if="!grantedModules.length" class="hint">未开通模块</span>
            </div>
          </div>
          <div class="capability-row">
            <div class="capability-row__label">三方渠道</div>
            <div class="capability-row__chips">
              <template v-if="grantedServiceGroups.length">
                <div v-for="group in grantedServiceGroups" :key="group.code" class="cap-group">
                  <span class="cap-group__label">{{ group.label }}</span>
                  <el-tag
                    v-for="item in group.items"
                    :key="item.code"
                    size="mini"
                    effect="plain"
                    class="cap-chip"
                  >{{ item.name }}<span class="cap-chip__code">{{ item.code }}</span></el-tag>
                </div>
              </template>
              <span v-else class="hint">未开通渠道</span>
            </div>
          </div>
        </div>
      </div>

      <div class="section-card">
        <div class="section-card__head">
          <div class="section-card__title">
            业务模块菜单<small>点「查看菜单」展开该模块的目录 / 页面 / 按钮</small>
          </div>
        </div>
        <div v-if="!canViewEntitlement" class="hint">当前账号无查看能力的权限</div>
        <div v-else-if="!grantedModules.length" class="hint">未开通业务模块</div>
        <div v-else class="module-menu-list">
          <div v-for="mod in grantedModules" :key="mod.code" class="module-menu-item">
            <div class="module-menu-item__head" @click="toggleModuleMenu(mod.code)">
              <div class="module-menu-item__title">
                <span class="module-menu-item__name">{{ mod.name }}</span>
                <span class="code-tag">{{ mod.code }}</span>
                <span v-if="mod.stats" class="hint">页面 {{ mod.stats.pages }} · 按钮 {{ mod.stats.buttons }}</span>
              </div>
              <el-button type="text" size="mini" @click.stop="toggleModuleMenu(mod.code)">
                {{ expandedMenuCode === mod.code ? '收起' : '查看菜单' }}
                <i :class="expandedMenuCode === mod.code ? 'el-icon-arrow-up' : 'el-icon-arrow-down'" />
              </el-button>
            </div>
            <div
              v-if="expandedMenuCode === mod.code"
              v-loading="!!menuLoading[mod.code]"
              class="module-menu-item__tree"
            >
              <div v-if="menuError[mod.code] && !menuLoading[mod.code]" class="menu-error">
                <span class="hint">菜单加载失败</span>
                <el-button type="text" size="mini" @click="loadModuleTree(mod.code)">重试</el-button>
              </div>
              <module-menu-tree
                v-else-if="menuTrees[mod.code] && menuTrees[mod.code].length"
                :tree="menuTrees[mod.code]"
              />
              <div v-else-if="!menuLoading[mod.code]" class="hint">该模块暂无菜单</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="drawer-footer">
      <div class="drawer-footer__left">
        {{ footerHint }}
      </div>
      <div class="drawer-footer__right">
        <template v-if="mode === 'detail'">
          <el-button :disabled="saving" @click="visible = false">关闭</el-button>
          <el-button v-if="canEdit" type="primary" :disabled="saving" @click="switchToEdit">编辑</el-button>
        </template>
        <template v-else>
          <el-button :disabled="saving" @click="mode = 'detail'">取消编辑</el-button>
          <el-button type="primary" :loading="saving" @click="save">保存</el-button>
        </template>
      </div>
    </div>
  </el-drawer>
</template>

<script>
import { updateOperator } from '@/api/operator/operator'
import {
  getTenantEntitlement,
  getEntitlementCatalog,
  getModuleMenus
} from '@/api/operator/entitlement'
import ModuleMenuTree from './moduleMenuTree.vue'

export default {
  name: 'TenantDetailDrawer',
  components: { ModuleMenuTree },
  data() {
    const phoneOrMail = (_rule, value, callback) => {
      const ok = /^(?:1[3-9]\d{9}|0\d{2,3}[-#]?\d{7,8}|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})$/.test(value)
      ok ? callback() : callback(new Error('请输入正确的手机号/座机/邮箱'))
    }
    return {
      visible: false,
      mode: 'detail',
      loading: false,
      saving: false,
      detail: {},
      entitlement: {},
      catalog: { modules: [], services: [], stats: {}},
      loadSeq: 0,
      expandedMenuCode: '',
      menuTrees: {},
      menuLoading: {},
      menuError: {},
      // 永不重置的递增计数器：即使重开抽屉清空 token map，旧请求的 token 也不会与新请求撞号
      menuReqCounter: 0,
      menuReqToken: {},
      form: {},
      rules: {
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
      }
    }
  },
  computed: {
    tenantId() {
      return this.detail.operatorId || this.detail.tenantId
    },
    footerHint() {
      if (this.mode === 'edit') {
        return '修改后立即生效，租户账号无需重新开通'
      }
      return this.canViewEntitlement ? '能力不在此处修改，点「管理能力」' : '当前账号只能查看基本信息'
    },
    canViewEntitlement() {
      return !!(this.btnAuthen && this.btnAuthen.permsVerifAuthention(':operator:tenant:edit'))
    },
    canEdit() {
      return !!(this.btnAuthen && this.btnAuthen.permsVerifAuthention(':operator:tenant:edit'))
    },
    modulesText() {
      const list = this.entitlement.modules || []
      if (!list.length) {
        return '-'
      }
      return list.map(code => this.moduleLabel(code)).join('、')
    },
    servicesText() {
      const list = this.entitlement.services || []
      return list.length ? list.length + ' 个渠道' : '未开通'
    },
    menuCount() {
      return (this.entitlement.menuIds || []).length
    },
    grantedModules() {
      const list = this.entitlement.modules || []
      const stats = this.catalog.stats || {}
      // 按产品目录顺序展示（基础平台 → 电动单车 → 新能源汽车），不属于目录的编码兜底排后面
      const ordered = (this.catalog.modules || []).map(m => m.productCode).filter(code => list.indexOf(code) >= 0)
      const rest = list.filter(code => ordered.indexOf(code) < 0)
      return ordered.concat(rest).map(code => ({
        code,
        name: this.moduleLabel(code),
        stats: stats[code] || null
      }))
    },
    grantedServiceGroups() {
      const labels = { pay: '支付渠道', invoice: '开票渠道', map: '地图渠道', interconnection: '互联互通' }
      const knownOrder = ['pay', 'invoice', 'map', 'interconnection']
      const byCode = {}
      const orderIndex = {}
      ;(this.catalog.services || []).forEach((item, idx) => {
        byCode[item.productCode] = item
        orderIndex[item.productCode] = idx
      })
      const groups = {}
      ;(this.entitlement.services || []).forEach(code => {
        const domain = String(code).split('.')[0]
        if (!groups[domain]) {
          groups[domain] = { code: domain, label: labels[domain] || domain, items: [] }
        }
        const hit = byCode[code]
        groups[domain].items.push({ code, name: (hit && hit.productName) || code })
      })
      Object.keys(groups).forEach(key => {
        groups[key].items.sort((a, b) => {
          const ia = orderIndex[a.code] == null ? Number.MAX_SAFE_INTEGER : orderIndex[a.code]
          const ib = orderIndex[b.code] == null ? Number.MAX_SAFE_INTEGER : orderIndex[b.code]
          return ia - ib || a.code.localeCompare(b.code)
        })
      })
      // 已知分组按固定顺序（支付/开票/地图/互联互通），未知域名兜底排在后面，不静默丢弃
      const orderedKeys = knownOrder.filter(key => groups[key])
        .concat(Object.keys(groups).filter(key => knownOrder.indexOf(key) < 0).sort())
      return orderedKeys.map(key => groups[key])
    }
  },
  methods: {
    open(row, mode) {
      this.visible = true
      this.mode = mode === 'edit' ? 'edit' : 'detail'
      this.detail = Object.assign({}, row || {})
      this.form = this.toForm(this.detail)
      this.entitlement = {}
      this.catalog = { modules: [], services: [], stats: {}}
      this.expandedMenuCode = ''
      this.menuTrees = {}
      this.menuLoading = {}
      this.menuError = {}
      // 切租户/重开时清空当前令牌 map 即可作废旧请求（计数器 continue 递增，数值不会复用）
      this.menuReqToken = {}
      this.loadEntitlement()
      this.$nextTick(() => {
        this.$refs.form && this.$refs.form.clearValidate()
      })
    },
    toForm(row) {
      return {
        operatorId: row.operatorId || row.tenantId,
        name: row.name || '',
        companyName: row.companyName || '',
        socialCreditCode: row.socialCreditCode || '',
        manageName: row.manageName || '',
        contactInfo: row.contactInfo || '',
        operatorRemark: row.operatorRemark || ''
      }
    },
    loadEntitlement() {
      // 能力接口要求 :operator:tenant:edit；只读角色不请求，避免报错 toast
      if (!this.tenantId || !this.canViewEntitlement) {
        return
      }
      const seq = ++this.loadSeq
      this.loading = true
      // 两个接口分别兜底：目录接口失败只影响名称/统计（退回编码兜底），不应阻断权益信息展示
      const infoReq = getTenantEntitlement(this.tenantId).catch(() => null)
      const catalogReq = getEntitlementCatalog().catch(() => null)
      Promise.all([infoReq, catalogReq])
        .then(([infoRes, catalogRes]) => {
          if (seq !== this.loadSeq) {
            return
          }
          const infoOk = !!(infoRes && infoRes.code === 200)
          if (infoOk) {
            this.entitlement = infoRes.data || {}
          }
          if (catalogRes && catalogRes.code === 200) {
            const data = catalogRes.data || {}
            this.catalog = {
              modules: data.modules || [],
              services: data.services || [],
              stats: data.stats || {}
            }
          }
          if (!infoOk) {
            this.$message.error('能力信息加载失败')
          }
        })
        .finally(() => {
          if (seq === this.loadSeq) {
            this.loading = false
          }
        })
    },
    moduleLabel(code) {
      const hit = (this.catalog.modules || []).find(item => item.productCode === code)
      if (hit && hit.productName) {
        return hit.productName
      }
      const labels = { core: '基础平台', bike: '电动单车', car: '新能源汽车' }
      return labels[code] || code
    },
    toggleModuleMenu(code) {
      if (!this.canViewEntitlement) {
        return
      }
      if (this.expandedMenuCode === code) {
        this.expandedMenuCode = ''
        return
      }
      this.expandedMenuCode = code
      if (!this.menuTrees[code] && !this.menuLoading[code]) {
        this.loadModuleTree(code)
      }
    },
    loadModuleTree(code) {
      // 全局永不重置的递增令牌 + 按 code 存当前令牌：
      // 不同模块并发互不串号；切租户清空 map 后旧请求的数值令牌也不会与新请求撞号
      const token = ++this.menuReqCounter
      this.menuReqToken = Object.assign({}, this.menuReqToken, { [code]: token })
      this.menuLoading = Object.assign({}, this.menuLoading, { [code]: true })
      this.menuError = Object.assign({}, this.menuError, { [code]: false })
      const isCurrent = () => this.menuReqToken[code] === token
      getModuleMenus([code])
        .then(res => {
          if (!isCurrent()) {
            return
          }
          if (res && res.code === 200) {
            const tree = (res.data && res.data.tree) || []
            this.menuTrees = Object.assign({}, this.menuTrees, { [code]: tree })
          } else {
            this.menuError = Object.assign({}, this.menuError, { [code]: true })
          }
        })
        .catch(() => {
          if (isCurrent()) {
            this.menuError = Object.assign({}, this.menuError, { [code]: true })
          }
        })
        .finally(() => {
          if (isCurrent()) {
            this.menuLoading = Object.assign({}, this.menuLoading, { [code]: false })
          }
        })
    },
    switchToEdit() {
      if (!this.canEdit) {
        this.$message.warning('当前账号无编辑租户的权限')
        return
      }
      this.form = this.toForm(this.detail)
      this.mode = 'edit'
    },
    save() {
      if (this.saving) {
        return
      }
      // 先置位再校验：validate 回调可能是异步的，否则快速连点会发两次请求
      this.saving = true
      this.$refs.form.validate(valid => {
        if (!valid) {
          this.saving = false
          return
        }
        updateOperator(this.form)
          .then(res => {
            if (res && res.code === 200) {
              this.$message.success('保存成功')
              this.detail = Object.assign({}, this.detail, this.form, { updateTime: new Date() })
              this.mode = 'detail'
              this.$emit('success')
            } else {
              this.$message.error((res && res.msg) || '保存失败')
            }
          })
          .catch(err => {
            this.$message.error((err && err.message) || '保存失败')
          })
          .finally(() => {
            this.saving = false
          })
      })
    },
    formatTime(time) {
      if (!time) return '-'
      const d = new Date(time)
      if (isNaN(d.getTime())) return String(time)
      const p = n => (n < 10 ? '0' + n : '' + n)
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes())
    },
    handleBeforeClose(done) {
      if (this.saving) {
        return
      }
      if (this.mode === 'edit') {
        // 编辑态点 X / 按 ESC：确认后才丢弃未保存修改
        this.$confirm('放弃未保存的修改？', '提示', {
          type: 'warning',
          confirmButtonText: '放弃',
          cancelButtonText: '继续编辑'
        })
          .then(() => done())
          .catch(() => {})
        return
      }
      done()
    },
    handleClose() {
      this.visible = false
    }
  }
}
</script>

<style lang="scss" scoped>
@import '~@/views/agent/styles/tenant-common.scss';

.tenant-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  &__name {
    font-size: 18px;
    font-weight: 600;
    color: #1f2d3d;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__sub {
    margin-top: 4px;
    font-size: 13px;
    color: #909399;
  }

  &__meta {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
    font-size: 12px;
    color: #909399;
    white-space: nowrap;
  }
}

.capability-block {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed #ebeef5;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.capability-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;

  &__label {
    flex: none;
    width: 64px;
    font-size: 12px;
    color: #909399;
    line-height: 24px;
  }

  &__chips {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
}

.cap-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;

  &__label {
    font-size: 12px;
    color: #606266;
  }
}

.cap-chip {
  margin: 0 !important;

  &__code {
    margin-left: 5px;
    font-size: 11px;
    color: #a8abb2;
  }
}

.module-menu-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.module-menu-item {
  border: 1px solid #ebeef5;
  border-radius: 8px;
  overflow: hidden;

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 12px;
    background: #fafbfc;
    cursor: pointer;
  }

  &__title {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    min-width: 0;
  }

  &__name {
    font-size: 13px;
    font-weight: 600;
    color: #1f2d3d;
  }

  &__tree {
    max-height: 320px;
    overflow: auto;
    padding: 8px 12px;
    border-top: 1px dashed #ebeef5;
  }
}

.menu-error {
  padding: 4px 0;
}

.detail-descriptions {
  ::v-deep .el-descriptions-item__label {
    color: #909399;
    width: 128px;
  }
  ::v-deep .el-descriptions-item__content {
    color: #303133;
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
</style>
