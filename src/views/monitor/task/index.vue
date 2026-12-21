<template>
  <div class="app-container">
    <div class="filter-container">
      <el-date-picker
        v-model="time"
        type="datetimerange"
        range-separator="至"
        class="filter-item"
        style="margin-right: 20px ;"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        format="yyyy-MM-dd"
        value-format="yyyy-MM-dd HH:mm:ss"
        :default-time="['00:00:00', '23:59:59']"
        @change="dateChange"
      />
      <el-select
        v-model="listQuery.status"
        style="width: 160px;margin-right: 20px ;"
        class="filter-item"
        placeholder="任务状态"
        clearable
        @change="handleFilter"
      >
        <el-option v-for="item in tags" :key="item.id" :label="item.title" :value="item.id" />
      </el-select>
      <el-button
        type="primary"
        style="margin-right: 20px ;"
        class="filter-item"
        icon="el-icon-search"
        @click="handleFilter"
      >
        查询
      </el-button>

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
        <el-table-column type="index" width="55" label="序号" align="center">
          <template slot-scope="scope"><span>{{ scope.$index+(page - 1) * limit + 1 }} </span></template>
        </el-table-column>
        <el-table-column prop="taskName" label="下载任务" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="status" label="任务状态" align="center" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <el-tag :type="scope.row.status === 1 ? 'success' : 'warning'">
              {{ $dict.formatTaskExportStatus(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="percentage" label="下载进度" align="center" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <el-progress :text-inside="true" :stroke-width="20" :percentage="scope.row.percentage" status="success" />
          </template>
        </el-table-column>
        <el-table-column prop="fileSize" label="文件大小" align="center" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <span>{{ (scope.row.fileSize / 1000) || 0 }} KB</span>
          </template>
        </el-table-column>
        <el-table-column prop="useTime" label="耗时" align="center" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <span>{{ scope.row.useTime }} s</span>
          </template>
        </el-table-column>
        <el-table-column prop="creatTime" label="创建时间" align="center" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <span>{{ scope.row.creatTime | formatDate }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="endTime" label="结束时间" align="center" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <span>{{ scope.row.endTime | formatDate }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="createUser" label="创建用户" align="center" :show-overflow-tooltip="isPc" />

        <el-table-column label="操作" align="center" width="200">
          <template slot-scope="scope">
            <el-button
              v-if="btnAuthen.permsVerifAuthention(':monitor:task:download') && scope.row.status === 1"
              type="primary"
              size="mini"
              @click="handleDownload(scope.row.taskName,scope.row.result)"
            >下载
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-container">
        <el-pagination
          :current-page="listQuery.page"
          :page-sizes="[10,100,500, 1000]"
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
} from '@/api/task/task.js'
import {
  parseTime
} from '@/utils/index'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'taskList',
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
      total: 10,
      list: [],
      tags: [],
      listQuery: {
        page: 1,
        limit: 10,
        status: ''
      },
      tableKey: 0,
      time: ''
    }
  },
  mounted() {

  },
  created() {
    this.$dict.getTaskExportStatusOptions().then(list => {
      this.tags = (list || []).map(i => ({ id: i.value, title: i.label }))
    })
    this.getList()
    this.isPc = !this.$common.isMobile()
  },
  methods: {
    dateChange(e) {
      console.log(e)
      if (e) {
        this.listQuery.createTimeStart = e[0]
        this.listQuery.createTimeEnd = e[1]
      } else {
        this.listQuery.createTimeStart = ''
        this.listQuery.createTimeEnd = ''
      }
      this.handleFilter()
    },
    getList() {
      this.listLoading = true
      const listQuery = this.listQuery
      getList(listQuery).then(res => {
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
    handleDownload(fileName, fileUrl) {
      if (!fileUrl) {
        return
      }
      const a = document.createElement('a')
      a.href = this.Global.APIURl + fileUrl
      a.click()
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getList()
    },
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.getList()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.getList()
    },
    resetForm(formName) {
      this.$refs[formName].resetFields()
    }
  }
}
</script>

<style>

</style>
