/**
 * 按角色菜单授权树筛选已授权节点。
 *
 * granted = 节点自身在 db_role_menu 中直接授权（不受 el-tree 子节点聚合影响）；
 * checked 是 el-tree 父子联动聚合结果，仅作为兼容旧后端的兜底。
 */
export function filterGranted(nodes) {
  const result = []
  const list = nodes || []
  list.forEach(node => {
    const children = filterGranted(node.children)
    if (node.granted === true || node.checked || children.length) {
      result.push(Object.assign({}, node, { children }))
    }
  })
  return result
}
