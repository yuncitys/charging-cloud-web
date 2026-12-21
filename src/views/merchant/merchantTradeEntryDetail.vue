<template>
  <div class="app-container">
    <el-card>
      <div slot="header" class="clearfix">
        <span>商户进件详情</span>
        <div style="float: right;">
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':merchantInvoiceProfile:save')"
            size="mini"
            @click="openInvoiceProfile"
          >维护开票信息</el-button>
          <el-button size="mini" type="primary" @click="$router.back()">返回</el-button>
        </div>
      </div>

      <div v-loading="loading" element-loading-text="拼命加载中......">
        <div class="detail-view">
          <el-divider content-position="left">平台商户信息</el-divider>
          <el-row :gutter="20">
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">商户类型</div>
                <div class="kv__value">{{ merchantTypeText(merchantInfo.type) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">商户名称</div>
                <div class="kv__value">{{ formatValue(merchantInfo.name) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">公司名称</div>
                <div class="kv__value">{{ formatValue(merchantInfo.companyName) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">社会统一信用代码</div>
                <div class="kv__value">{{ formatValue(merchantInfo.socialCreditCode) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">归属地区</div>
                <div class="kv__value">{{ formatValue(merchantInfo.provinceName) }}{{ formatValue(merchantInfo.regionName) }}{{ formatValue(merchantInfo.countyName) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">商户管理员</div>
                <div class="kv__value">{{ formatValue(merchantInfo.manageName) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">联系方式</div>
                <div class="kv__value">{{ formatValue(merchantInfo.contactInfo) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">角色类型</div>
                <div class="kv__value">{{ formatRoleType(merchantInfo.roleType) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">备注</div>
                <div class="kv__value">{{ formatValue(merchantInfo.remark) }}</div>
              </div>
            </el-col>
            <el-col :span="24">
              <div class="kv">
                <div class="kv__label">营业执照</div>
                <div class="kv__value" style="display:flex; align-items:center;">
                  <el-image
                    v-if="merchantInfo.businessLicence"
                    :src="merchantInfo.businessLicence"
                    :preview-src-list="[merchantInfo.businessLicence]"
                    style="width: 80px; height: 80px; border-radius: 4px;"
                    fit="contain"
                  />
                  <span v-else>-</span>
                </div>
              </div>
            </el-col>
            <!-- <el-col :span="12">
              <div class="kv">
                <div class="kv__label">创建用户</div>
                <div class="kv__value">{{ formatValue(merchantInfo.createUser) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">更新用户</div>
                <div class="kv__value">{{ formatValue(merchantInfo.updateUser) }}</div>
              </div>
            </el-col> -->
            <!-- <el-col :span="12">
              <div class="kv">
                <div class="kv__label">创建时间</div>
                <div class="kv__value">{{ formatTime(merchantInfo.createTime) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">更新时间</div>
                <div class="kv__value">{{ formatTime(merchantInfo.updateTime) }}</div>
              </div>
            </el-col> -->
          </el-row>

          <template v-if="Number(merchantInfo.type) === 2">
            <el-divider content-position="left">互联信息</el-divider>
            <el-row :gutter="20">
              <el-col :span="12">
                <div class="kv">
                  <div class="kv__label">接口URL</div>
                  <div class="kv__value">{{ formatValue(merchantInfo.interconnectionUrl) }}</div>
                </div>
              </el-col>
              <el-col :span="12">
                <div class="kv">
                  <div class="kv__label">互联密钥</div>
                  <div class="kv__value">{{ merchantInfo.secretKeyConfigured ? '已配置（不在页面展示明文）' : '未配置' }}</div>
                </div>
              </el-col>
            </el-row>
          </template>

          <el-divider content-position="left">经营与财务</el-divider>
          <el-row :gutter="20">
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">合作模式</div>
                <div class="kv__value">{{ partnerTypeText(merchantInfo.partnerType) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">电费结算方式</div>
                <div class="kv__value">{{ settleModeText(merchantInfo.settleMode) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">平台展示名</div>
                <div class="kv__value">{{ formatValue(merchantInfo.displayName) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">营业执照有效期至</div>
                <div class="kv__value">{{ formatDateOnly(merchantInfo.businessLicenceExpire) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">财务联系人</div>
                <div class="kv__value">{{ formatValue(merchantInfo.financeContactName) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">财务电话 / 邮箱</div>
                <div class="kv__value">{{ formatValue(merchantInfo.financeContactPhone) }} {{ formatValue(merchantInfo.financeContactEmail) }}</div>
              </div>
            </el-col>
          </el-row>

          <el-divider v-if="canViewInvoice" content-position="left">开票信息</el-divider>
          <div v-if="!canViewInvoice" style="text-align: center; color: #909399; padding: 16px 0;">
            没有开票档案查看权限，请联系管理员
          </div>
          <div v-else-if="!invoiceProfile || !invoiceProfile.id" style="text-align: center; color: #909399; padding: 24px 0;">
            <i class="el-icon-document" style="font-size: 32px; margin-bottom: 8px;" />
            <div>该商户还没有开票档案，点右上角「维护开票信息」补录后才能给司机开票</div>
          </div>
          <el-row v-else :gutter="20">
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">档案状态</div>
                <div class="kv__value">
                  <el-tag :type="invoiceStatusTag(invoiceProfile.status)" size="mini">{{ invoiceStatusText(invoiceProfile.status) }}</el-tag>
                </div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">纳税人性质</div>
                <div class="kv__value">{{ taxpayerText(invoiceProfile.taxpayerType) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">开票票种</div>
                <div class="kv__value">{{ invoiceTypeText(invoiceProfile.invoiceType) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">开票渠道</div>
                <div class="kv__value">{{ channelName(invoiceProfile.channelId) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">销方抬头</div>
                <div class="kv__value">{{ formatValue(invoiceProfile.sellerName) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">销方纳税人识别号</div>
                <div class="kv__value">{{ formatValue(invoiceProfile.sellerTaxNo) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">电费税率 / 发票项目</div>
                <div class="kv__value">{{ rateText(invoiceProfile.elecTaxRate) }} {{ formatValue(invoiceProfile.elecTaxCode) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">服务费税率 / 发票项目</div>
                <div class="kv__value">{{ rateText(invoiceProfile.svcTaxRate) }} {{ formatValue(invoiceProfile.svcTaxCode) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">销方地址</div>
                <div class="kv__value">{{ formatValue(invoiceProfile.sellerAddress) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">销方电话</div>
                <div class="kv__value">{{ formatValue(invoiceProfile.sellerTel) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">开户行 / 账号</div>
                <div class="kv__value">{{ formatValue(invoiceProfile.sellerBankName) }} {{ formatValue(invoiceProfile.sellerBankAccount) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">开票人 / 收款人 / 复核人</div>
                <div class="kv__value">{{ formatValue(invoiceProfile.drawer) }} / {{ formatValue(invoiceProfile.payee) }} / {{ formatValue(invoiceProfile.checker) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">审核备注</div>
                <div class="kv__value">{{ formatValue(invoiceProfile.auditRemark) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">档案更新时间</div>
                <div class="kv__value">{{ formatTime(invoiceProfile.updateTime) }}</div>
              </div>
            </el-col>
          </el-row>

          <el-divider content-position="left">进件信息</el-divider>
          <div v-if="!loading && !detail" style="text-align: center; color: #909399; padding: 40px 0;">
            <i class="el-icon-document" style="font-size: 40px; margin-bottom: 10px;" />
            <div>暂无进件资料</div>
          </div>
          <el-row v-else-if="detail" :gutter="20">
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">商户号</div>
                <div class="kv__value">{{ formatValue(detail.merchantNo) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">进件商户名称</div>
                <div class="kv__value">{{ formatValue(detail.merchantName) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">业务方交易商户编号</div>
                <div class="kv__value">{{ formatValue(detail.busTradeMerNo) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">结算账户类型</div>
                <div class="kv__value">{{ formatSettBankAccType(detail.settBankAccType) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">结算账户名称</div>
                <div class="kv__value">{{ formatValue(detail.settBankAccName) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">开户行行号</div>
                <div class="kv__value">{{ formatValue(detail.settBankBranchId) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">开户行全称</div>
                <div class="kv__value">{{ formatValue(detail.settBankBranchName) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">银行账号</div>
                <div class="kv__value">{{ formatValue(detail.settBankAccNo) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">入驻状态</div>
                <div class="kv__value">{{ formatStatus(detail.status) }}</div>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="kv">
                <div class="kv__label">审核状态</div>
                <div class="kv__value">{{ formatAuditStatus(detail.auditStatus) }}</div>
              </div>
            </el-col>
          </el-row>
        </div>
      </div>
    </el-card>
    <InvoiceProfileDialog ref="invoiceProfileDialog" @saved="fetchInvoiceProfile" />
  </div>
</template>

<script>
import { detailTradeEntryByMerchantId } from '@/api/pay/tradeEntry'
import { getMerchantInfo } from '@/api/merchant/merchantInfo'
import { getByMerchant, channelList } from '@/api/merchant/invoiceProfile'
import InvoiceProfileDialog from '@/views/merchant/components/InvoiceProfileDialog'
import { parseTime } from '@/utils/index'

export default {
  name: 'MerchantDetail',
  components: { InvoiceProfileDialog },
  data() {
    return {
      loading: false,
      merchantId: '',
      detail: null,
      merchantInfo: {},
      invoiceProfile: null,
      invoiceChannels: []
    }
  },
  computed: {
    canViewInvoice() {
      return this.btnAuthen.permsVerifAuthention(':merchantInvoiceProfile:view')
    }
  },
  watch: {
    '$route.query.merchantId': {
      handler() {
        this.init()
      },
      immediate: true
    }
  },
  created() {
    this.$dict.getSelector('trade_entry_status')
    this.$dict.getSelector('trade_entry_audit_status')
    this.$dict.getSelector('trade_entry_sett_bank_acc_type')
    this.$dict.getSelector('merchant_role_type')
    this.$dict.getSelector('merchant_invoice_type')
  },
  methods: {
    init() {
      this.merchantId = (this.$route.query && this.$route.query.merchantId) || ''
      this.merchantInfo = {}
      try {
        const cached = sessionStorage.getItem('merchantTradeEntryMerchantInfo')
        if (cached) {
          const data = JSON.parse(cached)
          if (data && (data.id === this.merchantId || String(data.id) === String(this.merchantId))) {
            this.merchantInfo = data
          }
        }
      } catch (e) {
        // 缓存损坏时忽略，继续走接口
      }
      if (!this.merchantId) {
        this.detail = null
        return
      }
      this.fetchMerchantInfo()
      this.fetchDetail()
      this.fetchInvoiceProfile()
    },
    /** 基本信息接口兜底：直接打开详情链接（没有列表缓存）时也能展示完整资料 */
    fetchMerchantInfo() {
      if (!this.merchantId) return
      getMerchantInfo(this.merchantId).then(res => {
        const data = (res && res.data) || {}
        this.merchantInfo = Object.assign({}, this.merchantInfo || {}, data)
      }).catch(() => {})
    },
    /** 开票档案（没有档案时后端返回预填对象，id 为空） */
    fetchInvoiceProfile() {
      if (!this.merchantId) {
        this.invoiceProfile = null
        return
      }
      getByMerchant(this.merchantId).then(res => {
        this.invoiceProfile = (res && res.data) || null
      }).catch(() => {
        this.invoiceProfile = null
      })
      if (!this.invoiceChannels.length) {
        channelList().then(res => {
          this.invoiceChannels = (res && res.data) || []
        }).catch(() => {})
      }
    },
    openInvoiceProfile() {
      this.$refs.invoiceProfileDialog.open({
        id: this.merchantId,
        name: (this.merchantInfo && this.merchantInfo.name) || ''
      })
    },
    merchantTypeText(type) {
      if (type === null || type === undefined || type === '') return '-'
      return Number(type) === 2 ? '互联商户' : '平台商户'
    },
    partnerTypeText(type) {
      return { 1: '直营', 2: '代理', 3: '渠道商' }[Number(type)] || '-'
    },
    settleModeText(mode) {
      return { 1: '电网直供', 2: '转供电' }[Number(mode)] || '-'
    },
    formatDateOnly(value) {
      return value ? String(value).slice(0, 10) : '-'
    },
    invoiceStatusText(status) {
      return { 0: '待补全', 1: '待审核', 2: '已生效', 3: '已停用' }[Number(status)] || '待补全'
    },
    invoiceStatusTag(status) {
      return { 0: 'info', 1: 'warning', 2: 'success', 3: 'danger' }[Number(status)] || 'info'
    },
    taxpayerText(type) {
      return { 1: '小规模纳税人', 2: '一般纳税人' }[Number(type)] || '-'
    },
    invoiceTypeText(type) {
      return { 0: '不开票', 1: '普票', 2: '专票', 3: '普票和专票' }[Number(type)] || '-'
    },
    channelName(id) {
      if (!id) return '未选择'
      const hit = (this.invoiceChannels || []).find(c => String(c.id) === String(id))
      return hit ? hit.channelName : '渠道已停用或不可用'
    },
    rateText(rate) {
      return rate === null || rate === undefined ? '未配置' : rate + '%'
    },
    fetchDetail() {
      this.loading = true
      detailTradeEntryByMerchantId({ merchantId: this.merchantId }).then(res => {
        if (res && res.code === 200) {
          this.detail = res.data || null
        } else {
          this.detail = null
          this.$message.error((res && res.msg) || '查询进件资料失败')
        }
      }).catch(() => {
        this.detail = null
        this.$message.error('查询进件资料失败')
      }).finally(() => {
        this.loading = false
      })
    },
    formatValue(val) {
      if (val === null || val === undefined || val === '') return ''
      return String(val)
    },
    formatRoleType(val) {
      return this.$dict.formatMerchantRoleType(val)
    },
    formatTime(val) {
      if (val === null || val === undefined || val === '') return '-'
      try {
        return parseTime(val) || this.formatValue(val)
      } catch (e) {
        return this.formatValue(val)
      }
    },
    formatInvoiceType(val) {
      return this.$dict.formatMerchantInvoiceType(val) || this.formatValue(val)
    },
    formatSettBankAccType(val) {
      let code = val
      if (val === 10 || val === '10') code = '0010'
      if (val === 30 || val === '30') code = '0030'
      return this.$dict.formatDictLabel('trade_entry_sett_bank_acc_type', code) || this.formatValue(val)
    },
    formatStatus(val) {
      return this.$dict.formatDictLabel('trade_entry_status', val) || this.formatValue(val)
    },
    formatAuditStatus(val) {
      return this.$dict.formatDictLabel('trade_entry_audit_status', val) || this.formatValue(val)
    }
  }
}
</script>

<style scoped>
.detail-view {
  padding: 6px 2px 14px;
}

.kv {
  background: #fafafa;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 12px 12px;
  margin-bottom: 12px;
  min-height: 66px;
}

.kv__label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 6px;
}

.kv__value {
  font-size: 14px;
  color: #303133;
  word-break: break-all;
  line-height: 20px;
}
</style>
