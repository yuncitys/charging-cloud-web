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
          <div class="tenant-hero__name">
            {{ detail.name || '租户' }}
            <el-tag v-if="ruleText !== '不限制'" size="mini" type="warning" effect="light">{{ ruleText }}</el-tag>
          </div>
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
          <div class="stat-card">
            <div class="stat-card__label">车类型限制</div>
            <div class="stat-card__value">{{ ruleText }}</div>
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
import { getTenantEntitlement } from '@/api/operator/entitlement'

export default {
  name: 'TenantDetailDrawer',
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
      const labels = { core: '基础平台', bike: '电单车', car: '汽车' }
      return list.map(code => labels[code] || code).join('、')
    },
    servicesText() {
      const list = this.entitlement.services || []
      return list.length ? list.length + ' 个渠道' : '未开通'
    },
    menuCount() {
      return (this.entitlement.menuIds || []).length
    },
    ruleText() {
      const ids = this.entitlement.enabledRuleIds
      if (!ids) return '不限制'
      if (ids.length === 1 && String(ids[0]) === '1') return '仅电动单车'
      if (ids.length === 1 && String(ids[0]) === '2') return '仅新能源汽车'
      return ids.join('、')
    }
  },
  methods: {
    open(row, mode) {
      this.visible = true
      this.mode = mode === 'edit' ? 'edit' : 'detail'
      this.detail = Object.assign({}, row || {})
      this.form = this.toForm(this.detail)
      this.entitlement = {}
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
      this.loading = true
      getTenantEntitlement(this.tenantId)
        .then(res => {
          if (res && res.code === 200) {
            this.entitlement = res.data || {}
          }
        })
        .catch(() => {
          this.$message.error('能力信息加载失败')
        })
        .finally(() => {
          this.loading = false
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
