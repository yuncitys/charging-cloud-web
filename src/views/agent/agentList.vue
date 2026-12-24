<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="登录账号">
          <el-input v-model.trim="listQuery.adminName" style="width: 170px" placeholder="请输入登录账号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model.trim="listQuery.adminPhone" style="width: 170px" placeholder="请输入手机号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="listQuery.roleId" style="width: 170px" filterable clearable placeholder="全部" @change="handleFilter">
            <el-option v-for="item in roleList" :key="item.id" :label="item.roleName" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <!-- 添加代理商 -->
          <addPage @getLists="getLists" />
        </el-form-item>
      </el-form>

      <el-table
        :key="tableKey"
        v-loading="listLoading"
        :data="list"
        element-loading-text="加载中..."
        fit
        highlight-current-row
        class="admin-table"
        style="width: 100%;"
      >
        <el-table-column label="账号 / 姓名" min-width="170">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.adminName || '-' }}</div>
            <div class="cell-sub">{{ scope.row.adminFullname || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="联系方式 / 角色" min-width="200">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.adminPhone || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>角色</em>{{ scope.row.roleName || '-' }}</span>
              <span v-if="scope.row.parentName" class="cell-meta__item"><em>上级</em>{{ scope.row.parentName }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="账户状态" width="180">
          <template slot-scope="scope">
            <div class="cell-meta">
              <span class="cell-meta__item">
                <em>账户</em>
                <span :class="scope.row.freezeStatus == 1 ? 'text-danger' : ''">{{ $dict.formatAccountStatus(scope.row.freezeStatus) }}</span>
              </span>
              <span class="cell-meta__item">
                <em>绑定</em>
                <span :class="scope.row.bindingStatus == 1 ? '' : 'text-danger'">{{ $dict.formatBindStatus(scope.row.bindingStatus) }}</span>
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="时间" width="230" prop="createTime" sortable>
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.createTime | formatDate }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>更新</em>{{ scope.row.updateTime | formatDate }}</span>
              <span class="cell-meta__item"><em>最近登录</em>{{ scope.row.lastLoginTime | formatDate }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="right" width="300" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <adminUserDetailDrawer :row_data="scope.row" />
              <editPage :row_data="scope.row" @getLists="getLists" />
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':sys:admin:editPasswordAdminUser')"
                type="primary"
                size="mini"
                @click="editPassword(scope.row.id)"
              >重置密码</el-button>
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':sys:admin:freezeAdminUser') && scope.row.freezeStatus == 0"
                type="danger"
                size="mini"
                @click="onfreezeAdminUser(scope.row, 1)"
              >冻结账户</el-button>
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':sys:admin:freezeAdminUser') && scope.row.freezeStatus == 1"
                type="success"
                size="mini"
                @click="onfreezeAdminUser(scope.row, 0)"
              >解封账户</el-button>
              <childsPage :row_data="scope.row" />
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':sys:admin:unbindingAccount')"
                type="warning"
                size="mini"
                @click="unbindingAccount(scope.row.id)"
              >解绑账户</el-button>
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':sys:admin:deleteAdminUser')"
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
            <p>暂无账号</p>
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
  deleteAdminUser,
  editPasswordAdminUser,
  freezeAdminUser, unbindingAccount
} from '@/api/agent/agentList.js'
import {
  findRoleAllList
} from '@/api/permission/role.js'
import {
  parseTime
} from '@/utils/index'
import addPage from './components/addPage.vue'
import editPage from './components/editPage.vue'
import childsPage from './components/childsPage.vue'
import adminUserDetailDrawer from './components/adminUserDetailDrawer.vue'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'agentList',
  components: {
    addPage,
    editPage,
    childsPage,
    adminUserDetailDrawer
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
        limit: 10,
        adminName: '',
        adminPhone: ''
      },
      tableKey: 0,
      roleList: []
    }
  },
  mounted() {

  },
  created() {
    this.$dict.getSelector('account_status')
    this.$dict.getSelector('bind_status')
    this.getLists()
    this.findRoleAllList()
    // this.stopF5Refresh()
  },
  methods: {
    querySearch(queryString, cb) {
      var restaurants = this.restaurants
      const restaurantsText = restaurants.map((item, index) => {
        const value = item.roleName
        const roleId = item.id
        return {
          value,
          roleId
        }
      })
      var results = queryString ? restaurantsText.filter(this.createFilter(queryString)) : restaurantsText
      // 调用 callback 返回建议列表的数据
      cb(results)
    },
    createFilter(queryString) {
      return (restaurant) => {
        return (restaurant.value.toLowerCase().indexOf(queryString.toLowerCase()) > -1)
      }
    },
    handleSelect(item) {
      console.log(item)
      this.listQuery.roleId = item.roleId + ''
      this.listQuery.adminName1 = item.value + ''
      this.handleFilter()
    },
    changeName() {
      if (this.listQuery.adminName1 === '') {
        this.listQuery.roleId = ''
        this.handleFilter()
      }
    },
    getLists() {
      this.listLoading = true
      getList(this.listQuery).then(res => {
        if (res.code === 200) {
          console.log(res)
          const list = res.data || []
          this.list = list
          this.total = res.count
          this.listLoading = false
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.getLists()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.getLists()
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getLists()
    },
    resetFilter() {
      this.listQuery.adminName = ''
      this.listQuery.adminPhone = ''
      this.listQuery.roleId = ''
      this.listQuery.page = 1
      this.getLists()
    },
    resetForm(formName) {
      this.$refs[formName].resetFields()
    },
    // 冻结账户
    onfreezeAdminUser(item, freezeStatus, str) {
      let title = ''
      let message
      if (freezeStatus === 1) {
        title = '将会冻结此账户！'
        message = '冻结成功'
      } else {
        title = '将会解封此账户！'
        message = '解封成功'
      }
      this.$confirm(title, '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        const data = {
          adminId: item.id,
          freezeStatus: freezeStatus
        }
        console.log(data)
        freezeAdminUser(data).then(res => {
          if (res.code === 200) {
            this.$message({
              type: 'success',
              message: message
            })
            if (str === 'next') {
              this.AdminUserSonList()
            } else {
              this.getLists()
            }
          } else {
            this.$message.error(res.msg)
          }
        })
      })
    },
    del(id) {
      this.$confirm('这一操作将永久删除该记录。你想继续吗?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        const data = {
          adminUserId: id
        }
        console.log(data)
        deleteAdminUser(data).then(res => {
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
    unbindingAccount(id) {
      this.$confirm('这一操作将将会解绑此账户。你想继续吗?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        const data = {
          adminId: id
        }
        console.log(data)
        unbindingAccount(data).then(res => {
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
    // 初始化密码
    editPassword(adminUserId) {
      this.$confirm('是否初始化密码?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        const data = {
          adminUserId
        }
        editPasswordAdminUser(data).then(res => {
          if (res.code === 200) {
            this.$message.success(res.msg)
            this.getLists()
          } else {
            this.$message.error(res.msg)
          }
        })
      })
    },
    findRoleAllList() {
      findRoleAllList().then(res => {
        if (res.code === 200) {
          this.restaurants = res.data
          this.roleList = res.data
        }
      })
    },
    stopF5Refresh() {
      document.onkeydown = function(e) {
        var evt = window.event || e
        var code = evt.keyCode || evt.which
        // 屏蔽F1---F12
        if (code > 111 && code < 124) {
          if (evt.preventDefault) {
            evt.preventDefault()
          } else {
            evt.keyCode = 0
            evt.returnValue = false
          }
        }
      }
      // 禁止鼠标右键菜单
      document.oncontextmenu = function(e) {
        return false
      }
      // 阻止后退的所有动作，包括 键盘、鼠标手势等产生的后退动作。
      history.pushState(null, null, window.location.href)
      window.addEventListener('popstate', function() {
        history.pushState(null, null, window.location.href)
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
.admin-table ::v-deep .el-table__row td {
  padding: 8px 0;
}
</style>
