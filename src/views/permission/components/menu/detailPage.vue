<template>
  <div class="menu-detail-page">
    <el-button type="primary" size="mini" style="margin-left: 10px;" @click="open">详情</el-button>

    <el-drawer
      v-if="showDetail"
      title="菜单详情"
      :visible.sync="showDetail"
      :append-to-body="true"
      :destroy-on-close="true"
      :wrapper-closable="true"
      direction="rtl"
      size="520px"
      custom-class="menu-detail-drawer"
    >
      <div class="menu-drawer-body">
        <div class="menu-detail-card">
          <div class="menu-detail-head">
            <div class="menu-detail-head__title">
              <span class="menu-detail-head__name">{{ disp(row_data.title) }}</span>
              <el-tag :type="menuTypeTag(row_data.menuType)" size="mini">{{ menuTypeLabel(row_data.menuType) }}</el-tag>
              <el-tag size="mini" effect="plain">{{ moduleLabel(row_data.moduleCode) }}</el-tag>
            </div>
            <span class="menu-detail-head__id">ID {{ disp(row_data.id) }}</span>
          </div>

          <el-descriptions :column="1" size="small" :colon="false" border class="menu-detail-desc">
            <el-descriptions-item label="菜单 ID">{{ disp(row_data.id) }}</el-descriptions-item>
            <el-descriptions-item label="父级 ID">{{ disp(row_data.parentId) }}</el-descriptions-item>
            <el-descriptions-item label="菜单类型">{{ menuTypeLabel(row_data.menuType) }}</el-descriptions-item>
            <el-descriptions-item label="所属模块">{{ moduleLabel(row_data.moduleCode) }}（{{ disp(row_data.moduleCode) }}）</el-descriptions-item>
            <el-descriptions-item label="菜单名称">{{ disp(row_data.title) }}</el-descriptions-item>
            <el-descriptions-item label="图标">
              <span v-if="row_data.icon" class="menu-detail-icon">
                <i :class="row_data.icon" />
                <span class="menu-detail-code">{{ row_data.icon }}</span>
              </span>
              <span v-else>-</span>
            </el-descriptions-item>
            <el-descriptions-item label="资源路径">{{ disp(row_data.href) }}</el-descriptions-item>
            <el-descriptions-item label="权限标识">{{ disp(row_data.perms) }}</el-descriptions-item>
            <el-descriptions-item label="排序">{{ disp(row_data.sorting) }}</el-descriptions-item>
            <el-descriptions-item label="路由组件">{{ disp(row_data.routeComponent) }}</el-descriptions-item>
            <el-descriptions-item label="路由 Meta">{{ disp(row_data.routeMeta) }}</el-descriptions-item>
          </el-descriptions>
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

<style lang="scss" scoped>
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

.menu-detail-card {
  padding: 16px 20px 20px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 21, 41, 0.05);
}

.menu-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;

  &__title {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }

  &__name {
    font-size: 16px;
    font-weight: 600;
    color: #1f2d3d;
    overflow-wrap: anywhere;
  }

  &__id {
    flex: none;
    font-size: 12px;
    color: #909399;
    line-height: 24px;
  }
}

.menu-detail-desc ::v-deep .el-descriptions-item__label {
  width: 104px;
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
</style>
