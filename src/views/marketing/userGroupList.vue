<template>
  <div class="app-container">
    <el-alert
      class="marketing-page-alert"
      type="info"
      :closable="false"
      show-icon
      title="用户分组"
      description="按手机号导入或维护用户分组，用于定向发放、扫码领券等活动的精准人群圈选。"
    />

    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="分组名称">
          <el-input v-model.trim="listQuery.groupName" style="width: 180px" placeholder="请输入分组名称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button v-if="canCreate" type="primary" icon="el-icon-plus" @click="openDrawer()">新增分组</el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="listLoading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%;">
        <el-table-column label="分组信息" min-width="240">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.groupName || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>分组维度</em>{{ groupDimensionLabel(scope.row.groupDimension) }}</span>
              <span class="cell-meta__item"><em>用户数</em>{{ scope.row.userCount || 0 }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template slot-scope="scope">
            <span :class="['cell-normal', scope.row.labelStatus === '1' ? 'text-danger' : '']">
              {{ scope.row.labelStatus === '1' ? '停用' : '启用' }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="180">
          <template slot-scope="scope"><span class="cell-sub">{{ scope.row.createTime | formatDate }}</span></template>
        </el-table-column>
        <el-table-column label="操作" align="right" width="170" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button v-if="canDetail" type="primary" size="mini" @click="openDetail(scope.row)">详情</el-button>
              <el-dropdown v-if="hasMoreActions(scope.row)" trigger="click" @command="(cmd) => handleMoreCommand(cmd, scope.row)">
                <el-button type="primary" size="mini">更多<i class="el-icon-arrow-down el-icon--right" /></el-button>
                <el-dropdown-menu slot="dropdown">
                  <el-dropdown-item v-if="canUpdate" command="edit">编辑</el-dropdown-item>
                  <el-dropdown-item v-if="canMoveIn && canMoveMembers(scope.row)" command="moveIn" divided>迁入</el-dropdown-item>
                  <el-dropdown-item v-if="canMoveOut && canMoveMembers(scope.row)" command="moveOut">迁出</el-dropdown-item>
                  <el-dropdown-item v-if="canLabelStatus" command="toggleStatus" divided>
                    {{ scope.row.labelStatus === '1' ? '启用' : '停用' }}
                  </el-dropdown-item>
                  <el-dropdown-item v-if="canDelete" command="delete" divided>删除</el-dropdown-item>
                </el-dropdown-menu>
              </el-dropdown>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无用户分组</p>
          </div>
        </template>
      </el-table>
      <div class="pagination-container">
        <el-pagination
          :current-page="listQuery.page"
          :page-sizes="[10, 20, 30, 50]"
          :page-size="listQuery.limit"
          :total="total"
          background
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>

    <user-group-detail-drawer
      :visible.sync="detailVisible"
      :group="detailGroup"
    />

    <user-group-form-drawer
      :visible.sync="drawerVisible"
      :group="editingGroup"
      @saved="getList"
    />

    <user-group-move-drawer
      :visible.sync="moveDrawerVisible"
      :group="moveTarget"
      :mode="moveMode"
      @saved="getList"
    />
  </div>
</template>

<script>
import { userGroupPage, deleteUserGroup, updateUserGroupLabelStatus } from '@/api/marketing/marketing'
import UserGroupFormDrawer from './components/UserGroupFormDrawer'
import UserGroupDetailDrawer from './components/UserGroupDetailDrawer'
import UserGroupMoveDrawer from './components/UserGroupMoveDrawer'
import { MARKETING_PERMS } from './constants/marketingPermissions'
import { hasMarketingPerm } from './utils/marketingActivityAuth'
import { getUserGroupDimensionLabel } from './constants/userGroup'
import { parseTime } from '@/utils/index'
import './styles/marketing.scss'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'userGroupList',
  components: { UserGroupFormDrawer, UserGroupMoveDrawer, UserGroupDetailDrawer },
  filters: {
    formatDate(time) {
      if (!time) return ''
      return parseTime(time)
    }
  },
  data() {
    return {
      listLoading: false,
      page: 1,
      limit: 10,
      list: [],
      total: 0,
      listQuery: { page: 1, limit: 10, groupName: '' },
      drawerVisible: false,
      detailVisible: false,
      detailGroup: null,
      editingGroup: null,
      moveDrawerVisible: false,
      moveTarget: null,
      moveMode: 'in'
    }
  },
  computed: {
    canCreate() { return hasMarketingPerm(MARKETING_PERMS.userGroupCreate) },
    canDetail() { return hasMarketingPerm(MARKETING_PERMS.userGroupDetail) },
    canUpdate() { return hasMarketingPerm(MARKETING_PERMS.userGroupUpdate) },
    canDelete() { return hasMarketingPerm(MARKETING_PERMS.userGroupDelete) },
    canMoveIn() { return hasMarketingPerm(MARKETING_PERMS.userGroupMoveIn) },
    canMoveOut() { return hasMarketingPerm(MARKETING_PERMS.userGroupMoveOut) },
    canLabelStatus() { return hasMarketingPerm(MARKETING_PERMS.userGroupLabelStatus) }
  },
  created() {
    this.$dict.getSelector('marketing_user_group_dimension')
    this.getList()
  },
  methods: {
    hasMoreActions(row) {
      if (!row) return false
      return this.canUpdate ||
        (this.canMoveIn && this.canMoveMembers(row)) ||
        (this.canMoveOut && this.canMoveMembers(row)) ||
        this.canLabelStatus ||
        this.canDelete
    },
    handleMoreCommand(cmd, row) {
      if (cmd === 'edit') {
        this.openDrawer(row)
      } else if (cmd === 'moveIn') {
        this.openMoveDrawer(row, 'in')
      } else if (cmd === 'moveOut') {
        this.openMoveDrawer(row, 'out')
      } else if (cmd === 'toggleStatus') {
        this.handleToggleStatus(row, row.labelStatus === '1' ? '0' : '1')
      } else if (cmd === 'delete') {
        this.handleDelete(row)
      }
    },
    openDetail(row) {
      this.detailGroup = row
      this.detailVisible = true
    },
    groupDimensionLabel(code) {
      return getUserGroupDimensionLabel(code)
    },
    canMoveMembers(row) {
      return row.groupDimension === '1'
    },
    getList() {
      this.listLoading = true
      userGroupPage(this.listQuery).then(res => {
        this.listLoading = false
        this.list = res.data || []
        this.total = res.count || 0
      }).catch(() => { this.listLoading = false })
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getList()
    },
    resetFilter() {
      this.listQuery.groupName = ''
      this.listQuery.page = 1
      this.getList()
    },
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.limit = val
      this.getList()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.page = val
      this.getList()
    },
    openDrawer(row) {
      if (row ? !this.canUpdate : !this.canCreate) return
      this.editingGroup = row || null
      this.drawerVisible = true
    },
    openMoveDrawer(row, mode) {
      if (mode === 'in' && !this.canMoveIn) return
      if (mode === 'out' && !this.canMoveOut) return
      if (!this.canMoveMembers(row)) {
        this.$message.warning('仅批量导入类型分组支持迁入迁出')
        return
      }
      this.moveTarget = row
      this.moveMode = mode
      this.moveDrawerVisible = true
    },
    handleToggleStatus(row, labelStatus) {
      if (!this.canLabelStatus) return
      const action = labelStatus === '0' ? '启用' : '停用'
      this.$confirm(`确认${action}该分组？`, '提示', { type: 'warning' }).then(() => {
        updateUserGroupLabelStatus(row.id, labelStatus).then(res => {
          if (res.code === 200) {
            this.$message.success(`${action}成功`)
            this.getList()
          } else {
            this.$message.error(res.msg || `${action}失败`)
          }
        })
      }).catch(() => {})
    },
    handleDelete(row) {
      if (!this.canDelete) return
      this.$confirm('确认删除该分组？', '提示', { type: 'warning' }).then(() => {
        deleteUserGroup(row.id).then(res => {
          if (res.code === 200) {
            this.$message.success('删除成功')
            this.getList()
          } else {
            this.$message.error(res.msg || '删除失败')
          }
        })
      }).catch(() => {})
    }
  }
}
</script>
