<template>
  <!-- v-if 必须加：Element UI 2.15 的 drawer 只在 mounted 时 visible 为 true 才把 rendered 置 true，
       否则 el-drawer__body 永远不渲染（表现为抽屉只有标题、内容空白） -->
  <el-drawer
    v-if="visible"
    :title="drawerTitle"
    :visible.sync="visible"
    :append-to-body="true"
    :destroy-on-close="true"
    size="640px"
    @close="handleClose"
  >
    <div v-loading="loading" class="entitlement-drawer">
      <el-alert
        v-if="isUnlimited"
        type="warning"
        :closable="false"
        show-icon
        title="该租户尚未物化任何菜单，当前按「不过滤」处理"
        description="保存一次授权后即按本次勾选收窄。"
        style="margin-bottom: 16px;"
      />

      <div class="section-title">当前生效</div>
      <el-descriptions :column="2" size="small" border>
        <el-descriptions-item label="模块">{{ currentModulesText }}</el-descriptions-item>
        <el-descriptions-item label="三方服务">{{ currentServicesText }}</el-descriptions-item>
        <el-descriptions-item label="可用菜单">{{ currentMenuCount }} 条</el-descriptions-item>
        <el-descriptions-item label="车类型限制">{{ currentRuleText }}</el-descriptions-item>
      </el-descriptions>

      <div class="section-title">业务模块</div>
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
      <div class="hint">基础平台（core）所有租户必有，不可取消。</div>

      <div v-for="group in serviceGroups" :key="group.code" class="service-group">
        <div class="section-title">{{ group.label }}</div>
        <el-checkbox-group v-model="form.serviceProducts">
          <el-checkbox
            v-for="item in group.items"
            :key="item.productCode"
            :label="item.productCode"
            :disabled="item.status !== 0 && !isHeld(item.productCode)"
          >
            {{ item.productName }}
            <span class="code-tag">{{ item.productCode }}</span>
            <el-tag v-if="item.status !== 0" size="mini" type="info">未接入</el-tag>
          </el-checkbox>
        </el-checkbox-group>
      </div>

      <div class="section-title">授权有效期</div>
      <el-radio-group v-model="form.expireMode">
        <el-radio label="keep">保持不变</el-radio>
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
      <span v-if="form.expireMode === 'days'" class="hint" style="margin-left: 6px;">天</span>
      <div v-if="form.expireMode === 'keep'" class="hint">沿用各产品当前到期时间，新开通的产品按永久处理。</div>

      <div class="section-title">备注</div>
      <el-input v-model="form.remark" maxlength="200" show-word-limit placeholder="写清本次变更原因，会记入审计流水" />

      <el-alert
        v-if="loadError"
        type="error"
        :closable="false"
        show-icon
        :title="loadError"
        style="margin-top: 16px;"
      />

      <div class="footer">
        <el-button size="mini" @click="handleRebuild">重建权益</el-button>
        <el-button size="mini" @click="visible = false">取消</el-button>
        <el-button size="mini" type="primary" :loading="saving" :disabled="!!loadError" @click="handleSave">保存</el-button>
      </div>
    </div>
  </el-drawer>
</template>

<script>
import {
  getEntitlementCatalog,
  getTenantEntitlement,
  grantTenantEntitlement,
  rebuildTenantEntitlement
} from '@/api/operator/entitlement'

const SERVICE_LABELS = {
  pay: '支付渠道',
  invoice: '开票渠道',
  map: '地图渠道',
  interconnection: '互联互通'
}

export default {
  name: 'TenantEntitlementDrawer',
  data() {
    return {
      visible: false,
      loading: false,
      saving: false,
      tenantId: '',
      tenantName: '',
      modules: [],
      services: [],
      current: {},
      loadError: '',
      form: {
        moduleCodes: [],
        serviceProducts: [],
        expireMode: 'keep',
        expireDays: 30,
        remark: ''
      }
    }
  },
  computed: {
    drawerTitle() {
      return this.tenantName ? `租户能力 · ${this.tenantName}` : '租户能力'
    },
    isUnlimited() {
      return !!this.current.unlimited
    },
    currentModulesText() {
      const list = this.current.modules || []
      return list.length ? list.join('、') : '—'
    },
    currentServicesText() {
      const list = this.current.services || []
      return list.length ? list.join('、') : '未开通任何三方服务'
    },
    currentMenuCount() {
      return (this.current.menuIds || []).length
    },
    currentRuleText() {
      const ids = this.current.enabledRuleIds
      if (!ids) return '不限制'
      if (ids.length === 1 && String(ids[0]) === '1') return '仅电动单车'
      if (ids.length === 1 && String(ids[0]) === '2') return '仅新能源汽车'
      return ids.join('、')
    },
    serviceGroups() {
      const groups = {}
      this.services.forEach(item => {
        const code = String(item.productCode || '').split('.')[0]
        if (!groups[code]) {
          groups[code] = {
            code,
            label: SERVICE_LABELS[code] || code,
            items: []
          }
        }
        groups[code].items.push(item)
      })
      return Object.keys(groups).map(key => groups[key])
    }
  },
  methods: {
    open(row) {
      this.visible = true
      this.tenantId = row && (row.operatorId || row.tenantId)
      this.tenantName = row && row.name
      this.current = {}
      this.loadError = ''
      this.form = { moduleCodes: ['core'], serviceProducts: [], expireMode: 'keep', expireDays: 30, remark: '' }
      this.load()
    },
    load() {
      this.loading = true
      Promise.all([getEntitlementCatalog(), getTenantEntitlement(this.tenantId)])
        .then(([catalogRes, infoRes]) => {
          if (catalogRes && catalogRes.code === 200) {
            this.modules = (catalogRes.data && catalogRes.data.modules) || []
            this.services = (catalogRes.data && catalogRes.data.services) || []
          }
          if (infoRes && infoRes.code === 200) {
            this.current = infoRes.data || {}
            // 回填勾选：模块直接取生效模块，服务取 service.provider 编码
            this.form.moduleCodes = (this.current.modules || []).slice()
            this.form.serviceProducts = (this.current.services || []).slice()
            this.form.expireDays = 0
            this.form.remark = ''
          }
        })
        .catch(err => {
          // 加载失败时禁止保存：否则用空集合保存会把该租户的三方服务全部收回
          this.loadError = '加载租户权益失败：' + ((err && err.message) || '请稍后重试')
        })
        .finally(() => {
          this.loading = false
        })
    },
    isHeld(productCode) {
      return (this.current.services || []).indexOf(productCode) >= 0
    },
    handleSave() {
      if (this.loadError) {
        this.$message.error('当前数据未加载成功，请关闭后重试')
        return
      }
      if (!this.form.moduleCodes.includes('core')) {
        this.form.moduleCodes.unshift('core')
      }
      this.saving = true
      // 三态映射：keep → null（后端保持不变）；forever → 0（永久）；days → 具体天数
      const expireDays = this.form.expireMode === 'keep' ? null
        : (this.form.expireMode === 'forever' ? 0 : this.form.expireDays)
      grantTenantEntitlement({
        tenantId: this.tenantId,
        moduleCodes: this.form.moduleCodes,
        serviceProducts: this.form.serviceProducts,
        expireDays,
        remark: this.form.remark
      })
        .then(res => {
          if (res.code === 200) {
            this.$message.success('授权已保存，受影响账号重新登录后生效')
            this.current = res.data || {}
            this.$emit('refresh')
          } else {
            this.$message.error(res.msg || '授权失败')
          }
        })
        .finally(() => {
          this.saving = false
        })
    },
    handleRebuild() {
      rebuildTenantEntitlement(this.tenantId).then(res => {
        if (res.code === 200) {
          this.$message.success('已按订阅重算')
          this.current = res.data || {}
          this.$emit('refresh')
        } else {
          this.$message.error(res.msg || '重建失败')
        }
      })
    },
    handleClose() {
      this.visible = false
    }
  }
}
</script>

<style scoped>
.entitlement-drawer {
  padding: 0 20px 20px;
}
.section-title {
  margin: 18px 0 8px;
  font-weight: 600;
  color: #303133;
}
.service-group {
  margin-bottom: 4px;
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
.footer {
  margin-top: 24px;
  text-align: right;
}
</style>
