/**
 * 业态权限标识解析：
 * 单车（ruleId=1）→ :模块:bike:对象:动作
 * 汽车（ruleId=2）→ :模块:car:对象:动作
 * 兼容已含 bike/car/fleet 段的权限码，直接原样返回。
 */
const RULE_BIKE = 1
const RULE_CAR = 2

const LEGACY_SHARED_PERMISSIONS = new Set([
  ':netWorkDot:netWorkDotList:add',
  ':netWorkDot:netWorkDotList:edit',
  ':netWorkDot:netWorkDotList:delete',
  ':sys:networkDot:findNetworkDot',
  ':sys:networkDot:exportNetworkDot',
  ':sys:networkDot:getChargeStationById',
  ':web:splitAccount:save',
  ':web:splitAccount:info',
  ':web:splitAccount:batchSave',
  ':web:splitAccount:delete',
  ':device:deviceList:agent',
  ':device:deviceList:allAdd',
  ':device:deviceList:allCharge',
  ':device:deviceList:allocation',
  ':device:deviceList:batchAllocation',
  ':device:deviceList:batchPutDevice',
  ':device:deviceList:batchSetPower',
  ':device:deviceList:contrt',
  ':device:deviceList:download',
  ':device:deviceList:generate',
  ':device:deviceList:info',
  ':device:deviceList:oneAdd',
  ':device:deviceList:oneCharge',
  ':device:deviceList:oneDelete',
  ':device:deviceList:oneEdit',
  ':device:deviceList:operationDevice',
  ':device:deviceList:page',
  ':device:deviceList:syncQR',
  ':device:deviceList:syncStatus',
  ':device:qr:binding',
  ':device:deviceType:saveDeviceType',
  ':device:deviceType:updateDeviceType',
  ':device:deviceType:deleteDeviceType',
  ':device:deviceType:info',
  ':device:controller:openPort',
  ':device:controller:closePort',
  ':device:controller:restart',
  ':device:controller:query',
  ':device:controller:set',
  ':device:controller:clear',
  ':order:scanOrderList:delete',
  ':sys:orderInfo:findOrderInfo',
  ':sys:orderInfo:findOrderInfoById',
  ':sys:orderInfo:orderRefund',
  ':sys:orderInfo:closeOrder',
  ':sys:orderInfo:findDevicePowerDetails',
  ':sys:orderInfo:export',
  ':sys:orderInfo:abnormalOrderSettlement',
  ':sys:price:priceList',
  ':web:channelFeeRule:info',
  ':web:channelFeeRule:save',
  ':web:channelFeeRule:batchSave',
  ':web:channelFeeRule:delete',
  ':web:commissionStrategy:info',
  ':web:commissionStrategy:save',
  ':web:commissionStrategy:batchSave',
  ':web:commissionStrategy:delete',
  ':web:stationSettlementRule:info',
  ':web:stationSettlementRule:save',
  ':web:stationSettlementRule:batchSave',
  ':web:stationSettlementRule:delete'
])

export function normalizeRuleId(value) {
  const n = Number(value)
  if (n === RULE_CAR) return RULE_CAR
  if (n === RULE_BIKE) return RULE_BIKE
  return null
}

export function ruleBizSegment(ruleId) {
  return normalizeRuleId(ruleId) === RULE_CAR ? 'car' : 'bike'
}

/** 在旧权限码第一段模块名后插入 bike/car 段 */
export function withRulePermission(code, ruleId) {
  const raw = code == null ? '' : String(code).trim()
  if (!raw) return raw
  if (!LEGACY_SHARED_PERMISSIONS.has(raw)) return raw
  const parts = raw.split(':')
  const biz = ruleBizSegment(ruleId)
  return `:${parts[1]}:${biz}:${parts.slice(2).join(':')}`
}

export function resolveRuleId(vm, explicitRuleId) {
  const explicit = normalizeRuleId(explicitRuleId)
  if (explicit != null) return explicit
  if (!vm) return RULE_BIKE
  const route = vm.$route || {}
  const meta = route.meta || {}
  const query = route.query || {}
  const candidates = [
    vm.activeName,
    vm.searchForm && vm.searchForm.ruleId,
    vm.listQuery && vm.listQuery.ruleId,
    vm.ruleId,
    vm.listRuleId,
    vm.deviceRuleId,
    vm.queryData && vm.queryData.ruleId,
    vm.row_data && vm.row_data.ruleId,
    vm.orderInfo && vm.orderInfo.ruleId,
    vm.station && vm.station.ruleId,
    vm.configData && vm.configData.ruleId,
    vm.addDeviceData && vm.addDeviceData.ruleId,
    vm.formData && vm.formData.ruleId,
    meta.ruleId,
    query.ruleId
  ]
  for (const candidate of candidates) {
    const normalized = normalizeRuleId(candidate)
    if (normalized != null) return normalized
  }
  return RULE_BIKE
}

export function resolveRulePermission(vm, code, ruleId) {
  return withRulePermission(code, resolveRuleId(vm, ruleId))
}

/** 订单详情按钮权限：车队订单页固定 fleet，其他订单页按当前业态 */
export function resolveOrderDetailPermission(vm, orderType) {
  if (Number(orderType) === 5) {
    return ':sys:fleet:orderInfo:findOrderInfoById'
  }
  return resolveRulePermission(vm, ':sys:orderInfo:findOrderInfoById')
}
