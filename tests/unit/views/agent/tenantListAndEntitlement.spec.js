/* eslint-env jest */
import { shallowMount } from '@vue/test-utils'
import OperatorList from '@/views/agent/operatorList.vue'
import EntitlementDrawer from '@/views/agent/components/entitlementDrawer.vue'
import TenantDrawer from '@/views/agent/components/tenantDrawer.vue'
import { getOperatorList } from '@/api/operator/operator'
import {
  getEntitlementSummaries,
  getEntitlementCatalog,
  getTenantEntitlement,
  grantTenantEntitlement,
  rebuildTenantEntitlement
} from '@/api/operator/entitlement'

jest.mock('@/api/operator/operator', () => ({
  getOperatorList: jest.fn(() => Promise.resolve({ code: 200, data: [], count: 0 })),
  deleteOperator: jest.fn(() => Promise.resolve({ code: 200 })),
  updateOperator: jest.fn(() => Promise.resolve({ code: 200 })),
  provisionTenant: jest.fn(() => Promise.resolve({ code: 200 }))
}))

jest.mock('@/api/operator/entitlement', () => ({
  // 默认就返回已 resolve 的 Promise：组件 created() 里会立即调用，mock 未初始化时不能是 undefined
  getEntitlementSummaries: jest.fn(() => Promise.resolve({ code: 200, data: [] })),
  getEntitlementCatalog: jest.fn(() => Promise.resolve({ code: 200, data: { modules: [], services: [], stats: {}}})),
  getTenantEntitlement: jest.fn(() => Promise.resolve({ code: 200, data: {}})),
  grantTenantEntitlement: jest.fn(() => Promise.resolve({ code: 200, data: {}})),
  rebuildTenantEntitlement: jest.fn(() => Promise.resolve({ code: 200, data: {}})),
  getModuleMenus: jest.fn(() => Promise.resolve({ code: 200, data: { tree: [] }}))
}))

const message = () => ({ error: jest.fn(), success: jest.fn(), warning: jest.fn() })

function mountList(canEdit) {
  const $message = message()
  const wrapper = shallowMount(OperatorList, {
    mocks: {
      $message,
      btnAuthen: { permsVerifAuthention: () => canEdit }
    }
  })
  return { wrapper, $message }
}

describe('租户列表：能力摘要', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    getOperatorList.mockResolvedValue({ code: 200, data: [], count: 0 })
  })

  it('无 edit 权限时不请求摘要接口（避免翻页弹 403 提示）', async() => {
    const { wrapper } = mountList(false)
    wrapper.vm.list = [{ operatorId: 3 }]

    wrapper.vm.loadSummaries()

    expect(getEntitlementSummaries).not.toHaveBeenCalled()
    expect(wrapper.vm.summaries).toEqual({})
  })

  it('有权限时按当前页 ids 请求，且用本次结果整体替换（不残留旧 key）', async() => {
    const { wrapper } = mountList(true)
    // 等 created() 里的首次 getLists/loadSummaries 落地，避免其序号自增作废本次请求
    await new Promise(resolve => setTimeout(resolve, 0))
    wrapper.vm.list = [{ operatorId: 3 }, { operatorId: 10 }]
    wrapper.vm.summaries = { '99': { modules: ['car'] }}
    getEntitlementSummaries.mockResolvedValue({
      code: 200,
      data: [{ tenantId: '3', modules: ['core', 'bike'], services: [], menuCount: 635, unlimited: false }]
    })

    wrapper.vm.loadSummaries()
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(getEntitlementSummaries).toHaveBeenCalledWith(['3', '10'])
    expect(Object.keys(wrapper.vm.summaries)).toEqual(['3'])
    expect(wrapper.vm.summaries['3'].loaded).toBe(true)
  })

  it('过期响应不覆盖新结果（请求序号）', async() => {
    const { wrapper } = mountList(true)
    // 等 created() 里的首次 getLists/loadSummaries 落地，避免其序号自增作废本次请求
    await new Promise(resolve => setTimeout(resolve, 0))
    wrapper.vm.list = [{ operatorId: 3 }]
    let resolveFirst
    getEntitlementSummaries
      .mockImplementationOnce(() => new Promise(resolve => {
        resolveFirst = resolve
      }))
      .mockResolvedValueOnce({ code: 200, data: [{ tenantId: '3', modules: ['car'], menuCount: 636 }] })

    wrapper.vm.loadSummaries() // 第一次（慢）
    wrapper.vm.loadSummaries() // 第二次（快）
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(wrapper.vm.summaries['3'].modules).toEqual(['car'])

    // 第一次的旧响应晚到，应被丢弃
    resolveFirst({ code: 200, data: [{ tenantId: '3', modules: ['bike'], menuCount: 635 }] })
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(wrapper.vm.summaries['3'].modules).toEqual(['car'])
  })

  it('未物化（unlimited）的租户摘要会带出 unlimited 标记，供列表显示告警态', async() => {
    const { wrapper } = mountList(true)
    // 等 created() 里的首次 getLists/loadSummaries 落地，避免其序号自增作废本次请求
    await new Promise(resolve => setTimeout(resolve, 0))
    wrapper.vm.list = [{ operatorId: 7 }]
    getEntitlementSummaries.mockResolvedValue({
      code: 200,
      data: [{ tenantId: '7', modules: [], services: [], menuCount: 0, unlimited: true }]
    })

    wrapper.vm.loadSummaries()
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(wrapper.vm.summaryOf({ operatorId: 7 }).unlimited).toBe(true)
  })
})

describe('租户详情抽屉：只读角色', () => {
  it('无 edit 权限时不请求能力接口、不渲染编辑入口', async() => {
    const $message = message()
    const wrapper = shallowMount(TenantDrawer, {
      mocks: {
        $message,
        btnAuthen: { permsVerifAuthention: () => false }
      }
    })
    wrapper.vm.open({ operatorId: 3, name: '租户三' }, 'detail')
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(getTenantEntitlement).not.toHaveBeenCalled()
    expect(wrapper.vm.canEdit).toBe(false)
    expect(wrapper.vm.canViewEntitlement).toBe(false)
    expect(wrapper.vm.footerHint).toContain('只能查看基本信息')

    // 直接调 switchToEdit 也要被拦住
    wrapper.vm.switchToEdit()
    expect(wrapper.vm.mode).toBe('detail')
  })

  it('未物化租户的能力摘要 unlimited=true 时菜单数不显示 0', async() => {
    const $message = message()
    const wrapper = shallowMount(TenantDrawer, {
      mocks: { $message, btnAuthen: { permsVerifAuthention: () => true }}
    })
    getTenantEntitlement.mockResolvedValue({ code: 200, data: { unlimited: true, menuIds: [] }})
    wrapper.vm.open({ operatorId: 7 }, 'detail')
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(wrapper.vm.entitlement.unlimited).toBe(true)
    expect(wrapper.vm.menuCount).toBe(0)
  })
})

describe('租户列表：摘要早退与失败', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    getOperatorList.mockResolvedValue({ code: 200, data: [], count: 0 })
  })

  it('空 ids 早退时也会作废在途请求', async() => {
    const { wrapper } = mountList(true)
    await new Promise(resolve => setTimeout(resolve, 0))
    const before = wrapper.vm.summariesSeq
    wrapper.vm.list = []
    wrapper.vm.loadSummaries()

    expect(wrapper.vm.summariesSeq).toBeGreaterThan(before)
    expect(wrapper.vm.summaries).toEqual({})
    expect(getEntitlementSummaries).not.toHaveBeenCalled()
  })

  it('接口返回非 200 时清空摘要并置错误态（露出重试入口）', async() => {
    const { wrapper } = mountList(true)
    await new Promise(resolve => setTimeout(resolve, 0))
    wrapper.vm.list = [{ operatorId: 3 }]
    wrapper.vm.summaries = { '3': { modules: ['core'] }}
    getEntitlementSummaries.mockResolvedValue({ code: 500, msg: 'boom' })

    wrapper.vm.loadSummaries()
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(wrapper.vm.summaries).toEqual({})
    expect(wrapper.vm.summariesError).toBe(true)
  })
})

describe('能力抽屉：保存后表单回填', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('保存成功用最新权益回填表单，避免二次保存重复提交旧勾选/重算限期', async() => {
    const $message = message()
    const wrapper = shallowMount(EntitlementDrawer, { mocks: { $message }})
    const vm = wrapper.vm
    vm.visible = true
    vm.tenantId = '3'
    vm.form = {
      moduleCodes: ['core', 'bike', 'car'],
      serviceProducts: ['pay.wxpay', 'invoice.piaotong'],
      expireMode: 'days',
      expireDays: 30,
      remark: '旧备注'
    }
    grantTenantEntitlement.mockResolvedValue({
      code: 200,
      data: { modules: ['bike', 'core'], services: ['pay.wxpay'], menuIds: [1, 2], enabledRuleIds: ['1'] }
    })

    vm.handleSave()
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(vm.form.moduleCodes).toEqual(['bike', 'core'])
    expect(vm.form.serviceProducts).toEqual(['pay.wxpay'])
    expect(vm.form.expireMode).toBe('keep')
    expect(vm.form.remark).toBe('')
  })

  it('重建中不能保存，保存中不能重建', () => {
    const $message = message()
    const wrapper = shallowMount(EntitlementDrawer, { mocks: { $message }})
    wrapper.vm.rebuilding = true
    wrapper.vm.handleSave()
    expect(grantTenantEntitlement).not.toHaveBeenCalled()

    wrapper.vm.rebuilding = false
    wrapper.vm.saving = true
    wrapper.vm.handleRebuild()
    expect(rebuildTenantEntitlement).not.toHaveBeenCalled()
  })

  it('重建成功后同样回填表单', async() => {
    const $message = message()
    const wrapper = shallowMount(EntitlementDrawer, { mocks: { $message }})
    wrapper.vm.tenantId = '3'
    wrapper.vm.form = { moduleCodes: ['core', 'bike', 'car'], serviceProducts: ['pay.wxpay'], expireMode: 'days', expireDays: 30, remark: 'x' }
    rebuildTenantEntitlement.mockResolvedValue({ code: 200, data: { modules: ['core'], services: [], menuIds: [] }})

    wrapper.vm.handleRebuild()
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(wrapper.vm.form.moduleCodes).toEqual(['core'])
    expect(wrapper.vm.form.serviceProducts).toEqual([])
    expect(wrapper.vm.form.expireMode).toBe('keep')
  })

  it('加载失败时禁止保存（不请求接口）', () => {
    const $message = message()
    const wrapper = shallowMount(EntitlementDrawer, { mocks: { $message }})
    wrapper.vm.loadError = '加载租户权益失败'

    wrapper.vm.handleSave()

    expect(grantTenantEntitlement).not.toHaveBeenCalled()
  })

  // 让 eslint 认为 catalog/info 的 mock 被使用（组件内部会调用，这里仅占位）
  it('目录/详情接口在本用例中仅作占位 mock', () => {
    expect(typeof getEntitlementCatalog).toBe('function')
    expect(typeof getTenantEntitlement).toBe('function')
  })
})

describe('能力抽屉：渠道分组展示 helper', () => {
  it('已选计数与未接入提示（已持有但未接入的渠道不计入不可选）', () => {
    const $message = message()
    const wrapper = shallowMount(EntitlementDrawer, { mocks: { $message }})
    wrapper.vm.services = [
      { productCode: 'pay.wxpay', productName: '微信支付', status: 0 },
      { productCode: 'pay.alipay', productName: '支付宝', status: 1 },
      { productCode: 'pay.held', productName: '已持有未接入', status: 1 }
    ]
    wrapper.vm.current = { services: ['pay.held'] }
    wrapper.vm.form.serviceProducts = ['pay.wxpay', 'pay.held']
    const group = wrapper.vm.serviceGroups[0]
    expect(wrapper.vm.selectedServiceCount(group)).toBe(2)
    expect(wrapper.vm.serviceGroupHint(group)).toBe('3 个渠道，1 个未接入不可选')
  })
})
