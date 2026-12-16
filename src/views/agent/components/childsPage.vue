<template>
  <div class="childs-trigger">
    <el-button
      v-if="btnAuthen.permsVerifAuthention(':sys:admin:findAdminUserSonList')"
      type="primary"
      size="mini"
      @click="onshowTable"
    >
      名下代理
    </el-button>
    <el-dialog
      :visible.sync="showTable"
      title="名下代理"
      width="90%"
      top="6vh"
      :append-to-body="true"
      @close="showTable = false"
    >
      <el-table
        :key="tableKey"
        v-loading="listLoading"
        :data="list"
        :max-height="560"
        element-loading-text="拼命加载中......"
        fit
        highlight-current-row
        class="childs-table"
        style="width: 100%"
      >
        <el-table-column type="index" width="50" label="序号" align="center">
          <template slot-scope="scope">
            <span>{{ scope.$index + (listQuery.page - 1) * listQuery.limit + 1 }}</span>
          </template>
        </el-table-column>
        <el-table-column label="登录账号" prop="adminName" min-width="100" align="center" show-overflow-tooltip />
        <el-table-column label="姓名" prop="adminFullname" min-width="105" align="center" show-overflow-tooltip />
        <el-table-column label="手机号" prop="adminPhone" min-width="110" align="center" show-overflow-tooltip />
        <el-table-column label="角色" prop="roleName" min-width="85" align="center" show-overflow-tooltip />
        <el-table-column label="账户状态" prop="freezeStatus" width="85" align="center">
          <template slot-scope="scope">
            <el-tag :type="scope.row.freezeStatus == 1 ? 'danger' : 'success'">
              {{ $dict.formatAccountStatus(scope.row.freezeStatus) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="绑定状态" prop="openId" width="85" align="center">
          <template slot-scope="scope">
            <el-tag :type="scope.row.bindingStatus == 1 ? 'success' : 'danger'">
              {{ $dict.formatBindStatus(scope.row.bindingStatus) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="上级名称" prop="parentName" min-width="95" align="center" show-overflow-tooltip />
        <el-table-column label="创建时间" prop="createTime" width="155" align="center" sortable show-overflow-tooltip>
          <template slot-scope="scope">
            <span>{{ scope.row.createTime | formatDate }}</span>
          </template>
        </el-table-column>
        <el-table-column label="更新时间" prop="updateTime" width="155" align="center" sortable show-overflow-tooltip>
          <template slot-scope="scope">
            <span>{{ scope.row.updateTime | formatDate }}</span>
          </template>
        </el-table-column>
        <el-table-column label="最后登录时间" prop="lastLoginTime" width="155" align="center" sortable show-overflow-tooltip>
          <template slot-scope="scope">
            <span>{{ scope.row.lastLoginTime | formatDate }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="280">
          <template slot-scope="scope">
            <div class="admin-row-actions">
              <adminUserDetailDrawer :row_data="scope.row" />
              <editPage :row_data="scope.row" @getLists="AdminUserSonList" />
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':sys:admin:editPasswordAdminUser')"
                type="primary"
                size="mini"
                @click="editPassword(scope.row.id)"
              >
                重置密码
              </el-button>
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':sys:admin:freezeAdminUser') && scope.row.freezeStatus == 0"
                type="danger"
                size="mini"
                @click="onfreezeAdminUser(scope.row, 1)"
              >
                冻结账户
              </el-button>
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':sys:admin:freezeAdminUser') && scope.row.freezeStatus == 1"
                type="success"
                size="mini"
                @click="onfreezeAdminUser(scope.row, 0)"
              >
                解封账户
              </el-button>
              <childs-page :row_data="scope.row" />
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':sys:admin:deleteAdminUser')"
                type="danger"
                size="mini"
                @click="del(scope.row.id)"
              >
                删除
              </el-button>
            </div>
          </template>
        </el-table-column>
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
    </el-dialog>
  </div>
</template>

<script>
import {
  deleteAdminUser,
  editPasswordAdminUser,
  findAdminUserSonList,
  freezeAdminUser
} from '@/api/agent/agentList.js'
import { parseTime } from '@/utils/index'
import editPage from './editPage.vue'
import adminUserDetailDrawer from './adminUserDetailDrawer.vue'

export default {
  name: 'ChildsPage',
  components: {
    editPage,
    adminUserDetailDrawer
  },
  filters: {
    formatDate(time) {
      if (!time) return ''
      return parseTime(time)
    }
  },
  props: {
    row_data: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    return {
      listLoading: false,
      tableKey: 0,
      list: [],
      total: 10,
      listQuery: {
        page: 1,
        limit: 10,
        parentId: ''
      },
      showTable: false
    }
  },
  created() {
    this.$dict.getSelector('account_status')
    this.$dict.getSelector('bind_status')
  },
  methods: {
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.listQuery.page = 1
      this.AdminUserSonList()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.AdminUserSonList()
    },
    onshowTable() {
      this.listQuery.parentId = this.row_data.id
      this.listQuery.page = 1
      this.showTable = true
      this.AdminUserSonList()
    },
    AdminUserSonList() {
      this.listLoading = true
      findAdminUserSonList(this.listQuery).then(res => {
        if (Number(res.code) === 200) {
          this.list = res.data || []
          this.total = res.count
        } else {
          this.$message.error(res.msg)
        }
      }).catch(() => {
        this.$message.error('查询名下代理失败')
      }).finally(() => {
        this.listLoading = false
      })
    },
    onfreezeAdminUser(item, freezeStatus) {
      const title = Number(freezeStatus) === 1 ? '将会冻结此账户！' : '将会解封此账户！'
      this.$confirm(title, '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        freezeAdminUser({ adminId: item.id, freezeStatus }).then(res => {
          if (Number(res.code) === 200) {
            this.$message.success(res.msg)
            this.AdminUserSonList()
          } else {
            this.$message.error(res.msg)
          }
        })
      }).catch(() => {})
    },
    del(id) {
      this.$confirm('这一操作将永久删除该记录。你想继续吗?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        deleteAdminUser({ adminUserId: id }).then(res => {
          if (Number(res.code) === 200) {
            this.$message.success(res.msg)
            this.AdminUserSonList()
          } else {
            this.$message.error(res.msg)
          }
        })
      }).catch(() => {})
    },
    editPassword(adminUserId) {
      editPasswordAdminUser({ adminUserId }).then(res => {
        if (Number(res.code) === 200) {
          this.$message.success(res.msg)
        } else {
          this.$message.error(res.msg)
        }
      })
    }
  }
}
</script>

<style scoped>
.admin-row-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
.admin-row-actions ::v-deep .el-button {
  margin-left: 0 !important;
  padding: 7px 10px;
}
.admin-row-actions > div {
  display: inline-flex;
  align-items: center;
}
.childs-table ::v-deep .el-table__row td {
  padding: 8px 0;
}
</style>
