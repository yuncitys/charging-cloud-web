<template>
  <div class="app-container">
    <el-alert
      v-if="!allowed"
      type="warning"
      :closable="false"
      show-icon
      title="无权限访问"
      description="本页是平台侧审核页（:platformInvoice:merchantInfo:audit），不对商户/站点角色开放。"
    />
    <merchant-info-panel v-else />
  </div>
</template>

<script>
import MerchantInfoPanel from './components/MerchantInfoPanel.vue'

/**
 * 商户收票资料（购方）审核——独立页面，权限 :platformInvoice:merchantInfo:audit。
 *
 * <p>从原「平台开票 → 设置」页签拆出，便于单独授权给审核角色。
 * 该页返回全平台商户的税号/邮箱，禁止授给商户(role_type=3)/站点(4) 角色。</p>
 */
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'platformInvoiceMerchant',
  components: { MerchantInfoPanel },
  computed: {
    allowed() {
      const user = this.$store.getters.adminUser || {}
      const platformRole = user.roleType !== 3 && user.roleType !== 4
      return platformRole && this.btnAuthen.permsVerifAuthention(':platformInvoice:merchantInfo:audit')
    }
  }
}
</script>
