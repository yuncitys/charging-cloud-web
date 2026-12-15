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
    size="720px"
    custom-class="tenant-detail-drawer"
    @close="handleClose"
  >
    <div v-loading="loading" class="tenant-detail-body">
      <div class="section-title">基本信息</div>

      <!-- 详情 -->
      <el-descriptions v-if="mode === 'detail'" :column="2" border size="small">
        <el-descriptions-item label="租户名称">{{ detail.name || '-' }}</el-descriptions-item>
        <el-descriptions-item label="公司名称">{{ detail.companyName || '-' }}</el-descriptions-item>
        <el-descriptions-item label="统一社会信用代码">{{ detail.socialCreditCode || '-' }}</el-descriptions-item>
        <el-descriptions-item label="租户管理员">{{ detail.manageName || '-' }}</el-descriptions-item>
        <el-descriptions-item label="联系方式">{{ detail.contactInfo || '-' }}</el-descriptions-item>
        <el-descriptions-item label="商户序号">{{ detail.seq || '-' }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ formatTime(detail.createTime) }}</el-descriptions-item>
        <el-descriptions-item label="更新时间">{{ formatTime(detail.updateTime) }}</el-descriptions-item>
        <el-descriptions-item label="备注" :span="2">{{ detail.operatorRemark || '-' }}</el-descriptions-item>
      </el-descriptions>

      <!-- 编辑 -->
      <el-form v-else ref="form" :model="form" :rules="rules" label-width="130px" class="edit-form">
        <el-form-item label="租户名称" prop="name">
          <el-input v-model="form.name" maxlength="30" />
        </el-form-item>
        <el-form-item label="公司名称" prop="companyName">
          <el-input v-model="form.companyName" maxlength="50" />
        </el-form-item>
        <el-form-item label="统一社会信用代码" prop="socialCreditCode">
          <el-input v-model="form.socialCreditCode" maxlength="50" placeholder="18 位" />
        </el-form-item>
        <el-form-item label="租户管理员" prop="manageName">
          <el-input v-model="form.manageName" maxlength="20" />
        </el-form-item>
        <el-form-item label="联系方式" prop="contactInfo">
          <el-input v-model="form.contactInfo" maxlength="50" placeholder="手机号 / 座机 / 邮箱" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.operatorRemark" type="textarea" :rows="2" maxlength="200" show-word-limit />
        </el-form-item>
        <el-alert
          type="info"
          :closable="false"
          show-icon
          title="修改社会信用代码会同步重算商户序号（用于生成电桩编码），请谨慎。"
        />
      </el-form>

      <div class="section-title">
        当前能力
        <el-button type="text" size="mini" style="margin-left: 8px;" @click="$emit('entitlement', detail)">
          管理能力
        </el-button>
      </div>
      <el-descriptions :column="2" border size="small">
        <el-descriptions-item label="已开通模块">{{ modulesText }}</el-descriptions-item>
        <el-descriptions-item label="三方渠道">{{ servicesText }}</el-descriptions-item>
        <el-descriptions-item label="可用菜单">{{ menuCount }} 条</el-descriptions-item>
        <el-descriptions-item label="车类型限制">{{ ruleText }}</el-descriptions-item>
      </el-descriptions>
    </div>

    <div class="drawer-footer">
      <template v-if="mode === 'detail'">
        <el-button :disabled="saving" @click="visible = false">关闭</el-button>
        <el-button type="primary" :disabled="saving" @click="switchToEdit">编辑</el-button>
      </template>
      <template v-else>
        <el-button :disabled="saving" @click="mode = 'detail'">取消编辑</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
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
    modulesText() {
      const list = this.entitlement.modules || []
      return list.length ? list.join('、') : '-'
    },
    servicesText() {
      const list = this.entitlement.services || []
      return list.length ? list.join('、') : '未开通任何三方渠道'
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
      if (!this.tenantId) {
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

<style scoped>
.tenant-detail-body {
  padding: 0 4px 72px; /* 给绝对定位的 footer 留位置 */
}
.section-title {
  margin: 18px 0 8px;
  font-weight: 600;
  color: #303133;
}
.section-title:first-child {
  margin-top: 0;
}
.edit-form {
  max-width: 560px;
}
.drawer-footer {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 12px 20px;
  border-top: 1px solid #ebeef5;
  background: #fff;
  text-align: right;
}
</style>
