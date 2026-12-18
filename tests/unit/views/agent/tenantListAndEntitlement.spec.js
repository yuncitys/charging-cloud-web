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
  getModuleMenus,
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

describe('租户详情抽屉：开通能力与模块菜单树', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    getEntitlementCatalog.mockResolvedValue({
      code: 200,
      data: {
        modules: [
          { productCode: 'core', productName: '基础平台' },
          { productCode: 'bike', productName: '电动单车' },
          { productCode: 'car', productName: '新能源汽车' }
        ],
        services: [
          { productCode: 'pay.wxpay', productName: '微信支付' },
          { productCode: 'pay.alipay', productName: '支付宝支付' },
          { productCode: 'invoice.piaotong', productName: '票通开票' }
        ],
        stats: { core: { pages: 80, buttons: 276 }, bike: { pages: 20, buttons: 40 }}
      }
    })
    getTenantEntitlement.mockResolvedValue({
      code: 200,
      data: {
        modules: ['core', 'bike'],
        services: ['pay.wxpay', 'invoice.piaotong'],
        menuIds: [1, 2, 3],
        unlimited: false
      }
    })
  })

  it('展示开通的模块/三方渠道名称与编码，并带模块统计', async() => {
    const $message = message()
    const wrapper = shallowMount(TenantDrawer, {
      mocks: { $message, btnAuthen: { permsVerifAuthention: () => true }}
    })
    wrapper.vm.open({ operatorId: 3, name: '租户三' }, 'detail')
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(wrapper.vm.grantedModules).toEqual([
      { code: 'core', name: '基础平台', stats: { pages: 80, buttons: 276 }},
      { code: 'bike', name: '电动单车', stats: { pages: 20, buttons: 40 }}
    ])
    expect(wrapper.vm.grantedServiceGroups).toEqual([
      { code: 'pay', label: '支付渠道', items: [{ code: 'pay.wxpay', name: '微信支付' }] },
      { code: 'invoice', label: '开票渠道', items: [{ code: 'invoice.piaotong', name: '票通开票' }] }
    ])
  })

  it('点模块展开才请求菜单树，缓存后再次展开不重复请求；再点收起', async() => {
    getModuleMenus.mockResolvedValue({
      code: 200,
      data: { tree: [{ id: 1, title: '用户与车队', menuType: 0, children: [{ id: 2, title: '月卡用户', menuType: 1, href: '/user/monthuserList' }] }] }
    })
    const $message = message()
    const wrapper = shallowMount(TenantDrawer, {
      mocks: { $message, btnAuthen: { permsVerifAuthention: () => true }}
    })
    wrapper.vm.open({ operatorId: 3, name: '租户三' }, 'detail')
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(getModuleMenus).not.toHaveBeenCalled()

    wrapper.vm.toggleModuleMenu('bike')
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(getModuleMenus).toHaveBeenCalledWith(['bike'])
    expect(wrapper.vm.expandedMenuCode).toBe('bike')
    expect(wrapper.vm.menuTrees.bike.length).toBe(1)
    expect(wrapper.vm.menuLoading.bike).toBe(false)

    wrapper.vm.toggleModuleMenu('bike')
    expect(wrapper.vm.expandedMenuCode).toBe('')
    wrapper.vm.toggleModuleMenu('bike')
    expect(getModuleMenus).toHaveBeenCalledTimes(1)
  })

  it('不同模块并发加载互不作废：先点 A 再点 B，A 后返回仍正常落地且各自 loading 正确', async() => {
    let resolveBike
    getModuleMenus
      .mockImplementationOnce(() => new Promise(resolve => { resolveBike = resolve }))
      .mockResolvedValueOnce({ code: 200, data: { tree: [{ id: 9, title: '汽车根', menuType: 0 }] }})
    const $message = message()
    const wrapper = shallowMount(TenantDrawer, {
      mocks: { $message, btnAuthen: { permsVerifAuthention: () => true }}
    })
    wrapper.vm.open({ operatorId: 3, name: '租户三' }, 'detail')
    await new Promise(resolve => setTimeout(resolve, 0))

    wrapper.vm.toggleModuleMenu('bike')
    wrapper.vm.toggleModuleMenu('car')
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(wrapper.vm.menuTrees.car.length).toBe(1)
    expect(wrapper.vm.menuLoading.car).toBe(false)
    expect(wrapper.vm.menuLoading.bike).toBe(true)

    resolveBike({ code: 200, data: { tree: [{ id: 1, title: '单车根', menuType: 0 }] }})
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(wrapper.vm.menuTrees.bike).toEqual([{ id: 1, title: '单车根', menuType: 0 }])
    expect(wrapper.vm.menuLoading.bike).toBe(false)
  })

  it('切换租户重开抽屉：旧租户在途菜单请求晚到不会覆盖新租户菜单树/loading', async() => {
    let resolveOld
    getModuleMenus
      .mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve }))
      .mockResolvedValueOnce({ code: 200, data: { tree: [{ id: 7, title: '新租户菜单', menuType: 1 }] }})
    const $message = message()
    const wrapper = shallowMount(TenantDrawer, {
      mocks: { $message, btnAuthen: { permsVerifAuthention: () => true }}
    })
    // 租户 A 发起菜单请求（挂起）
    wrapper.vm.open({ operatorId: 3, name: '租户A' }, 'detail')
    await new Promise(resolve => setTimeout(resolve, 0))
    wrapper.vm.toggleModuleMenu('bike')
    // 未等 A 返回就切到租户 B 并打开同一模块
    wrapper.vm.open({ operatorId: 7, name: '租户B' }, 'detail')
    await new Promise(resolve => setTimeout(resolve, 0))
    wrapper.vm.toggleModuleMenu('bike')
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(wrapper.vm.menuTrees.bike).toEqual([{ id: 7, title: '新租户菜单', menuType: 1 }])
    expect(wrapper.vm.menuLoading.bike).toBe(false)

    // A 的旧请求晚到应被丢弃
    resolveOld({ code: 200, data: { tree: [{ id: 3, title: '旧租户菜单', menuType: 1 }] }})
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(wrapper.vm.menuTrees.bike).toEqual([{ id: 7, title: '新租户菜单', menuType: 1 }])
    expect(wrapper.vm.menuLoading.bike).toBe(false)
  })

  it('目录接口失败不阻断权益信息展示（名称退回编码兜底）', async() => {
    getEntitlementCatalog.mockRejectedValueOnce(new Error('catalog down'))
    getTenantEntitlement.mockResolvedValueOnce({
      code: 200,
      data: { modules: ['core', 'bike'], services: ['pay.wxpay'], menuIds: [1], unlimited: false }
    })
    const $message = message()
    const wrapper = shallowMount(TenantDrawer, {
      mocks: { $message, btnAuthen: { permsVerifAuthention: () => true }}
    })
    wrapper.vm.open({ operatorId: 3, name: '租户三' }, 'detail')
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(wrapper.vm.entitlement.modules).toEqual(['core', 'bike'])
    expect(wrapper.vm.modulesText).toBe('基础平台、电动单车')
    expect(wrapper.vm.grantedModules.map(m => m.name)).toEqual(['基础平台', '电动单车'])
    expect($message.error).not.toHaveBeenCalled()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('模块菜单为空数组时展示「该模块暂无菜单」占位而不是空白树', async() => {
    getModuleMenus.mockResolvedValue({ code: 200, data: { tree: [] }})
    const $message = message()
    const wrapper = shallowMount(TenantDrawer, {
      mocks: { $message, btnAuthen: { permsVerifAuthention: () => true }}
    })
    wrapper.vm.open({ operatorId: 3, name: '租户三' }, 'detail')
    await new Promise(resolve => setTimeout(resolve, 0))
    wrapper.vm.toggleModuleMenu('bike')
    await new Promise(resolve => setTimeout(resolve, 0))
    await wrapper.vm.$nextTick()

    expect(wrapper.vm.menuTrees.bike).toEqual([])
    expect(wrapper.text()).toContain('该模块暂无菜单')
  })

  it('未知服务域不会被静默丢弃，渠道按目录顺序展示', async() => {
    getTenantEntitlement.mockResolvedValue({
      code: 200,
      data: { modules: ['core'], services: ['invoice.piaotong', 'pay.wxpay', 'other.x'], menuIds: [1], unlimited: false }
    })
    const $message = message()
    const wrapper = shallowMount(TenantDrawer, {
      mocks: { $message, btnAuthen: { permsVerifAuthention: () => true }}
    })
    wrapper.vm.open({ operatorId: 3, name: '租户三' }, 'detail')
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(wrapper.vm.grantedServiceGroups.map(g => g.label)).toEqual(['支付渠道', '开票渠道', 'other'])
    expect(wrapper.vm.grantedServiceGroups[0].items).toEqual([{ code: 'pay.wxpay', name: '微信支付' }])
  })

  it('菜单树加载失败展示错误态，可重试成功', async() => {
    getModuleMenus.mockResolvedValueOnce({ code: 500, msg: 'boom' })
    const $message = message()
    const wrapper = shallowMount(TenantDrawer, {
      mocks: { $message, btnAuthen: { permsVerifAuthention: () => true }}
    })
    wrapper.vm.open({ operatorId: 3, name: '租户三' }, 'detail')
    await new Promise(resolve => setTimeout(resolve, 0))

    wrapper.vm.toggleModuleMenu('bike')
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(wrapper.vm.menuError.bike).toBe(true)
    expect(wrapper.vm.menuTrees.bike).toBeUndefined()

    getModuleMenus.mockResolvedValueOnce({ code: 200, data: { tree: [{ id: 1, title: '根', menuType: 0 }] }})
    wrapper.vm.loadModuleTree('bike')
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(wrapper.vm.menuError.bike).toBe(false)
    expect(wrapper.vm.menuTrees.bike).toEqual([{ id: 1, title: '根', menuType: 0 }])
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
