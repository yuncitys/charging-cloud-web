<template>
  <div class="app-container">
    <div class="filter-container menu-page">
      <div class="menu-table-wrapper">
        <div class="menu-toolbar">
          <addPage type="parent" @getLists="getLists" />
        </div>
        <el-table
          id="tableBox"
          :key="tableKey"
          v-loading="listLoading"
          :data="list"
          element-loading-text="拼命加载中......"
          :fit="false"
          class="menu-table"
          highlight-current-row
          row-key="id"
          :tree-props="{ children: 'children' }"
        >
          <!-- 展开箭头固定在首列：双层目录下页面 indent 较大，放 id 列会被挤没，按钮层看起来像「没了」 -->
          <el-table-column prop="title" label="菜单名称" align="left" :show-overflow-tooltip="isPc" min-width="220" />
          <el-table-column prop="id" label="id" align="center" :show-overflow-tooltip="isPc" min-width="80" />
          <el-table-column prop="menuType" label="类型" align="center" min-width="100">
            <template slot-scope="scope">
              <el-tag :type="menuTypeTag(scope.row.menuType)" size="mini">
                {{ menuTypeLabel(scope.row.menuType) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="moduleCode" label="所属模块" align="center" min-width="110">
            <template slot-scope="scope">
              <span>{{ moduleLabel(scope.row.moduleCode) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="icon" label="图标" align="center" min-width="100">
            <template slot-scope="scope">
              <i :class="scope.row.icon" style="font-size: 26px; text-align: center;" />
            </template>
          </el-table-column>
          <el-table-column prop="href" label="资源地址" align="center" :show-overflow-tooltip="isPc" min-width="180" />
          <el-table-column prop="perms" label="权限标识" align="center" :show-overflow-tooltip="isPc" min-width="180" />
          <el-table-column prop="routeComponent" label="路由组件" align="center" :show-overflow-tooltip="isPc" min-width="170" />
          <el-table-column prop="routeMeta" label="路由 Meta" align="center" :show-overflow-tooltip="isPc" min-width="130" />
          <el-table-column prop="parentId" label="父级ID" align="center" :show-overflow-tooltip="isPc" min-width="100" />
          <el-table-column prop="sorting" label="排序" align="center" sortable :show-overflow-tooltip="isPc" min-width="100" />
          <el-table-column prop="grade" label="菜单等级" align="center" :show-overflow-tooltip="isPc" min-width="100" />
          <el-table-column label="操作" align="center" min-width="320">
            <template slot-scope="scope">
              <div style="display: flex;justify-content: center;align-items: center;flex-wrap: wrap;">
                <detailPage :row_data="scope.row" />
                <editPage :row_data="scope.row" @getLists="getLists" />
                <div>
                  <el-button
                    v-if="btnAuthen.permsVerifAuthention(':permission:menu:delete')"
                    type="danger"
                    style="margin-left: 10px;"
                    size="mini"
                    @click="del(scope.row.id)"
                  >
                    删除
                  </el-button>
                </div>
                <div>
                  <addPage
                    :id="scope.row.id"
                    type="childern"
                    :parent-menu-type="scope.row.menuType"
                    @getLists="getLists"
                  />
                </div>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>
  </div>
</template>

<script>
import { getList, deleteMenu } from '@/api/permission/menu.js'
import { parseTime } from '@/utils/index'
import addPage from './components/menu/addPage.vue'
import editPage from './components/menu/editPage.vue'
import detailPage from './components/menu/detailPage.vue'
import { menuTypeLabel, menuTypeTag } from '@/views/permission/constants/menuType.js'

export default {
  name: 'PermissionMenu',
  components: {
    addPage,
    editPage,
    detailPage
  },
  filters: {
    formatDate: function(time) {
      if (!time) {
        return ''
      }
      return parseTime(time)
    }
  },
  data() {
    return {
      listLoading: true,
      page: 1,
      limit: 10,
      list: [],
      total: 10,
      listQuery: {
        page: 1,
        limit: 10
      },
      tableKey: 0,
      isPc: true
    }
  },
  created() {
    this.getLists()
    this.isPc = !this.$common.isMobile()
  },
  methods: {
    menuTypeLabel,
    menuTypeTag,
    moduleLabel(code) {
      const labels = { core: '基础平台', bike: '电动单车', car: '新能源汽车' }
      return labels[code] || labels.core
    },
    normalizeMenuTree(nodes) {
      if (!Array.isArray(nodes)) {
        return []
      }
      return nodes.map(node => {
        const next = Object.assign({}, node)
        const children = this.normalizeMenuTree(node.children)
        if (children.length) {
          next.children = children
        } else {
          delete next.children
        }
        return next
      })
    },
    getLists() {
      this.listLoading = true
      getList(this.listQuery).then(res => {
        if (res.code === 200) {
          this.list = this.normalizeMenuTree(res.data)
          this.total = res.count
          this.listLoading = false
        } else {
          this.listLoading = false
          this.$message.error(res.msg)
        }
      }).catch(() => {
        this.listLoading = false
      })
    },
    del(menuId) {
      this.$confirm('将递归删除该菜单及其全部子节点，是否继续？', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        deleteMenu({ menuId }).then(res => {
          if (res.code === 200) {
            this.$message({
              type: 'success',
              message: res.msg
            })
            this.getLists()
          } else {
            this.$message.error(res.msg)
          }
        })
      })
    },
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.getLists()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.getLists()
    }
  }
}
</script>

<style scoped lang="scss">
.menu-page.filter-container {
  padding-bottom: 0;
}

.menu-table-wrapper {
  width: 100%;
  overflow-x: auto;
}

.menu-toolbar {
  min-width: 960px;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
}

.menu-table {
  min-width: 960px;
  width: auto !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
  float: none !important;
}

.menu-table-wrapper ::v-deep .el-table .fixed-right {
  position: sticky;
  position: -webkit-sticky;
  right: 0;
  z-index: 100;
}
</style>
