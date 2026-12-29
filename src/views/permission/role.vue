<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item>
          <addPage @getLists="getLists" />
        </el-form-item>
      </el-form>

      <el-table
        id="tableBox"
        :key="tableKey"
        v-loading="listLoading"
        :data="list"
        element-loading-text="加载中..."
        fit
        highlight-current-row
        style="width: 100%;"
      >
        <el-table-column label="角色 / 类型" min-width="220">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.roleName || '-' }}</div>
            <div class="cell-sub">{{ $dict.formatSysRoleType(scope.row.roleType) }}</div>
          </template>
        </el-table-column>
        <el-table-column label="备注" prop="remark" min-width="220" show-overflow-tooltip>
          <template slot-scope="scope">
            <span class="cell-sub">{{ scope.row.remark || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="创建 / 更新" width="190" prop="createTime" sortable>
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.createTime | formatDate }}</div>
            <div class="cell-sub">更新 {{ scope.row.updateTime | formatDate }}</div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="170" align="right" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <editPage :row_data="scope.row" @getLists="getLists" />
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':permission:role:delete')"
                type="danger"
                size="mini"
                @click="del(scope.row.id)"
              >删除</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无角色</p>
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
  </div>
</template>

<script>
import {
  getList,
  deleteRole
} from '@/api/permission/role.js'
import {
  parseTime
} from '@/utils/index'
import addPage from './components/role/addPage.vue'
import editPage from './components/role/editPage.vue'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing, vue/multi-word-component-names -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'role',
  components: {
    addPage,
    editPage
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
      tableKey: 0
    }
  },
  created() {
    this.$dict.getSelector('sys_role_type')
    this.getLists()
    this.isPc = !this.$common.isMobile()
  },
  methods: {
    getLists() {
      this.listLoading = true
      getList(this.listQuery).then(res => {
        if (res.code === 200) {
          console.log(res)
          this.list = res.data
          this.total = res.count
          this.listLoading = false
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    del(roleId) {
      this.$confirm('这一操作将永久删除该记录。你想继续吗?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        const data = {
          roleId
        }
        console.log(data)
        deleteRole(data).then(res => {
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

<style scoped="scoped">

</style>
