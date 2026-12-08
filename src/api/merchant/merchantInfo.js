import request from '@/utils/request'

/** 商户基础信息（详情页兜底：直接打开链接时也能展示完整资料） */
export function getMerchantInfo(merchantId) {
  return request({
    url: '/api/web/merchant/getMerchantInfo/' + merchantId,
    method: 'get'
  })
}
