/* eslint-env jest */
// ruleIdTabs 会顺链引入 dictionary → request → store（webpack 的 require.context 在 jest 下不可用）
jest.mock('@/utils/dictionary', () => ({
  __esModule: true,
  peekDictLabel: () => null
}))

import {
  filterRuleOptions,
  getServerRuleIds,
  getVisibleRuleIds,
  hasServerRuleLimit,
  setServerRuleIds,
  setRouteRuleId
} from '@/utils/ruleIdConfig'
import { getDefaultRuleIdTabName } from '@/utils/ruleIdTabs'

describe('ruleIdConfig 租户能力收敛', () => {
  afterEach(() => {
    delete window.BaseConfig
    setServerRuleIds(null)
    setRouteRuleId(null)
  })

  it('未下发租户能力时沿用 BaseConfig 静态配置', () => {
    window.BaseConfig = { VUE_RULE_ID_TABS: [{ id: '2', title: '新能源汽车' }, { id: '1', title: '电动单车' }] }
    setServerRuleIds(undefined)

    expect(hasServerRuleLimit()).toBe(false)
    expect(getVisibleRuleIds().map(item => item.id)).toEqual(['2', '1'])
  })

  it('下发 ["1"] 时只剩电动单车（只开单车的租户）', () => {
    window.BaseConfig = { VUE_RULE_ID_TABS: [{ id: '2', title: '新能源汽车' }, { id: '1', title: '电动单车' }] }
    setServerRuleIds(['1'])

    expect(getServerRuleIds()).toEqual(['1'])
    expect(getVisibleRuleIds()).toEqual([{ id: '1', title: '电动单车' }])
    // 表单里的产品类型下拉同步收敛
    expect(filterRuleOptions([{ value: 1 }, { value: 2 }])).toEqual([{ value: 1 }])
  })

  it('下发 ["2"] 时只剩新能源汽车', () => {
    window.BaseConfig = { VUE_RULE_ID_TABS: [{ id: '1', title: '电动单车' }, { id: '2', title: '新能源汽车' }] }
    setServerRuleIds(['2'])

    expect(getVisibleRuleIds().map(item => item.id)).toEqual(['2'])
    expect(filterRuleOptions([{ value: 1 }, { value: 2 }])).toEqual([{ value: 2 }])
  })

  it('下发 null 表示不限制', () => {
    window.BaseConfig = { VUE_RULE_ID_TABS: [] }
    setServerRuleIds(null)

    expect(hasServerRuleLimit()).toBe(false)
    expect(getVisibleRuleIds().map(item => item.id)).toEqual(['1', '2'])
  })

  it('下发空数组按不限制处理，避免把所有 tab 藏掉', () => {
    window.BaseConfig = { VUE_RULE_ID_TABS: [] }
    setServerRuleIds([])

    expect(hasServerRuleLimit()).toBe(false)
    expect(getVisibleRuleIds().map(item => item.id)).toEqual(['1', '2'])
  })

  it('部署配置与租户能力的交集为空时回退到租户白名单', () => {
    // 部署只配了单车，但租户只开了汽车 → 不能一个 tab 都不剩
    window.BaseConfig = { VUE_RULE_ID_TABS: [{ id: '1', title: '电动单车' }] }
    setServerRuleIds(['2'])

    expect(getVisibleRuleIds().map(item => item.id)).toEqual(['2'])
  })

  it('数字型 id 也会归一成字符串', () => {
    window.BaseConfig = { VUE_RULE_ID_TABS: [] }
    setServerRuleIds([1])

    expect(getServerRuleIds()).toEqual(['1'])
    expect(getVisibleRuleIds().map(item => item.id)).toEqual(['1'])
  })

  it('脏数据（对象/null）不会变成 [object Object] 之类的 ruleId', () => {
    setServerRuleIds([{ id: '1' }, null, '2', ' '])

    expect(getServerRuleIds()).toEqual(['2'])
  })

  it('默认选中的 tab 不可见时回落到第一个可见项（如虚拟设备默认汽车）', () => {
    window.BaseConfig = { VUE_RULE_ID_TABS: [{ id: '1' }, { id: '2' }] }
    setServerRuleIds(['1'])

    expect(getDefaultRuleIdTabName('2')).toBe('1')
    expect(getDefaultRuleIdTabName()).toBe('1')
  })

  it('只有租户白名单、没有 BaseConfig 时，仍按白名单展示并带兜底标题', () => {
    setServerRuleIds(['2'])

    expect(getVisibleRuleIds()).toEqual([{ id: '2', title: '新能源汽车' }])
    expect(filterRuleOptions([{ value: 1 }, { value: 2 }])).toEqual([{ value: 2 }])
  })

  it('重置后（setServerRuleIds(null)）恢复静态配置', () => {
    window.BaseConfig = { VUE_RULE_ID_TABS: [{ id: '1' }, { id: '2' }] }
    setServerRuleIds(['1'])
    expect(getVisibleRuleIds().map(item => item.id)).toEqual(['1'])

    setServerRuleIds(null)
    expect(getVisibleRuleIds().map(item => item.id)).toEqual(['1', '2'])
  })

  it('未做任何配置时 filterRuleOptions 原样返回且不重排', () => {
    const options = [{ value: 2 }, { value: 1 }]

    expect(filterRuleOptions(options)).toBe(options)
  })

  it('方案 B：路由 meta.ruleId 锁定车型后，可见车型/默认车型/下拉选项全部收敛为该值', () => {
    window.BaseConfig = { VUE_RULE_ID_TABS: [{ id: '1', title: '电动单车' }, { id: '2', title: '新能源汽车' }] }
    setServerRuleIds(null)
    setRouteRuleId('2')

    expect(getVisibleRuleIds().map(item => item.id)).toEqual(['2'])
    expect(getDefaultRuleIdTabName()).toBe('2')
    // 即使页面原本偏好单车（如本站点页默认 '1'），路由锁定后也以锁定值为准
    expect(getDefaultRuleIdTabName('1')).toBe('2')
    expect(filterRuleOptions([{ value: 1 }, { value: 2 }])).toEqual([{ value: 2 }])

    setRouteRuleId('1')
    expect(getVisibleRuleIds().map(item => item.id)).toEqual(['1'])
    expect(filterRuleOptions([{ value: 1 }, { value: 2 }])).toEqual([{ value: 1 }])
  })
})
