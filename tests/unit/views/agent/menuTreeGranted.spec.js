/* eslint-env jest */
import { filterGranted } from '@/views/agent/components/menuTreeGranted.js'

describe('filterGranted 角色授权树筛选', () => {
  it('页面直接授权但按钮未授权（granted=true / checked=false）仍保留并带出祖先', () => {
    const tree = [{
      id: '100',
      title: '交易订单',
      granted: false,
      checked: false,
      children: [{
        id: '200',
        title: '车队订单',
        granted: true,
        checked: false,
        children: [{
          id: '201',
          title: '查看列表',
          granted: false,
          checked: false,
          children: []
        }]
      }]
    }]
    const result = filterGranted(tree)
    expect(result).toHaveLength(1)
    expect(result[0].id).toBe('100')
    expect(result[0].children[0].id).toBe('200')
    expect(result[0].children[0].children).toHaveLength(0)
  })

  it('未直接授权但子节点已授权的祖先分支保留，未授权兄弟节点被过滤', () => {
    const tree = [{
      id: '1',
      title: '订单中心',
      granted: false,
      checked: false,
      children: [
        { id: '2', title: '车队订单', granted: true, checked: true, children: [] },
        { id: '3', title: '扫码订单', granted: false, checked: false, children: [] }
      ]
    }]
    const result = filterGranted(tree)
    expect(result).toHaveLength(1)
    expect(result[0].id).toBe('1')
    expect(result[0].children.map(n => n.id)).toEqual(['2'])
  })

  it('全未授权节点返回空数组', () => {
    const result = filterGranted([{ id: '1', granted: false, checked: false, children: [] }])
    expect(result).toEqual([])
  })
})
