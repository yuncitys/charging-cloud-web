<template>
  <div class="menu-detail-page">
    <el-button type="primary" size="mini" @click="open">详情</el-button>

    <el-drawer
      v-if="showDetail"
      title="菜单详情"
      :visible.sync="showDetail"
      :append-to-body="true"
      :destroy-on-close="true"
      :wrapper-closable="true"
      direction="rtl"
      size="560px"
      custom-class="menu-detail-drawer"
    >
      <div class="menu-drawer-body">
        <div class="menu-form-card">
          <el-form label-position="left" label-width="92px" class="menu-detail-form">
            <el-form-item label="菜单名称">
              <span class="menu-detail-value menu-detail-value--strong">{{ disp(row_data.title) }}</span>
            </el-form-item>
            <el-form-item label="菜单类型">
              <el-tag :type="menuTypeTag(row_data.menuType)" size="mini">{{ menuTypeLabel(row_data.menuType) }}</el-tag>
            </el-form-item>
            <el-form-item label="所属模块">
              <span class="menu-detail-value">
                {{ moduleLabel(row_data.moduleCode) }}
                <span class="code-tag">{{ disp(row_data.moduleCode) }}</span>
              </span>
            </el-form-item>
            <el-form-item label="资源路径">
              <span class="menu-detail-value">{{ disp(row_data.href) }}</span>
            </el-form-item>
            <el-form-item label="权限标识">
              <span class="menu-detail-value">{{ disp(row_data.perms) }}</span>
            </el-form-item>
            <el-form-item label="排序">
              <span class="menu-detail-value">{{ disp(row_data.sorting) }}</span>
            </el-form-item>
            <el-form-item label="路由组件">
              <span class="menu-detail-value">{{ disp(row_data.routeComponent) }}</span>
            </el-form-item>
            <el-form-item label="路由 Meta">
              <span class="menu-detail-value">{{ disp(row_data.routeMeta) }}</span>
            </el-form-item>
            <el-form-item label="小程序入口">
              <div v-if="appMeta.appEntries && appMeta.appEntries.length" class="app-entry-detail-list">
                <div
                  v-for="(entry, idx) in appMeta.appEntries"
                  :key="'detail-app-entry-' + idx"
                  class="app-entry-detail"
                >
                  <div><span class="app-entry-detail__label">标题</span>{{ disp(entry.appTitle) }}</div>
                  <div><span class="app-entry-detail__label">页面</span>{{ disp(entry.appPage) }}</div>
                  <div><span class="app-entry-detail__label">分组</span>{{ disp(entry.appGroup) }}</div>
                  <div><span class="app-entry-detail__label">图标</span>{{ disp(entry.appIcon) }}</div>
                  <div><span class="app-entry-detail__label">排序</span>{{ disp(entry.appSort) }}</div>
                  <div><span class="app-entry-detail__label">说明</span>{{ disp(entry.appDesc) }}</div>
                  <div><span class="app-entry-detail__label">额外权限</span>{{ disp(entry.appPerm) }}</div>
                </div>
              </div>
              <span v-else class="menu-detail-value">-</span>
            </el-form-item>
            <el-form-item label="图标">
              <span v-if="row_data.icon" class="menu-detail-icon">
                <i :class="row_data.icon" />
                <span class="menu-detail-code">{{ row_data.icon }}</span>
              </span>
              <span v-else class="menu-detail-value">-</span>
            </el-form-item>
            <el-form-item label="菜单 ID">
              <span class="menu-detail-value">{{ disp(row_data.id) }}</span>
            </el-form-item>
            <el-form-item label="父级 ID">
              <span class="menu-detail-value">{{ disp(row_data.parentId) }}</span>
            </el-form-item>
            <el-form-item label="菜单等级">
              <span class="menu-detail-value">{{ disp(row_data.grade) }}</span>
            </el-form-item>
          </el-form>
        </div>
      </div>
      <div class="menu-drawer-footer">
        <el-button @click="showDetail = false">关闭</el-button>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import { menuTypeLabel, menuTypeTag } from '@/views/permission/constants/menuType.js'
import { parseAppMeta } from './appMeta.js'

export default {
  name: 'MenuDetailDrawer',
  props: {
    row_data: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    return {
      showDetail: false
    }
  },
  computed: {
    appMeta() {
      return parseAppMeta(this.row_data && this.row_data.routeMeta)
    }
  },
  methods: {
    menuTypeLabel,
    menuTypeTag,
    open() {
      this.showDetail = true
    },
    disp(value) {
      if (value === null || value === undefined || value === '') {
        return '-'
      }
      return value
    },
    moduleLabel(code) {
      const labels = { core: '基础平台', bike: '电动单车', car: '新能源汽车' }
      return labels[code] || labels.core
    }
  }
}
</script>

<style scoped>
.menu-detail-page {
  display: inline-flex;
  align-items: center;
}

.menu-drawer-body {
  box-sizing: border-box;
  min-height: 100%;
  padding: 16px 16px 76px;
  background: #f7f9fc;
}

.menu-form-card {
  padding: 16px 20px 4px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 21, 41, 0.05);
}

.menu-detail-form ::v-deep .el-form-item {
  margin-bottom: 16px;
}

.menu-detail-form ::v-deep .el-form-item__label {
  color: #606266;
}

.menu-detail-form ::v-deep .el-form-item__content {
  line-height: 40px;
}

.menu-detail-value {
  color: #1f2d3d;
  font-size: 14px;
  overflow-wrap: anywhere;
  line-height: 40px;
}

.menu-detail-value--strong {
  font-weight: 600;
}

.code-tag {
  color: #909399;
  font-size: 12px;
  margin-left: 6px;
}

.menu-detail-icon {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 18px;
}

.menu-detail-code {
  font-size: 12px;
  color: #909399;
  font-family: Menlo, Monaco, monospace;
}

.menu-drawer-footer {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 12px 20px;
  background: #fff;
  border-top: 1px solid #ebeef5;
  box-shadow: 0 -1px 6px rgba(0, 21, 41, 0.04);
}
.app-entry-detail-list {
  width: 100%;
}

.app-entry-detail {
  margin-bottom: 8px;
  padding: 8px 10px;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  background: #fafbfc;
  line-height: 24px;
  overflow-wrap: anywhere;
}

.app-entry-detail__label {
  display: inline-block;
  min-width: 64px;
  color: #909399;
  font-size: 12px;
}

</style>
