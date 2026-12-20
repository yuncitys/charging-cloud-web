/** 平台权限标识统一格式：:模块:操作（至少两段，如 :permission:menu:add） */
export const MENU_PERMS_PATTERN = /^:[A-Za-z0-9_]+(?::[A-Za-z0-9_]+)+$/

export function validateMenuPerms(rule, value, callback) {
  const perms = value == null ? '' : String(value)
  if (perms === '') {
    callback()
    return
  }
  if (!MENU_PERMS_PATTERN.test(perms)) {
    callback(new Error('权限标识格式必须为 :模块:操作，例如 :permission:menu:add'))
    return
  }
  callback()
}
