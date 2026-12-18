/* eslint-env jest */
import { shallowMount } from '@vue/test-utils'
import ProvisionWizard from '@/views/agent/components/provisionWizard.vue'
import TenantDrawer from '@/views/agent/components/tenantDrawer.vue'
import { provisionTenant, updateOperator } from '@/api/operator/operator'
import { getTenantEntitlement } from '@/api/operator/entitlement'

jest.mock('@/api/operator/operator', () => ({
  provisionTenant: jest.fn(),
  updateOperator: jest.fn()
}))

jest.mock('@/api/operator/entitlement', () => ({
  getEntitlementCatalog: jest.fn(() => Promise.resolve({ code: 200, data: { modules: [], services: [], stats: {}}})),
  getModuleMenus: jest.fn(() => Promise.resolve({ code: 200, data: { tree: [] }})),
  getTenantEntitlement: jest.fn(() => Promise.resolve({ code: 200, data: {}})),
  grantTenantEntitlement: jest.fn(() => Promise.resolve({ code: 200, data: {}})),
  rebuildTenantEntitlement: jest.fn(() => Promise.resolve({ code: 200, data: {}}))
}))

const message = () => ({ error: jest.fn(), success: jest.fn(), warning: jest.fn() })

function mountWizard() {
  const $message = message()
  const wrapper = shallowMount(ProvisionWizard, { mocks: { $message }})
  wrapper.vm.treeReqSeq = 1
  return { wrapper, $message }
}

function mountDrawer() {
  const $message = message()
  const wrapper = shallowMount(TenantDrawer, {
    mocks: {
      $message,
      btnAuthen: { permsVerifAuthention: () => true }
    }
  })
  return { wrapper, $message }
}

describe('开租户向导 drawer 版', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('模块勾选：可加可减，core 不可取消', () => {
    const { wrapper } = mountWizard()
    const vm = wrapper.vm

    expect(vm.form.moduleCodes).toEqual(['core'])

    vm.toggleModule({ productCode: 'bike' })
    expect(vm.form.moduleCodes).toEqual(['core', 'bike'])

    vm.toggleModule({ productCode: 'bike' })
    expect(vm.form.moduleCodes).toEqual(['core'])

    // core 恒定，点了也不动
    vm.toggleModule({ productCode: 'core' })
    expect(vm.form.moduleCodes).toEqual(['core'])
  })

  it('提交 payload：永久=0、限期=N，且带上模块/渠道/账号字段', async() => {
    const { wrapper } = mountWizard()
    const vm = wrapper.vm
    vm.form = Object.assign(vm.defaultForm(), {
      name: '测试租户',
      companyName: '测试公司',
      socialCreditCode: '91320214TEST00001X',
      manageName: '张三',
      contactInfo: '13800000001',
      moduleCodes: ['core', 'bike'],
      serviceProducts: ['pay.wxpay'],
      adminName: 'test_admin',
      expireMode: 'days',
      expireDays: 30
    })
    vm.$refs.adminForm = { validate: cb => cb(true) }
    provisionTenant.mockResolvedValue({ code: 200, data: { tenantId: '9' }})

    vm.submit()
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(provisionTenant).toHaveBeenCalledTimes(1)
    const payload = provisionTenant.mock.calls[0][0]
    expect(payload.moduleCodes).toEqual(['core', 'bike'])
    expect(payload.serviceProducts).toEqual(['pay.wxpay'])
    expect(payload.adminName).toBe('test_admin')
    expect(payload.expireDays).toBe(30)

    // 永久 → 0（等上一轮的 submitting 复位）
    provisionTenant.mockClear()
    vm.form.expireMode = 'forever'
    vm.submit()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(provisionTenant.mock.calls[0][0].expireDays).toBe(0)
  })

  it('限期未填天数时提交被拦截，不发请求', () => {
    const { wrapper, $message } = mountWizard()
    const vm = wrapper.vm
    vm.form.expireMode = 'days'
    vm.form.expireDays = 0
    vm.$refs.adminForm = { validate: cb => cb(true) }

    vm.submit()

    expect(provisionTenant).not.toHaveBeenCalled()
    expect($message.error).toHaveBeenCalled()
  })

  it('模块菜单统计：只数页面与按钮，不算目录', () => {
    const { wrapper } = mountWizard()
    wrapper.vm.moduleTrees = {
      core: [
        { id: 1, menuType: 0, title: '目录', children: [
          { id: 2, menuType: 1, title: '页面', children: [{ id: 3, menuType: 2, title: '按钮' }] }
        ] }
      ]
    }

    expect(wrapper.vm.menuSummary.core).toEqual({ pages: 1, buttons: 1 })
  })

  it('模块菜单统计：context=true 的挂靠祖先（共用页面/目录）不计入', () => {
    const { wrapper } = mountWizard()
    wrapper.vm.moduleTrees = {
      car: [
        { id: 100, menuType: 0, title: '站点与设备', context: true, children: [
          { id: 101, menuType: 1, title: '设备列表', context: true, children: [
            { id: 102, menuType: 2, title: '设备枪列表' }
          ] },
          { id: 900, menuType: 0, title: '汽车计费', children: [
            { id: 524, menuType: 1, title: '汽车收费方案' }
          ] }
        ] }
      ]
    }

    expect(wrapper.vm.menuSummary.car).toEqual({ pages: 1, buttons: 1 })
  })

  it('模块菜单树：共用祖先节点带 is-context 与「共用」标签，且默认全展开', async() => {
    const $message = message()
    const ElTreeStub = {
      functional: true,
      render(h, ctx) {
        const nodes = []
        const walk = list => (list || []).forEach(n => {
          nodes.push(ctx.scopedSlots && ctx.scopedSlots.default ? ctx.scopedSlots.default({ data: n }) : null)
          walk(n.children)
        })
        walk(ctx.props.data)
        return h('div', { class: 'tree-stub' }, nodes)
      }
    }
    const wrapper = shallowMount(ProvisionWizard, {
      mocks: { $message },
      stubs: { 'el-tree': ElTreeStub }
    })
    const vm = wrapper.vm
    vm.visible = true
    await vm.$nextTick()
    vm.activeStep = 1
    vm.expandedModules = ['car']
    vm.modules = [{ productCode: 'car', productName: '新能源汽车' }]
    vm.form.moduleCodes = ['car']
    vm.moduleTrees = {
      car: [{
        id: 100, parentId: 0, grade: 1, menuType: 0, title: '站点与设备', context: true, children: [
          { id: 101, parentId: 100, grade: 2, menuType: 1, title: '设备列表', context: true, children: [
            { id: 102, parentId: 101, grade: 3, menuType: 2, title: '设备枪列表' }
          ] },
          { id: 900, parentId: 100, grade: 2, menuType: 0, title: '汽车计费', children: [
            { id: 524, parentId: 900, grade: 3, menuType: 1, title: '汽车收费方案' }
          ] }
        ]
      }]
    }
    await vm.$nextTick()

    // 共用祖先节点：置灰 class + 「共用」标签
    const ctxNodes = wrapper.findAll('.tree-node.is-context')
    expect(ctxNodes.length).toBe(2)
    expect(wrapper.findAll('.tree-node__ctx').length).toBe(2)
    // 模块自身节点不带 context 标记
    const allNodes = wrapper.findAll('.tree-node')
    expect(allNodes.length).toBe(5)
    // 默认展开所有非叶子节点（含共用祖先与模块目录）
    expect(vm.defaultExpandKeys('car')).toEqual([100, 101, 900])
  })

  it('模块菜单接口非 200 时不缓存（避免被当成“暂无菜单”）', async() => {
    const { wrapper, $message } = mountWizard()
    const { getModuleMenus } = require('@/api/operator/entitlement')
    getModuleMenus.mockResolvedValue({ code: 500, msg: '仅平台账号可查看模块菜单' })

    wrapper.vm.loadModuleTree('bike')
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(wrapper.vm.moduleTrees.bike).toBeUndefined()
    // 失败态要能被模板识别（显示「加载失败/重试」），而不是被当成「暂无菜单」
    expect(wrapper.vm.menuError.bike).toBe(true)
    expect($message.error).toHaveBeenCalledWith('仅平台账号可查看模块菜单')
  })
})

describe('租户详情/编辑抽屉', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('详情打开时回填表单并展示能力文案', async() => {
    const { wrapper } = mountDrawer()
    getTenantEntitlement.mockResolvedValue({
      code: 200,
      data: { modules: ['core', 'bike'], services: ['pay.wxpay'], menuIds: [1, 2, 3], enabledRuleIds: ['1'] }
    })

    wrapper.vm.open({ operatorId: 3, name: '租户三', companyName: '公司三', socialCreditCode: '91320214TEST00003Z' }, 'detail')
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(wrapper.vm.form.operatorId).toBe(3)
    // 统计卡展示中文名而不是内部编码
    expect(wrapper.vm.modulesText).toBe('基础平台、电动单车')
    expect(wrapper.vm.menuCount).toBe(3)
    expect(wrapper.vm.grantedModules.map(m => m.name)).toEqual(['基础平台', '电动单车'])
  })

  it('保存中再点保存不会重复提交', () => {
    const { wrapper } = mountDrawer()
    wrapper.vm.saving = true
    wrapper.vm.$refs.form = { validate: cb => cb(true) }

    wrapper.vm.save()

    expect(updateOperator).not.toHaveBeenCalled()
  })

  it('保存成功回到详情并刷新更新时间', async() => {
    const { wrapper } = mountDrawer()
    wrapper.vm.mode = 'edit'
    wrapper.vm.detail = { operatorId: 3, name: '租户三' }
    wrapper.vm.form = { operatorId: 3, name: '租户三改' }
    wrapper.vm.$refs.form = { validate: cb => cb(true) }
    updateOperator.mockResolvedValue({ code: 200 })

    wrapper.vm.save()
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(updateOperator).toHaveBeenCalledTimes(1)
    expect(wrapper.vm.mode).toBe('detail')
    expect(wrapper.vm.detail.name).toBe('租户三改')
    expect(wrapper.vm.detail.updateTime).toBeDefined()
  })
})

describe('开租户向导：授权渠道分组 helper', () => {
  it('已选计数与未接入提示', () => {
    const $message = message()
    const wrapper = shallowMount(ProvisionWizard, { mocks: { $message }})
    wrapper.vm.services = [
      { productCode: 'invoice.piaotong', productName: '票通开票', status: 0 },
      { productCode: 'invoice.nuonuo', productName: '诺诺开票', status: 1 }
    ]
    wrapper.vm.form.serviceProducts = ['invoice.piaotong']
    const group = wrapper.vm.serviceGroups[0]
    expect(wrapper.vm.selectedServiceCount(group)).toBe(1)
    expect(wrapper.vm.serviceGroupHint(group)).toBe('2 个渠道，1 个未接入不可选')
  })
})
