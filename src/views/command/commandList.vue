<template>
  <div class="app-container">
    <div class="filter-container">
      <el-input
        v-model="listQuery.commandName"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请输入指令名称"
        clearable
        @keyup.enter.native="handleFilter"
      />
      <el-input
        v-model="listQuery.command"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请输入指令"
        clearable
        @keyup.enter.native="handleFilter"
      />
      <el-button type="primary" style="margin-right: 20px ;" class="filter-item" icon="el-icon-search" @click="handleFilter">查询</el-button>

      <el-table
        id="tableBox"
        :key="tableKey"
        v-loading="listLoading"
        :data="list"
        element-loading-text="拼命加载中......"
        fit
        highlight-current-row
        style="width: 100%;"
        align="center"
      >
        <el-table-column label="ID" prop="commandId" align="center" />
        <el-table-column label="指令名称" prop="commandName" align="center" />
        <el-table-column prop="commandDesc" label="指令说明" align="center" :show-overflow-tooltip="true" />
        <el-table-column prop="command" label="指令标识" align="center" :show-overflow-tooltip="true" />
        <el-table-column prop="status" label="状态" align="center">
          <template slot-scope="scope">
            <el-tag :type="scope.row.status == 0 ? 'success' : 'danger'">
              {{ $dict.formatAccountStatus(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建日期" align="center">
          <template slot-scope="scope">
            <span>{{ scope.row.createTime | formatDate }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center">
          <template>
            <!-- 	<el-button size="mini" type="primary" @click='open(scope.row)'>编辑
            </el-button>
            <el-button size="mini" type="danger" @click="del(scope.row.id)">删除
            </el-button> -->
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-container">
        <el-pagination
          :current-page="listQuery.page"
          :page-sizes="[10,20,30, 50]"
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
