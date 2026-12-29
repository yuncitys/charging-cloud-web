<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="机构名称">
          <el-input v-model.trim="listQuery.organizationName" style="width: 170px" placeholder="请输入机构名称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="管理员">
          <el-input v-model.trim="listQuery.administratorName" style="width: 150px" placeholder="请输入管理员名称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="联系方式">
          <el-input v-model.trim="listQuery.administratorPhone" style="width: 150px" placeholder="请输入联系方式" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="公司名称">
          <el-input v-model.trim="listQuery.companyName" style="width: 170px" placeholder="请输入公司名称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="信用代码">
          <el-input v-model.trim="listQuery.socialCreditCode" style="width: 190px" placeholder="请输入统一社会信用代码" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':interconnection:organization:add')" type="primary" icon="el-icon-plus" @click="addOrUpdateHandle()">添加</el-button>
        </el-form-item>
      </el-form>

      <el-table id="tableBox" :key="tableKey" v-loading="listLoading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%;">
        <el-table-column label="机构 / 公司" min-width="220">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.name || '-' }}</div>
            <div class="cell-sub">{{ scope.row.companyName || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="信用代码 / 类型" min-width="210">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.socialCreditCode || '-' }}</div>
            <div class="cell-sub">{{ $dict.formatOrgType(scope.row.orgType) }}</div>
          </template>
        </el-table-column>
        <el-table-column label="管理员 / 联系方式" min-width="180">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.manageName || '-' }}</div>
            <div class="cell-sub">{{ scope.row.contactInfo || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="创建 / 更新" width="220" prop="createTime" sortable>
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.createTime | formatDate }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>创建人</em>{{ scope.row.createUser || '-' }}</span>
              <span class="cell-meta__item"><em>更新人</em>{{ scope.row.updateUser || '-' }}</span>
              <span class="cell-meta__item"><em>更新时间</em>{{ scope.row.updateTime | formatDate }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" align="right" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':interconnection:organization:edit')"
                type="primary"
                size="mini"
                @click="addOrUpdateHandle(scope.row, false)"
              >编辑</el-button>
              <el-button type="primary" size="mini" @click="addOrUpdateHandle(scope.row, true)">详情</el-button>
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':interconnection:organization:delete')"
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
            <p>暂无互联客户</p>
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
    <organizationDialog ref="organizationForm" @getOrganizeList="getOrganizeList" /> <!-- v-if="formVisible" @refresh="refresh" -->
  </div>
</template>

<script>
import {
  getOrganizeList,
  deleteOrganize
} from '@/api/organization/organization.js'
import {
  parseTime
} from '@/utils/index'
import organizationDialog from './components/organizationDialog.vue'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'organizationList',
  components: {
    organizationDialog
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
      formVisible: false,
      page: 1,
      limit: 10,
      list: [],
      total: 10,
      listQuery: {
        page: 1,
        limit: 10,
        organizationName: '',
        administratorName: '',
        administratorPhone: '',
        companyName: '',
        socialCreditCode: ''
      },
      tableKey: 0
    }
  },
  created() {
    this.$dict.getSelector('org_type')
    this.getOrganizeList()
  },
  methods: {
    getOrganizeList() {
      this.listLoading = true
      getOrganizeList(this.listQuery).then(res => {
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
    handleDelete(id) {
      this.$confirm('这一操作将永久删除该记录。你想继续吗?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        deleteOrganize(id).then(res => {
          if (res.code === 200) {
            this.$message({
              type: 'success',
              message: res.msg
            })
            this.getOrganizeList()
          } else {
            this.$message.error(res.msg)
          }
        })
      })
    },
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.getOrganizeList()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.getOrganizeList()
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getOrganizeList()
    },
    resetFilter() {
      this.listQuery.organizationName = ''
      this.listQuery.administratorName = ''
      this.listQuery.administratorPhone = ''
      this.listQuery.companyName = ''
      this.listQuery.socialCreditCode = ''
      this.listQuery.page = 1
      this.getOrganizeList()
    },
    addOrUpdateHandle(row, isDetail) {
      this.formVisible = true
      this.$nextTick(() => {
        this.$refs.organizationForm.openDialog(row, isDetail)
      })
    },
    refresh(isrRefresh) {
      this.formVisible = false
      if (isrRefresh) this.reset()
    },
    reset() {
      this.handleFilter()
    }
  }
}
</script>
