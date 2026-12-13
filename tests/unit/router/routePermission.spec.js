/* eslint-env jest */
import { collectAllowedHrefs, isPathAllowed } from '@/router/routePermission'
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
