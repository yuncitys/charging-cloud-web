/* eslint-env jest */
import {
  withRulePermission,
  resolveRuleId,
  resolveRulePermission,
  resolveOrderDetailPermission
} from '@/utils/rulePermission'

describe('rulePermission', () => {
  it('inserts bike/car segment after module for legacy shared codes', () => {
    expect(withRulePermission(':device:deviceList:oneEdit', 1)).toBe(':device:bike:deviceList:oneEdit')
    expect(withRulePermission(':device:deviceList:oneEdit', '2')).toBe(':device:car:deviceList:oneEdit')
    expect(withRulePermission(':sys:orderInfo:findOrderInfo', 2)).toBe(':sys:car:orderInfo:findOrderInfo')
    expect(withRulePermission(':device:qr:binding', 1)).toBe(':device:bike:qr:binding')
    expect(withRulePermission(':web:splitAccount:save', 2)).toBe(':web:car:splitAccount:save')
    expect(withRulePermission(':device:deviceType:saveDeviceType', 1)).toBe(':device:bike:deviceType:saveDeviceType')
    expect(withRulePermission(':device:deviceType:updateDeviceType', '2')).toBe(':device:car:deviceType:updateDeviceType')
    expect(withRulePermission(':device:deviceType:deleteDeviceType', 1)).toBe(':device:bike:deviceType:deleteDeviceType')
    expect(withRulePermission(':device:deviceType:info', '2')).toBe(':device:car:deviceType:info')
  })

  it('keeps already-scoped or platform codes unchanged', () => {
    expect(withRulePermission(':device:bike:qr:binding', 2)).toBe(':device:bike:qr:binding')
    expect(withRulePermission(':sys:fleet:orderInfo:findOrderInfo', 1)).toBe(':sys:fleet:orderInfo:findOrderInfo')
    expect(withRulePermission(':ops:stationMonitor:page', 1)).toBe(':ops:stationMonitor:page')
  })

  it('resolves rule context from explicit value, tab state, row data or route', () => {
    expect(resolveRuleId({ activeName: '2', ruleId: 1 }, 1)).toBe(1)
    expect(resolveRuleId({ activeName: '2', ruleId: 1 })).toBe(2)
    expect(resolveRuleId({ searchForm: { ruleId: '2' }})).toBe(2)
    expect(resolveRuleId({ row_data: { ruleId: 2 }})).toBe(2)
    expect(resolveRuleId({ station: { ruleId: 2 }})).toBe(2)
    expect(resolveRuleId({ $route: { meta: { ruleId: '2' }, query: {}}}, null)).toBe(2)
    expect(resolveRuleId({ $route: { query: { ruleId: '2' }}})).toBe(2)
    expect(resolveRuleId({})).toBe(1)
  })

  it('covers child component rule sources and precedence', () => {
    expect(resolveRuleId({ listRuleId: 2 })).toBe(2)
    expect(resolveRuleId({ queryData: { ruleId: '2' }})).toBe(2)
    expect(resolveRuleId({ orderInfo: { ruleId: 2 }})).toBe(2)
    expect(resolveRuleId({ configData: { ruleId: 2 }})).toBe(2)
    expect(resolveRuleId({ addDeviceData: { ruleId: 2 }})).toBe(2)
    expect(resolveRuleId({ formData: { ruleId: 2 }})).toBe(2)
    expect(resolveRuleId({ $route: { meta: { ruleId: '1' }, query: { ruleId: '2' }}})).toBe(1)
    expect(resolveRuleId({ listRuleId: 2, $route: { meta: { ruleId: '1' }}})).toBe(2)
  })

  it('resolves full rule permission code', () => {
    expect(resolveRulePermission({ activeName: '2' }, ':device:deviceList:page')).toBe(':device:car:deviceList:page')
  })

  it('resolves fleet order detail permission separately from bike/car order pages', () => {
    expect(resolveOrderDetailPermission({ activeName: '1' }, 5)).toBe(':sys:fleet:orderInfo:findOrderInfoById')
    expect(resolveOrderDetailPermission({ activeName: '2' }, 5)).toBe(':sys:fleet:orderInfo:findOrderInfoById')
    expect(resolveOrderDetailPermission({ activeName: '2' }, 1)).toBe(':sys:car:orderInfo:findOrderInfoById')
    expect(resolveOrderDetailPermission({ activeName: '1' }, 1)).toBe(':sys:bike:orderInfo:findOrderInfoById')
  })
})
