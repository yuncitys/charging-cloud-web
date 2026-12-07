/**
 * 开票档案表单公共逻辑（税率矩阵 / 字典联动）。
 *
 * 使用方需提供 computed `invoiceFormModel`（返回当前表单对象），
 * 并在 open / 初始化时调用 `loadInvoiceChannels()`、`loadInvoicePolicies()`。
 *
 * 口径（SPEC §3.1，D2 已拍板）：
 * - 一般纳税人：电费固定 13%；服务费可选 13%（供电口径）或 6%（现代服务口径）
 * - 小规模纳税人：电费与服务费只能 1% 或 3%，且联动同值
 * - 税率与税收编码成对：切换税率时同步切换字典里的编码
 */
import { channelList, taxPolicyList } from '@/api/merchant/invoiceProfile'

export default {
  data() {
    return {
      invoiceChannels: [],
      invoicePolicies: [],
      smallScaleRates: [1, 3]
    }
  },
  computed: {
    invoiceFormIsSmallScale() {
      const form = this.invoiceFormModel || {}
      return Number(form.taxpayerType) === 1
    },
    elecRateOptions() {
      return this.invoiceFormIsSmallScale ? this.smallScaleRates : [13]
    },
    svcRateOptions() {
      return this.invoiceFormIsSmallScale ? this.smallScaleRates : [13, 6]
    },
    channelRateOptions() {
      return this.invoiceFormIsSmallScale ? [] : [6]
    }
  },
  methods: {
    loadInvoiceChannels() {
      return channelList().then(res => {
        this.invoiceChannels = (res && res.data) || []
        return this.invoiceChannels
      }).catch(() => {
        this.invoiceChannels = []
        return []
      })
    },
    loadInvoicePolicies() {
      const form = this.invoiceFormModel || {}
      if (!form.taxpayerType) {
        this.invoicePolicies = []
        return Promise.resolve([])
      }
      return taxPolicyList(form.taxpayerType).then(res => {
        this.invoicePolicies = (res && res.data) || []
        // 税率未填时按字典默认行带出（一般 13/13，小规模 3/3；通道费不默认开）
        this.fillInvoiceTaxDefaults()
        // 税率已定时按字典对齐编码
        this.onRateChange(1)
        this.onRateChange(2)
        return this.invoicePolicies
      }).catch(() => {
        this.invoicePolicies = []
        return []
      })
    },
    /**
     * 取该费目的默认行：优先 isDefault=1；
     * 老库未标记默认行时按业务口径兜底（一般 13/13/6、小规模 3），不依赖税率排序。
     */
    pickDefaultPolicy(feeType) {
      const rows = (this.invoicePolicies || []).filter(p => Number(p.feeType) === feeType)
      if (!rows.length) return null
      const marked = rows.find(p => Number(p.isDefault) === 1)
      if (marked) return marked
      const general = Number(this.invoiceFormModel.taxpayerType) === 2
      const preferred = !general ? 3 : (feeType === 3 ? 6 : 13)
      return rows.find(p => Number(p.taxRate) === preferred) || rows[0]
    },
    fillInvoiceTaxDefaults() {
      const form = this.invoiceFormModel
      if (!form || !this.invoicePolicies.length) return
      const elec = this.pickDefaultPolicy(1)
      if (elec && (form.elecTaxRate === null || form.elecTaxRate === undefined)) {
        form.elecTaxRate = Number(elec.taxRate)
        form.elecTaxCode = elec.taxCode
      }
      const svc = this.pickDefaultPolicy(2)
      if (svc && (form.svcTaxRate === null || form.svcTaxRate === undefined)) {
        form.svcTaxRate = Number(svc.taxRate)
        form.svcTaxCode = svc.taxCode
      }
      if (Number(form.taxpayerType) === 1 && (form.levyRate === null || form.levyRate === undefined)) {
        form.levyRate = form.elecTaxRate
      }
    },
    onTaxpayerTypeChange(type) {
      const form = this.invoiceFormModel
      form.levyRate = null
      form.elecTaxRate = null
      form.svcTaxRate = null
      form.elecTaxCode = ''
      form.svcTaxCode = ''
      if (Number(type) === 1) {
        form.channelFeeTaxRate = null
        form.channelFeeTaxCode = null
      }
      // 税率与编码统一由字典（含租户级覆盖）带出，不在此硬编码 13/3
      return this.loadInvoicePolicies()
    },
    onSmallScaleRateChange(rate) {
      const form = this.invoiceFormModel
      form.elecTaxRate = rate
      form.svcTaxRate = rate
      return this.loadInvoicePolicies()
    },
    onRateChange(feeType) {
      const form = this.invoiceFormModel
      const rate = feeType === 1 ? form.elecTaxRate : form.svcTaxRate
      if (rate === null || rate === undefined) return
      const hit = this.invoicePolicies.find(
        p => Number(p.feeType) === feeType && Number(p.taxRate) === Number(rate)
      )
      if (!hit) return
      if (feeType === 1) {
        form.elecTaxCode = hit.taxCode
      } else {
        form.svcTaxCode = hit.taxCode
      }
    },
    rateHint(rate) {
      if (Number(rate) === 13) return '供电口径'
      if (Number(rate) === 6) return '现代服务口径'
      return '征收率'
    }
  }
}
