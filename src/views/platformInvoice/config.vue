<template>
  <div class="app-container">
    <el-alert
      v-if="!allowed"
      type="warning"
      :closable="false"
      show-icon
      title="无权限访问"
      description="本页需要平台财务权限（:platformInvoice:config:save），且不对商户/站点角色开放。"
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
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'platformInvoiceConfig',
  components: { InvoiceConfigPanel },
  computed: {
    allowed() {
      const user = this.$store.getters.adminUser || {}
      const platformRole = user.roleType !== 3 && user.roleType !== 4
      return platformRole && this.btnAuthen.permsVerifAuthention(':platformInvoice:config:save')
    }
  }
}
</script>
