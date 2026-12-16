<template>
  <div class="admin-detail-trigger">
    <el-button type="primary" size="mini" @click="open">详情</el-button>
    <el-drawer
      v-if="visible"
      :visible.sync="visible"
      title="账号详情"
      size="620px"
      direction="rtl"
      :wrapper-closable="false"
      append-to-body
      @close="onClose"
    >
      <div class="detail-drawer-body">
        <div class="detail-card">
          <div class="detail-card-title">基本信息</div>
          <div class="detail-grid">
            <div class="detail-item">
              <span class="detail-label">登录账号</span>
              <span class="detail-value detail-value--strong">{{ disp(row_data.adminName) }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">姓名</span>
              <span class="detail-value">{{ disp(row_data.adminFullname) }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">手机号</span>
              <span class="detail-value">{{ disp(row_data.adminPhone) }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">角色</span>
              <span class="detail-value">{{ disp(row_data.roleName) }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">账户状态</span>
              <span class="detail-value">
                <el-tag size="mini" :type="row_data.freezeStatus == 1 ? 'danger' : 'success'">
                  {{ $dict.formatAccountStatus(row_data.freezeStatus) }}
                </el-tag>
              </span>
            </div>
            <div class="detail-item">
              <span class="detail-label">绑定状态</span>
              <span class="detail-value">
                <el-tag size="mini" :type="row_data.bindingStatus == 1 ? 'success' : 'danger'">
                  {{ $dict.formatBindStatus(row_data.bindingStatus) }}
                </el-tag>
              </span>
            </div>
            <div class="detail-item">
              <span class="detail-label">上级名称</span>
              <span class="detail-value">{{ disp(row_data.parentName) }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">创建时间</span>
              <span class="detail-value">{{ formatTime(row_data.createTime) }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">更新时间</span>
              <span class="detail-value">{{ formatTime(row_data.updateTime) }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">最后登录</span>
              <span class="detail-value">{{ formatTime(row_data.lastLoginTime) }}</span>
            </div>
          </div>
        </div>

        <div class="detail-card perm-card">
          <div class="detail-card-head">
            <div class="detail-card-title">角色菜单权限</div>
            <span class="perm-role-name">{{ disp(row_data.roleName) }}</span>
          </div>
          <div v-if="!loading && !error && grantedTree.length" class="perm-stats">
            <span class="perm-stat">页面 <b>{{ stats.pages }}</b></span>
            <span class="perm-stat">按钮 <b>{{ stats.buttons }}</b></span>
          </div>
          <div v-if="loading" class="perm-state">
            <i class="el-icon-loading" />
            <span>正在加载角色菜单权限...</span>
          </div>
          <div v-else-if="error" class="perm-state perm-state--error">
            <span>{{ error }}</span>
            <el-button type="text" size="mini" @click="loadRoleMenus">重试</el-button>
          </div>
          <div v-else-if="!grantedTree.length" class="perm-state">
            <span>该角色暂未配置菜单权限</span>
          </div>
          <template v-else>
            <el-input
              v-model="keyword"
              class="perm-search"
              size="small"
              clearable
              prefix-icon="el-icon-search"
              placeholder="搜索菜单名称"
            />
            <div class="perm-tree-wrap">
              <el-tree
                ref="permTree"
                :data="grantedTree"
                :props="treeProps"
                node-key="id"
                :default-expanded-keys="expandedKeys"
                :filter-node-method="filterNode"
                class="perm-tree"
              >
                <span slot-scope="{ data }" class="perm-node">
                  <i :class="menuTypeIcon(data.menuType)" class="perm-node-icon" />
                  <span class="perm-node-title">{{ data.title }}</span>
                  <span class="perm-node-type">{{ menuTypeLabel(data.menuType) }}</span>
                </span>
              </el-tree>
            </div>
          </template>
        </div>
      </div>
      <div class="detail-drawer-footer">
        <el-button @click="visible = false">关闭</el-button>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import { findMenuByRoleId } from '@/api/permission/role.js'
import { parseTime } from '@/utils/index'
import { MENU_TYPE, menuTypeLabel } from '@/views/permission/constants/menuType.js'

function filterGranted(nodes) {
  const result = []
  const list = nodes || []
  list.forEach(node => {
    const children = filterGranted(node.children)
    if (node.checked || children.length) {
      result.push(Object.assign({}, node, { children }))
    }
  })
  return result
}

function countStats(nodes) {
  const stats = { pages: 0, buttons: 0 }
  const walk = list => {
    const items = list || []
    items.forEach(node => {
      if (Number(node.menuType) === MENU_TYPE.MENU) stats.pages += 1
      if (Number(node.menuType) === MENU_TYPE.BUTTON) stats.buttons += 1
      if (node.children && node.children.length) walk(node.children)
    })
  }
  walk(nodes)
  return stats
}

export default {
  name: 'AdminUserDetailDrawer',
  props: {
    row_data: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    return {
      visible: false,
      loading: false,
      error: '',
      grantedTree: [],
      expandedKeys: [],
      stats: { pages: 0, buttons: 0 },
      keyword: '',
      reqSeq: 0,
      treeProps: { label: 'title', children: 'children' }
    }
  },
  watch: {
    keyword(val) {
      if (this.$refs.permTree) {
        this.$refs.permTree.filter(val)
      }
    }
  },
  methods: {
    menuTypeLabel,
    menuTypeIcon(menuType) {
      const code = menuType == null ? MENU_TYPE.MENU : Number(menuType)
      if (code === MENU_TYPE.DIRECTORY) return 'el-icon-folder'
      if (code === MENU_TYPE.BUTTON) return 'el-icon-thumb'
      return 'el-icon-document'
    },
    disp(value) {
      if (value === null || value === undefined || value === '') return '-'
      return value
    },
    formatTime(time) {
      if (!time) return '-'
      return parseTime(time) || '-'
    },
    filterNode(value, data) {
      if (!value) return true
      return String(data.title || '').toLowerCase().indexOf(String(value).toLowerCase()) !== -1
    },
    open() {
      this.visible = true
      this.loadRoleMenus()
    },
    onClose() {
      this.reqSeq += 1
      this.visible = false
      this.loading = false
      this.error = ''
      this.grantedTree = []
      this.expandedKeys = []
      this.keyword = ''
      this.stats = { pages: 0, buttons: 0 }
    },
    async loadRoleMenus() {
      const roleId = this.row_data && this.row_data.roleId
      if (!roleId) {
        this.grantedTree = []
        this.error = '缺少角色信息，无法查看菜单权限'
        return
      }
      const seq = ++this.reqSeq
      this.loading = true
      this.error = ''
      this.keyword = ''
      try {
        const res = await findMenuByRoleId({ roleId })
        if (seq !== this.reqSeq) return
        if (res && Number(res.code) === 200) {
          const grantedTree = filterGranted(Array.isArray(res.data) ? res.data : [])
          this.grantedTree = grantedTree
          this.expandedKeys = grantedTree.map(node => node.id)
          this.stats = countStats(grantedTree)
        } else {
          this.grantedTree = []
          this.stats = { pages: 0, buttons: 0 }
          this.error = (res && res.msg) || '加载角色菜单权限失败'
        }
      } catch (e) {
        if (seq !== this.reqSeq) return
        this.grantedTree = []
        this.stats = { pages: 0, buttons: 0 }
        this.error = (e && e.message) || '加载角色菜单权限失败'
      } finally {
        if (seq === this.reqSeq) {
          this.loading = false
        }
      }
    }
  }
}
</script>

<style scoped>
.admin-detail-trigger {
  display: inline-flex;
  align-items: center;
}
.detail-drawer-body {
  box-sizing: border-box;
  height: calc(100vh - 58px);
  padding: 16px 16px 76px;
  overflow-y: auto;
  background: #f7f9fc;
}
.detail-card {
  padding: 16px 20px;
  margin-bottom: 12px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 21, 41, 0.05);
}
.detail-card:last-child {
  margin-bottom: 0;
}
.detail-card-title {
  margin-bottom: 12px;
  color: #1f2d3d;
  font-size: 14px;
  font-weight: 600;
}
.detail-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.detail-card-head .detail-card-title {
  margin-bottom: 0;
}
.perm-role-name {
  color: #409eff;
  font-size: 12px;
  background: #ecf5ff;
  border: 1px solid #d9ecff;
  border-radius: 4px;
  padding: 2px 8px;
}
.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 20px;
}
.detail-item {
  display: flex;
  align-items: flex-start;
  min-width: 0;
}
.detail-label {
  flex: 0 0 72px;
  color: #909399;
  font-size: 13px;
  line-height: 22px;
}
.detail-value {
  flex: 1;
  min-width: 0;
  color: #303133;
  font-size: 13px;
  line-height: 22px;
  word-break: break-all;
}
.detail-value--strong {
  font-weight: 600;
}
.perm-stats {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}
.perm-stat {
  padding: 2px 10px;
  color: #606266;
  font-size: 12px;
  background: #f4f6f9;
  border-radius: 10px;
}
.perm-stat b {
  color: #1f2d3d;
  margin-left: 2px;
}
.perm-search {
  margin-bottom: 10px;
}
.perm-tree-wrap {
  min-height: 120px;
  max-height: calc(100vh - 470px);
  padding: 6px 8px;
  overflow-y: auto;
  border: 1px solid #ebeef5;
  border-radius: 6px;
}
.perm-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 120px;
  color: #909399;
  font-size: 13px;
}
.perm-state--error {
  color: #f56c6c;
}
.perm-node {
  display: inline-flex;
  align-items: center;
  min-width: 0;
}
.perm-node-icon {
  margin-right: 6px;
  color: #909399;
}
.perm-node-title {
  color: #303133;
  font-size: 13px;
}
.perm-node-type {
  margin-left: 8px;
  color: #c0c4cc;
  font-size: 12px;
}
.perm-tree ::v-deep .el-tree-node__content {
  height: 30px;
}
.detail-drawer-footer {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  padding: 12px 20px;
  text-align: right;
  background: #fff;
  border-top: 1px solid #ebeef5;
}
</style>
