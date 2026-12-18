/* eslint-env jest */
import { collectAllowedHrefs, isPathAllowed, resolveFollowPaths, pickFollowPath, filterRoutesByHref } from '@/router/routePermission'
import {
  SCREENS,
  STATION_ROLE_TYPE,
  resolveScreenEntries,
  resolveScreens
} from '@/views/screen/screens'

describe('routePermission public paths', () => {
  it('message center is accessible without a menu grant', () => {
    expect(isPathAllowed('/message/list', new Set(['/device/faultWorkOrders']))).toBe(true)
    expect(collectAllowedHrefs([]).has('/message/list')).toBe(true)
  })

  it('other paths still require a grant', () => {
    expect(isPathAllowed('/device/faultWorkOrders', new Set(['/dashboard']))).toBe(false)
    expect(isPathAllowed('/device/faultWorkOrders', new Set(['/device/faultWorkOrders']))).toBe(true)
  })
})

describe('routePermission 多维度大屏', () => {
  const button = perms => ({ menuType: 2, perms })

  it('平台总览权限只放行 /largeScreen，四块屏各自授权', () => {
    const allowed = collectAllowedHrefs([button(':web:largeScreen:overview')])
    expect(allowed.has('/largeScreen')).toBe(true)
    expect(allowed.has('/screen/station')).toBe(false)
  })

  it('单屏权限只放行对应那一个屏', () => {
    const allowed = collectAllowedHrefs([button(':web:largeScreen:station')])
    expect(allowed.has('/screen/station')).toBe(true)
    expect(allowed.has('/screen/merchant')).toBe(false)
    expect(allowed.has('/largeScreen')).toBe(false)
  })
})

describe('screens 可见性（顶栏下拉与屏内 rail 共用）', () => {
  const only = perm => candidate => candidate === perm

  it('每个屏都声明了单屏权限点且不重复', () => {
    SCREENS.forEach(screen => expect(typeof screen.perm).toBe('string'))
    const perms = SCREENS.map(screen => screen.perm)
    expect(new Set(perms).size).toBe(perms.length)
  })

  it('拥有四块屏权限时入口齐全', () => {
    const all = perm => ['station', 'merchant', 'ops', 'finance'].some(key => perm === `:web:largeScreen:${key}`)
    const keys = resolveScreens({ hasPerm: all }).map(screen => screen.key)
    expect(keys).toEqual(['station', 'merchant', 'ops', 'finance'])
    const paths = resolveScreenEntries({ hasPerm: all }).map(item => item.path)
    expect(paths).toEqual(['/screen/station', '/screen/merchant', '/screen/ops', '/screen/finance'])
  })

  it('单屏权限只放行对应那一块屏', () => {
    expect(resolveScreens({ hasPerm: only(':web:largeScreen:ops') }).map(s => s.key)).toEqual(['ops'])
    expect(resolveScreenEntries({ hasPerm: only(':web:largeScreen:station') })
      .map(item => item.path)).toEqual(['/screen/station'])
  })

  it('站点管理员看不到商户与财务', () => {
    const stationOps = perm => [':web:largeScreen:station', ':web:largeScreen:ops'].includes(perm)
    expect(resolveScreens({ hasPerm: stationOps, roleType: STATION_ROLE_TYPE }).map(s => s.key))
      .toEqual(['station', 'ops'])
    expect(resolveScreens({
      hasPerm: only(':web:largeScreen:station'),
      roleType: STATION_ROLE_TYPE
    }).map(s => s.key)).toEqual(['station'])
  })

  it('没有任何屏权限时入口为空', () => {
    expect(resolveScreens({}).length).toBe(0)
    expect(resolveScreenEntries({}).length).toBe(0)
  })
})

describe('routePermission 方案 B：authFollow 支持数组与按 query 精确跟随', () => {
  const meta = {
    authFollow: ['/netWorkDot/bikeStation', '/netWorkDot/carStation'],
    authFollowBy: { query: 'ruleId', map: { '1': '/netWorkDot/bikeStation', '2': '/netWorkDot/carStation' }}
  }

  it('resolveFollowPaths 按 authFollowBy.query 命中排最前，authFollow 候选保留做兜底', () => {
    expect(resolveFollowPaths(meta, { query: { ruleId: '2' }})).toEqual(['/netWorkDot/carStation', '/netWorkDot/bikeStation'])
    expect(resolveFollowPaths(meta, { query: {}})).toEqual(['/netWorkDot/bikeStation', '/netWorkDot/carStation'])
    expect(resolveFollowPaths({ authFollow: '/a/b' }, {})).toEqual(['/a/b'])
  })

  it('pickFollowPath 优先选已授权集合里的那个路径', () => {
    expect(pickFollowPath(meta, new Set(['/netWorkDot/carStation']), { query: {}})).toBe('/netWorkDot/carStation')
    expect(pickFollowPath(meta, null, { query: {}})).toBe('/netWorkDot/bikeStation')
    // 映射命中的单车站点不在授权集合时，回退到已授权的汽车站点
    expect(pickFollowPath(meta, new Set(['/netWorkDot/carStation']), { query: { ruleId: '1' }})).toBe('/netWorkDot/carStation')
  })

  it('filterRoutesByHref：authFollowBy 不作为静态过滤依据（过滤阶段无 query，只看 authFollow）', () => {
    const routes = [{
      path: '/netWorkDot',
      children: [{
        path: 'onlyBy',
        hidden: true,
        meta: { authFollowBy: { query: 'ruleId', map: { '1': '/netWorkDot/allowedInMap' }}}
      }]
    }]
    const filtered = filterRoutesByHref(routes, new Set(['/netWorkDot/allowedInMap']))
    expect(filtered).toEqual([])
  })

  it('filterRoutesByHref：hidden 路由 authFollow 数组命中任一授权即保留', () => {
    const routes = [{
      path: '/netWorkDot',
      children: [
        { path: 'bikeStation' },
        { path: 'chargeStationForm', hidden: true, meta: { authFollow: ['/netWorkDot/bikeStation', '/netWorkDot/carStation'] }},
        { path: 'other', hidden: true, meta: { authFollow: ['/foo/bar'] }}
      ]
    }]

    const filtered = filterRoutesByHref(routes, new Set(['/netWorkDot/bikeStation']))

    expect(filtered[0].children.map(c => c.path)).toEqual(['bikeStation', 'chargeStationForm'])
  })
})
