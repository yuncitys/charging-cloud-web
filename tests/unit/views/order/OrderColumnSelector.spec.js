/* eslint-env jest */
import { shallowMount } from '@vue/test-utils'
import OrderColumnSelector from '@/views/order/components/OrderColumnSelector.vue'

const factory = (formThead = { orderCode: true, payCode: true, orderType: false }) => shallowMount(OrderColumnSelector, {
  propsData: { formThead },
  stubs: {
    'el-popover': { template: '<div><slot /><slot name="reference" /></div>' },
    'el-button': { template: '<button><slot /></button>' },
    'el-checkbox': true
  }
})

describe('OrderColumnSelector', () => {
  it('covers all 34 order columns in the original five groups', () => {
    const w = factory()
    const groups = w.vm.columnGroups
    expect(groups.map(group => group.label)).toEqual(['订单', '电站', '用户', '充电', '付款'])
    const keys = groups.reduce((all, group) => all.concat(group.items.map(item => item.key)), [])
    expect(keys).toHaveLength(34)
    expect(new Set(keys).size).toBe(34)
  })

  it('counts selected columns and emits a new object only when toggled', async() => {
    const formThead = { orderCode: true, payCode: true, orderType: false }
    const w = factory(formThead)
    expect(w.vm.selectedCount).toBe(2)
    expect(w.vm.totalCount).toBe(34)

    await w.vm.updateColumn('orderType', true)
    expect(w.emitted('input')).toHaveLength(1)
    expect(w.emitted('input')[0][0]).toEqual({ orderCode: true, payCode: true, orderType: true })
    expect(w.emitted('input')[0][0]).not.toBe(formThead)

    await w.vm.updateColumn('orderCode', true)
    expect(w.emitted('input')).toHaveLength(1)

    await w.vm.updateColumn('orderCode', false)
    expect(w.emitted('input')).toHaveLength(2)
    expect(w.emitted('input')[1][0]).toEqual({ orderCode: false, payCode: true, orderType: false })
  })
})
