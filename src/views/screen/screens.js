/**
 * 多屏注册表 —— 唯一数据源
 *
 * 新增一块大屏只改这里：
 *   1. 加一条 { key, label, icon, perm, loader }（perm 必需，单测会断言）
 *   2. 路由 /screen/:key 会自动按 key 找到 loader
 *   3. 权限放行路径由 routePermission 从这里读取（见 SCREEN_GATED_PATHS / SCREEN_PERM_PATHS）
 *   4. 可见性用 resolveScreens / resolveScreenEntries，顶栏下拉与屏内 rail 共用同一口径
 *
 * 注意：key 一旦上线就被外部链接引用，不要改名。
 */
export const SCREENS = [
  {
    key: 'station',
    label: '电站',
    icon: '<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/>',
    perm: ':web:largeScreen:station',
    loader: () => import('./station/index')
  },
  {
    key: 'merchant',
    label: '商户',
    icon: '<path d="M3 9h18M5 9v10h14V9"/><path d="M9 4h6l2 5H7l2-5z"/>',
    perm: ':web:largeScreen:merchant',
    loader: () => import('./merchant/index')
  },
  {
    key: 'ops',
    label: '运维',
    icon: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
    perm: ':web:largeScreen:ops',
    loader: () => import('./ops/index')
  },
  {
    key: 'finance',
    label: '财务',
    icon: '<path d="M4 19V5M4 19h16"/><path d="M8 15l3-4 3 2 4-6"/>',
    perm: ':web:largeScreen:finance',
    loader: () => import('./finance/index')
  }
]

export const SCREEN_KEYS = SCREENS.map(s => s.key)

export const DEFAULT_SCREEN = 'station'

/** 权限放行路径（供 routePermission 使用） */
export const SCREEN_GATED_PATHS = SCREEN_KEYS.map(key => `/screen/${key}`)

/** 单屏权限点 → 对应路由路径（给 routePermission 做细粒度授权用） */
export const SCREEN_PERM_PATHS = SCREENS.reduce((acc, screen) => {
  acc[screen.perm] = `/screen/${screen.key}`
  return acc
}, {})

/** 粗粒度权限：拥有它就能打开全部四块屏（保留给老角色，避免升级后失效） */
export const SCREEN_ALL_PERM = ':web:largeScreen:openWatch'

/** 站点管理员（role_type=4）看不到商户级口径的两块屏，后端同样 403 */
export const STATION_ROLE_TYPE = 4

/**
 * 当前用户可切到的屏：顶栏下拉（topSidebar）与屏内左栏（ScreenShell）共用，
 * 避免两处口径不一致——rail 里露出没权限的屏，点进去会被路由守卫打到 /401。
 *
 * @param {{ hasAll?: boolean, hasPerm?: (perm: string) => boolean, roleType?: number }} ctx
 */
export function resolveScreens({ hasAll = false, hasPerm = () => false, roleType = 1 } = {}) {
  const stationRole = Number(roleType) === STATION_ROLE_TYPE
  return SCREENS
    .filter(screen => hasAll || hasPerm(screen.perm))
    .filter(screen => !stationRole || (screen.key !== 'merchant' && screen.key !== 'finance'))
}

/** 顶栏「大数据」下拉项：{ path, label } */
export function resolveScreenEntries(ctx) {
  return resolveScreens(ctx).map(screen => ({
    key: screen.key,
    path: `/screen/${screen.key}`,
    label: `${screen.label}大屏`
  }))
}

export function findScreen(key) {
  return SCREENS.find(s => s.key === key) || null
}
