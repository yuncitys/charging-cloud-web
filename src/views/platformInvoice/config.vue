<template>
  <div class="app-container">
    <el-alert
      v-if="!allowed"
      type="warning"
      :closable="false"
      show-icon
      title="无权限访问"
      description="本页仅平台角色可访问，需要平台财务权限（:platformInvoice:config:save）。"
    />
    <invoice-config-panel v-else />
  </div>
</template>

<script>
import InvoiceConfigPanel from './components/InvoiceConfigPanel.vue'

/**
 * 平台开票主体（销方）——独立页面，权限 :platformInvoice:config:save。
 *
 * <p>从原「平台开票 → 设置」页签拆出，便于单独授权给财务角色。
 * 后端 /config/active、/config/channels、/config/save 都挂该权限点，
 * 因此页面可见性与按钮权限必须一致（菜单勾了页面也要勾按钮），否则进来就是 403。</p>
 */
export default {
  name: 'PlatformInvoiceConfig',
  components: { InvoiceConfigPanel },
  computed: {
    allowed() {
      const user = this.$store.getters.adminUser || {}
      // 平台开票主体仅平台角色（roleType=1）可维护；租户/商户/站点一律无权限
      const platformRole = Number(user.roleType) === 1
      return platformRole && this.btnAuthen.permsVerifAuthention(':platformInvoice:config:save')
    }
  }
}
</script>
