import request from '@/utils/request'

/** 互联商户详情（编辑用，含密钥字段） */
export function getMerchantDetail(id) {
  return request({
    url: '/api/web/interconnection/merchantDetail/' + id,
    method: 'get'
  })
}
