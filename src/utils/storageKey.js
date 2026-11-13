/**
 * 应用级存储键名隔离
 *
 * 背景：Cookie 的作用域是 host + path，**不包含端口**。本地同时跑多个版本的前端
 * （例如 localhost:9526 与 localhost:9527，各自连不同后台）时，默认的
 * Admin-Token / language / size / sidebarStatus 会互相覆盖：
 *   - 一端退出登录（removeToken）会把整个 host 的 token 删掉，另一端下一跳请求
 *     没带 Authorization → 后端返回 501 → 也被踢回登录页；
 *   - 一端切换语言 / 组件尺寸 / 侧边栏折叠，另一端的偏好跟着变。
 * localStorage / sessionStorage 按 origin（含端口）隔离，只有 Cookie 会串。
 *
 * 方案：所有 Cookie 键名统一加应用前缀，前缀取自 env 的 VUE_APP_STORAGE_PREFIX，
 * 各工程在 .env.* 里配置不同的值即可完全隔离（仅靠前缀区分，域名相同也不冲突）。
 */
const RAW_PREFIX = process.env.VUE_APP_STORAGE_PREFIX || 'app'

// 只保留 cookie 名允许的字符，避免 env 里写入空格 / 引号把键名搞坏
export const STORAGE_PREFIX =
  String(RAW_PREFIX).trim().replace(/[^A-Za-z0-9_-]/g, '') || 'app'

export function storageKey(name) {
  return `${STORAGE_PREFIX}-${name}`
}

export const TOKEN_KEY = storageKey('Token')
export const LANGUAGE_KEY = storageKey('language')
export const SIZE_KEY = storageKey('size')
export const SIDEBAR_STATUS_KEY = storageKey('sidebarStatus')
