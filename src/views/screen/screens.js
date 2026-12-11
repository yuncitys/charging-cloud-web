/**
 * 多屏注册表 —— 唯一数据源
 *
 * 新增一块大屏只改这里：
 *   1. 加一条 { key, label, icon, loader }
 *   2. 路由 /screen/:key 会自动按 key 找到 loader
 *   3. 权限放行路径由 routePermission 从这里读取（见 SCREEN_GATED_PATHS）
 *
 * 注意：key 一旦上线就被外部链接引用，不要改名。
 */
export const SCREENS = [
  {
    key: 'station',
    label: '电站',
    icon: '<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/>',
    loader: () => import('./station/index')
  },
  {
    key: 'merchant',
    label: '商户',
    icon: '<path d="M3 9h18M5 9v10h14V9"/><path d="M9 4h6l2 5H7l2-5z"/>',
    loader: () => import('./merchant/index')
  },
  {
    key: 'ops',
    label: '运维',
    icon: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
    loader: () => import('./ops/index')
  },
  {
    key: 'finance',
    label: '财务',
    icon: '<path d="M4 19V5M4 19h16"/><path d="M8 15l3-4 3 2 4-6"/>',
    loader: () => import('./finance/index')
  }
]

export const SCREEN_KEYS = SCREENS.map(s => s.key)

export const DEFAULT_SCREEN = 'station'

/** 权限放行路径（供 routePermission 使用） */
export const SCREEN_GATED_PATHS = SCREEN_KEYS.map(key => `/screen/${key}`)

export function findScreen(key) {
  return SCREENS.find(s => s.key === key) || null
}
