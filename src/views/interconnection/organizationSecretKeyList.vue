<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="互联客户">
          <el-input v-model.trim="listQuery.organizationName" style="width: 180px" placeholder="请输入互联客户名称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="运营商名称">
          <el-input v-model.trim="listQuery.operatorName" style="width: 180px" placeholder="请输入运营商名称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':interconnection:secretKey:add')" type="primary" icon="el-icon-plus" @click="addOrUpdateHandle()">添加</el-button>
        </el-form-item>
      </el-form>

      <el-table id="tableBox" :key="tableKey" v-loading="listLoading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%;">
        <el-table-column label="互联机构 / 运营商" min-width="230">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.organizationName || '-' }}</div>
            <div class="cell-sub">{{ scope.row.operatorName || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="创建 / 更新" width="210">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.createTime | formatDate }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>创建人</em>{{ scope.row.createUser || '-' }}</span>
              <span class="cell-meta__item"><em>更新时间</em>{{ scope.row.updateTime | formatDate }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="更新用户" width="120">
          <template slot-scope="scope">
            <span class="cell-sub">{{ scope.row.updateUser || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="300" align="right" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':interconnection:organization:saveAvailableStation')"
                type="primary"
                size="mini"
                @click="chareStationPushHandle(scope.row)"
              >站点推送</el-button>
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':interconnection:secretKey:edit')"
                type="primary"
                size="mini"
                @click="addOrUpdateHandle(scope.row, false)"
              >编辑</el-button>
              <el-button type="primary" size="mini" @click="addOrUpdateHandle(scope.row, true)">详情</el-button>
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':interconnection:secretKey:delete')"
                type="danger"
                size="mini"
                @click="handleDelete(scope.row.id)"
              >删除</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无互联推送</p>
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
    <organizationSecretKeyDialog ref="organizationSecretKeyDialog" @getOrganizeSecretKeyList="getOrganizeSecretKeyList" />
    <chargeStationPushDialog ref="chageStationPushDialog" />
  </div>
</template>

<script>
import {
  getOrganizeSecretKeyList,
  deleteOrganizeSecretKey
} from '@/api/organization/organization.js'
import {
  parseTime
} from '@/utils/index'
import organizationSecretKeyDialog from './components/organizationSecretKeyDialog.vue'
import chargeStationPushDialog from './components/chargeStationPushDialog.vue'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'organizationSecretKeyList',
  components: {
    organizationSecretKeyDialog,
    chargeStationPushDialog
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
        organizationName: '',
        operatorName: ''
      },
      tableKey: 0
    }
  },
  created() {
    this.getOrganizeSecretKeyList()
  },
  methods: {
    getOrganizeSecretKeyList() {
      this.listLoading = true
      getOrganizeSecretKeyList(this.listQuery).then(res => {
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
    chareStationPushHandle(row) {
      this.$nextTick(() => {
        this.$refs.chageStationPushDialog.openDialog(row)
      })
    },
    handleDelete(id) {
      this.$confirm('这一操作将永久删除该记录。你想继续吗?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        deleteOrganizeSecretKey(id).then(res => {
          if (res.code === 200) {
            this.$message({
              type: 'success',
              message: res.msg
            })
            this.getOrganizeSecretKeyList()
          } else {
            this.$message.error(res.msg)
          }
        })
      })
    },
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.getOrganizeSecretKeyList()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.getOrganizeSecretKeyList()
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getOrganizeSecretKeyList()
    },
    resetFilter() {
      this.listQuery.organizationName = ''
      this.listQuery.operatorName = ''
      this.listQuery.page = 1
      this.getOrganizeSecretKeyList()
    },
    addOrUpdateHandle(row, isDetail) {
      this.$nextTick(() => {
        this.$refs.organizationSecretKeyDialog.openDialog(row, isDetail)
      })
    },
    refresh(isrRefresh) {
      if (isrRefresh) this.reset()
    },
    reset() {
      this.handleFilter()
    }
  }
}
</script>
