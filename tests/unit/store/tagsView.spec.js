/* eslint-env jest */
import tagsView from '@/store/modules/tagsView'

const { mutations } = tagsView

function dynamicRoute(name, compName, extra = {}) {
  return Object.assign({
    name,
    meta: {},
    matched: [{ components: { default: { name: compName }}}]
  }, extra)
}

describe('tagsView keep-alive 缓存名（方案 B 动态路由）', () => {
  it('menu-<id> 路由按解析后的组件名进入 cachedViews（keep-alive include 才能命中）', () => {
    const state = { visitedViews: [], cachedViews: [] }

    mutations.ADD_CACHED_VIEW(state, dynamicRoute('menu-1112', 'deviceList'))
    expect(state.cachedViews).toEqual(['deviceList'])

    // 同一组件的另一个模块入口（汽车设备列表）不重复加缓存名
    mutations.ADD_CACHED_VIEW(state, dynamicRoute('menu-1113', 'deviceList'))
    expect(state.cachedViews).toEqual(['deviceList'])
  })

  it('noCache 路由不加缓存；关闭标签时按组件名移除', () => {
    const state = { visitedViews: [], cachedViews: ['deviceList'] }

    mutations.ADD_CACHED_VIEW(state, dynamicRoute('menu-9', 'chargeStationForm', { meta: { noCache: true }}))
    expect(state.cachedViews).toEqual(['deviceList'])

    mutations.DEL_CACHED_VIEW(state, dynamicRoute('menu-1112', 'deviceList'))
    expect(state.cachedViews).toEqual([])
  })

  it('普通静态路由保持原行为（按 route.name 缓存）', () => {
    const state = { visitedViews: [], cachedViews: [] }
    mutations.ADD_CACHED_VIEW(state, { name: 'deviceList', meta: {}, matched: [] })
    expect(state.cachedViews).toEqual(['deviceList'])
  })
})
