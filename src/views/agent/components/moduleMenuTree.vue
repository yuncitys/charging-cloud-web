<template>
  <el-tree
    :data="tree"
    :props="{ label: 'title', children: 'children' }"
    node-key="id"
    :default-expanded-keys="expandKeys"
    class="module-tree"
  >
    <span slot-scope="{ data }" class="tree-node" :class="{ 'is-context': data.context }">
      <span class="tree-node__type" :class="'type-' + data.menuType">{{ typeText(data.menuType) }}</span>
      <span class="tree-node__title">{{ data.title }}</span>
      <span v-if="data.context" class="tree-node__ctx">共用</span>
      <span v-if="data.href" class="tree-node__href">{{ data.href }}</span>
    </span>
  </el-tree>
</template>

<script>
export default {
  name: 'ModuleMenuTree',
  props: {
    tree: {
      type: Array,
      default: () => []
    }
  },
  computed: {
    // 与开租户向导一致：默认展开所有非叶子节点，打开即可看到页面与按钮
    expandKeys() {
      const keys = []
      const walk = nodes => (nodes || []).forEach(node => {
        if (node.children && node.children.length) {
          keys.push(node.id)
          walk(node.children)
        }
      })
      walk(this.tree)
      return keys
    }
  },
  methods: {
    typeText(menuType) {
      const type = Number(menuType)
      if (type === 0) return '目录'
      if (type === 1) return '页面'
      return '按钮'
    }
  }
}
</script>

<style lang="scss" scoped>
@import '~@/views/agent/styles/tenant-common.scss';

.module-tree {
  background: transparent;
}
</style>
