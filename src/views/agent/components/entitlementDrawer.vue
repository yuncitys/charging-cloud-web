<template>
  <!-- Element UI 2.15 的 el-drawer 只在 mounted 时 visible 为 true 才渲染 body，故加 v-if -->
  <el-drawer
    v-if="visible"
    :title="drawerTitle"
    :visible.sync="visible"
    :append-to-body="true"
    :destroy-on-close="true"
    :wrapper-closable="false"
    direction="rtl"
    size="720px"
    custom-class="tenant-entitlement-drawer"
    @close="handleClose"
  >
    <div v-loading="loading" class="tenant-drawer-body">
      <el-alert
        v-if="isUnlimited"
        type="warning"
        :closable="false"
        show-icon
        title="该租户尚未物化任何菜单，当前按「不过滤」处理"
        description="保存一次授权后即按本次勾选收窄。"
        style="margin-bottom: 12px;"
      />

      <div class="section-card">
        <div class="section-card__head">
          <div class="section-card__title">当前生效</div>
          <span class="hint">保存后受影响账号需重新登录</span>
        </div>
        <div class="stat-grid">
          <div class="stat-card">
            <div class="stat-card__label">业务模块</div>
            <div class="stat-card__value">{{ currentModulesText }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-card__label">三方渠道</div>
            <div class="stat-card__value" :title="currentServicesTitle">{{ currentServicesText }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-card__label">可用菜单</div>
            <div class="stat-card__value">{{ currentMenuCount }} 条</div>
          </div>
          <div class="stat-card">
            <div class="stat-card__label">车类型限制</div>
            <div class="stat-card__value">{{ currentRuleText }}</div>
          </div>
        </div>
      </div>

      <div class="section-card">
        <div class="section-card__head">
          <div class="section-card__title">
            业务模块<small>基础平台不可取消；单车/汽车决定该租户能看到哪套菜单</small>
          </div>
        </div>
        <el-checkbox-group v-model="form.moduleCodes" class="module-group">
          <el-checkbox
            v-for="item in modules"
            :key="item.productCode"
            :label="item.productCode"
            :disabled="item.productCode === 'core'"
            class="module-chip"
            border
          >
            {{ item.productName }}
            <span class="code-tag">{{ item.productCode }}</span>
          </el-checkbox>
        </el-checkbox-group>
      </div>

      <div v-for="group in serviceGroups" :key="group.code" class="section-card">
        <div class="section-card__head">
          <div class="section-card__title">
            {{ group.label }}<small>{{ serviceGroupHint(group) }}</small>
          </div>
          <span class="hint">已选 {{ selectedServiceCount(group) }} / {{ group.items.length }}</span>
        </div>
        <el-checkbox-group v-model="form.serviceProducts" class="service-grid">
          <el-checkbox
            v-for="item in group.items"
            :key="item.productCode"
            :label="item.productCode"
            :disabled="item.status !== 0 && !isHeld(item.productCode)"
            class="service-item"
            :class="{ 'is-offline': item.status !== 0 && !isHeld(item.productCode) }"
          >
            <span class="service-item__row">
              <span class="service-item__name">{{ item.productName }}</span>
              <el-tag v-if="item.status !== 0" size="mini" type="info" effect="plain">未接入</el-tag>
            </span>
            <span class="service-item__code">{{ item.productCode }}</span>
          </el-checkbox>
        </el-checkbox-group>
      </div>

      <div class="section-card">
        <div class="section-card__head">
          <div class="section-card__title">授权有效期</div>
        </div>
        <div class="expire-row">
          <el-radio-group v-model="form.expireMode">
            <el-radio-button label="keep">保持不变</el-radio-button>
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
        <div v-if="form.expireMode === 'keep'" class="hint" style="margin-top: 8px;">
          沿用各产品当前到期时间；新开通的产品按永久处理。
        </div>
        <div class="section-card__head" style="margin-top: 14px;">
          <div class="section-card__title">备注</div>
        </div>
        <el-input v-model="form.remark" maxlength="200" show-word-limit placeholder="写清本次变更原因，会记入审计流水" />
      </div>

      <el-alert
        v-if="loadError"
        type="error"
        :closable="false"
        show-icon
        :title="loadError"
        style="margin-bottom: 12px;"
      />
    </div>

    <div class="drawer-footer">
      <div class="drawer-footer__left">「重建权益」按订阅重算，排障用</div>
      <div class="drawer-footer__right">
        <el-button size="small" :loading="rebuilding" :disabled="saving" @click="handleRebuild">重建权益</el-button>
        <el-button size="small" @click="visible = false">取消</el-button>
        <el-button
          size="small"
          type="primary"
          :loading="saving"
          :disabled="!!loadError || rebuilding"
          @click="handleSave"
        >保存</el-button>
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
      rebuilding: false,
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
      return this.tenantName ? '租户能力 · ' + this.tenantName : '租户能力'
    },
    isUnlimited() {
      return !!this.current.unlimited
    },
    currentModulesText() {
      const list = this.current.modules || []
      if (!list.length) {
        return '-'
      }
      return list.map(code => this.moduleLabel(code)).join('、')
    },
    currentServicesText() {
      const list = this.current.services || []
      return list.length ? list.length + ' 个渠道' : '未开通'
    },
    currentServicesTitle() {
      return (this.current.services || []).join('、')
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
          groups[code] = { code, label: SERVICE_LABELS[code] || code, items: [] }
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
            this.form.moduleCodes = (this.current.modules || []).slice()
            this.form.serviceProducts = (this.current.services || []).slice()
            this.form.expireMode = 'keep'
            this.form.expireDays = 30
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
    moduleLabel(code) {
      const hit = (this.modules || []).find(m => m.productCode === code)
      if (hit && hit.productName) {
        return hit.productName
      }
      const fallback = { core: '基础平台', bike: '电单车', car: '汽车' }
      return fallback[code] || code
    },
    // 回填表单：否则再点保存会重复提交上次的勾选，限期模式还会重算到期时间
    syncFormFromCurrent() {
      this.form.moduleCodes = (this.current.modules || []).slice()
      this.form.serviceProducts = (this.current.services || []).slice()
      this.form.expireMode = 'keep'
      this.form.remark = ''
    },
    isHeld(productCode) {
      return (this.current.services || []).indexOf(productCode) >= 0
    },
    selectedServiceCount(group) {
      const chosen = this.form.serviceProducts || []
      return group.items.filter(item => chosen.indexOf(item.productCode) >= 0).length
    },
    serviceGroupHint(group) {
      // 已持有但平台未接入的渠道仍可勾选（未被 disabled / 灰底排除），不计入「未接入不可选」
      const offline = group.items.filter(item => item.status !== 0 && !this.isHeld(item.productCode)).length
      if (!offline) {
        return group.items.length + ' 个渠道'
      }
      return group.items.length + ' 个渠道，' + offline + ' 个未接入不可选'
    },
    handleSave() {
      if (this.saving || this.rebuilding) {
        return
      }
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
            this.syncFormFromCurrent()
            this.$emit('refresh')
          } else {
            this.$message.error(res.msg || '授权失败')
          }
        })
        .catch(err => {
          this.$message.error((err && err.message) || '授权失败，请稍后重试')
        })
        .finally(() => {
          this.saving = false
        })
    },
    handleRebuild() {
      if (this.rebuilding || this.saving) {
        return
      }
      this.rebuilding = true
      rebuildTenantEntitlement(this.tenantId)
        .then(res => {
          if (res.code === 200) {
            this.$message.success('已按订阅重算')
            this.current = res.data || {}
            this.syncFormFromCurrent()
            this.$emit('refresh')
          } else {
            this.$message.error(res.msg || '重建失败')
          }
        })
        .catch(err => {
          this.$message.error((err && err.message) || '重建失败，请稍后重试')
        })
        .finally(() => {
          this.rebuilding = false
        })
    },
    handleClose() {
      this.visible = false
    }
  }
}
</script>

<style lang="scss" scoped>
@import '~@/views/agent/styles/tenant-common.scss';

.module-group {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;

  .module-chip {
    margin-left: 0 !important; /* 覆盖 el-checkbox.is-bordered + is-bordered 的 10px 左间距 */
    margin-right: 0;
    border-radius: 8px;
  }
}
</style>
