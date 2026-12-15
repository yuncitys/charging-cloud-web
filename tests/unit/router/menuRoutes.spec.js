/* eslint-env jest */
// buildRoutes 依赖 @/layout（其链路会引到 store 的 require.context，jest 不支持），这里用轻量桩替代
jest.mock('@/layout', () => ({ name: 'LayoutStub', render: h => h('div') }))

import {
  parseRouteMeta,
  collectDynamicPages,
  buildDynamicRoutes,
  mergeLayoutRoutes
} from '@/router/menuRoutes'

const stubView = () => Promise.resolve({ name: 'StubView', render: h => h('div') })
const resolve = comp => (comp === 'netWorkDot/netWorkDotList' ? stubView : null)

describe('menuRoutes：菜单驱动动态路由', () => {
  it('parseRouteMeta 解析 JSON，脏数据/空值退回空对象', () => {
    expect(parseRouteMeta('{"ruleId":"2"}')).toEqual({ ruleId: '2' })
    expect(parseRouteMeta('not-json')).toEqual({})
    expect(parseRouteMeta('')).toEqual({})
    expect(parseRouteMeta(null)).toEqual({})
    expect(parseRouteMeta('["a"]')).toEqual({})
  })

  it('collectDynamicPages：只收 menuType=1 且配置了 routeComponent 且能解析组件的页面', () => {
    const menus = [
      { id: 1112, menuType: 1, title: '单车站点', icon: 'el-icon-s-help', href: '/netWorkDot/bikeStation', routeComponent: 'netWorkDot/netWorkDotList', routeMeta: '{"ruleId":"1"}' },
      { id: 1113, menuType: 1, title: '汽车站点', href: '/netWorkDot/carStation', routeComponent: 'netWorkDot/netWorkDotList', routeMeta: '{"ruleId":"2"}' },
      { id: 632, menuType: 1, title: '旧静态页', href: '/netWorkDot/netWorkDotList' },
      { id: 999, menuType: 1, title: '组件不存在', href: '/foo/bar', routeComponent: 'foo/bar' },
      { id: 200, menuType: 0, title: '目录', href: '', routeComponent: 'netWorkDot/netWorkDotList' },
      { id: 300, menuType: 2, title: '按钮', routeComponent: 'netWorkDot/netWorkDotList' }
    ]

    const pages = collectDynamicPages(menus, resolve)

    expect(pages.map(p => p.path)).toEqual(['/netWorkDot/bikeStation', '/netWorkDot/carStation'])
    expect(pages[0]).toMatchObject({
      name: 'menu-1112',
      meta: { title: '单车站点', icon: 'el-icon-s-help', ruleId: '1' }
    })
    expect(pages[1].name).toBe('menu-1113')
    expect(pages[1].meta.ruleId).toBe('2')
    expect(pages[0].component).toBe(stubView)
  })

  it('buildDynamicRoutes：按 URL 第一段包 Layout，子路径为相对段', () => {
    const routes = buildDynamicRoutes([
      { id: 1112, menuType: 1, title: '单车站点', href: '/netWorkDot/bikeStation', routeComponent: 'netWorkDot/netWorkDotList', routeMeta: '{"ruleId":"1"}' },
      { id: 1113, menuType: 1, title: '汽车站点', href: '/netWorkDot/carStation', routeComponent: 'netWorkDot/netWorkDotList', routeMeta: '{"ruleId":"2"}' }
    ], resolve)

    expect(routes.length).toBe(1)
    expect(routes[0].path).toBe('/netWorkDot')
    expect(routes[0].children.map(c => c.path)).toEqual(['bikeStation', 'carStation'])
    expect(routes[0].children[0].meta.ruleId).toBe('1')
  })

  it('mergeLayoutRoutes：同父路径合并 children，同 path 动态覆盖静态，新前缀独立成组', () => {
    const staticRoutes = [
      { path: '/netWorkDot', children: [
        { path: 'netWorkDotList', name: 'netWorkDotList' },
        { path: 'stationPricingList', name: 'stationPricingList' }
      ] }
    ]
    const dynamicRoutes = [
      { path: '/netWorkDot', children: [
        { path: 'bikeStation', name: 'menu-1112' },
        { path: 'netWorkDotList', name: 'menu-override' }
      ] },
      { path: '/newRoot', children: [{ path: 'pageA', name: 'menu-9' }] }
    ]

    const merged = mergeLayoutRoutes(staticRoutes, dynamicRoutes)

    expect(merged.map(r => r.path)).toEqual(['/netWorkDot', '/newRoot'])
    expect(merged[0].children.map(c => c.path)).toEqual(['stationPricingList', 'bikeStation', 'netWorkDotList'])
    expect(merged[0].children[2].name).toBe('menu-override')
    // 不修改入参
    expect(staticRoutes[0].children.length).toBe(2)
  })

  it('mergeLayoutRoutes：原 Layout redirect 指向已过滤/删除的子页时改指首个可见子页', () => {
    const staticRoutes = [
      { path: '/netWorkDot', redirect: '/netWorkDot/netWorkDotList', hidden: false, children: [
        { path: 'stationPricingList', name: 'stationPricingList' },
        { path: 'stationMap', name: 'stationMap' }
      ] }
    ]
    const dynamicRoutes = [
      { path: '/netWorkDot', children: [{ path: 'bikeStation', name: 'menu-1112' }] }
    ]

    const merged = mergeLayoutRoutes(staticRoutes, dynamicRoutes)

    expect(merged[0].redirect).toBe('/netWorkDot/stationPricingList')
    // 原对象不被修改
    expect(staticRoutes[0].redirect).toBe('/netWorkDot/netWorkDotList')
  })

  it('空菜单/无动态页时返回空数组', () => {
    expect(buildDynamicRoutes([], resolve)).toEqual([])
    expect(buildDynamicRoutes([
      { id: 1, menuType: 1, title: '普通页', href: '/device/deviceList' }
    ], resolve)).toEqual([])
  })
})
