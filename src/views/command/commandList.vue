<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="指令名称">
          <el-input v-model.trim="listQuery.commandName" style="width: 170px" placeholder="请输入指令名称" clearable @keyup.enter.native="handleFilter" />
        </el-form-item>
        <el-form-item label="指令标识">
          <el-input v-model.trim="listQuery.command" style="width: 170px" placeholder="请输入指令" clearable @keyup.enter.native="handleFilter" />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table id="tableBox" :key="tableKey" v-loading="listLoading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%;">
      <el-table-column label="指令 / 标识" min-width="220">
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.commandName || '-' }}</div>
          <div class="cell-meta">
            <span class="cell-meta__item"><em>ID</em>{{ scope.row.commandId || '-' }}</span>
            <span class="cell-meta__item"><em>指令</em>{{ scope.row.command || '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="commandDesc" label="指令说明" min-width="260" show-overflow-tooltip />
      <el-table-column label="状态" width="110" align="center">
        <template slot-scope="scope">
          <span class="cell-normal">
            {{ $dict.formatAccountStatus(scope.row.status) }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="创建日期" width="170">
        <template slot-scope="scope">
          <span class="cell-sub">{{ scope.row.createTime | formatDate }}</span>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-document" />
          <p>暂无设备指令</p>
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
</template>

<script>
import {
  getList
} from '@/api/command/commandList.js'
import { parseTime } from '@/utils/index'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'commandList',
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
      tableKey: 0,
      page: 1,
      limit: 10,
      total: 10,
      list: [],
      value1: '',
      value2: '',
      disabled: true,
      sels: [],
      listQuery: {
        commandName: '',
        command: '',
        page: 1,
        limit: 10
      },
      tags: [],
      dialogTableVisible: false,
      editData: {
        status: ''
      },
      ids: ''
    }
  },
  created() {
    this.$dict.getAccountStatusOptions().then(list => {
      this.tags = (list || []).map(i => ({ id: i.value, title: i.label }))
    })
    this.getLists()
  },
  methods: {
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
      this.listQuery.commandName = ''
      this.listQuery.command = ''
      this.listQuery.page = 1
      this.getLists()
    },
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
    }
  }

}
</script>

<style scoped="scoped">

</style>
