<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="创建时间">
          <el-date-picker
            v-model="time"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            format="yyyy-MM-dd HH:mm:ss"
            value-format="yyyy-MM-dd HH:mm:ss"
            :default-time="['00:00:00', '23:59:59']"
            style="width: 340px"
            @change="dateChange"
          />
        </el-form-item>
        <el-form-item label="任务状态">
          <el-select v-model="listQuery.status" style="width: 150px" placeholder="全部" clearable @change="handleFilter">
            <el-option v-for="item in tags" :key="item.id" :label="item.title" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table id="tableBox" :key="tableKey" v-loading="listLoading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%;">
      <el-table-column label="下载任务" min-width="220">
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.taskName || '-' }}</div>
          <div class="cell-sub">创建人：{{ scope.row.createUser || '-' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="任务状态" width="120" align="center">
        <template slot-scope="scope">
          <el-tag size="mini" :type="scope.row.status === 1 ? 'success' : 'warning'">
            {{ $dict.formatTaskExportStatus(scope.row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="下载进度" min-width="180">
        <template slot-scope="scope">
          <el-progress :text-inside="true" :stroke-width="16" :percentage="scope.row.percentage" status="success" />
        </template>
      </el-table-column>
      <el-table-column label="文件 / 耗时" width="130">
        <template slot-scope="scope">
          <div class="cell-normal">{{ (scope.row.fileSize / 1000) || 0 }} KB</div>
          <div class="cell-sub">耗时 {{ scope.row.useTime || 0 }} s</div>
        </template>
      </el-table-column>
      <el-table-column label="创建时间" width="170">
        <template slot-scope="scope">
          <span class="cell-sub">{{ scope.row.creatTime | formatDate }}</span>
        </template>
      </el-table-column>
      <el-table-column label="结束时间" width="170">
        <template slot-scope="scope">
          <span class="cell-sub">{{ scope.row.endTime | formatDate }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="100" align="right" fixed="right">
        <template slot-scope="scope">
          <div class="op-actions">
            <el-button
              v-if="btnAuthen.permsVerifAuthention(':monitor:task:download') && scope.row.status === 1"
              type="primary"
              size="mini"
              @click="handleDownload(scope.row.taskName, scope.row.result)"
            >下载</el-button>
          </div>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-download" />
          <p>暂无下载任务</p>
        </div>
      </template>
    </el-table>
    <div class="pagination-container">
      <el-pagination
        :current-page="listQuery.page"
        :page-sizes="[10, 100, 500, 1000]"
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
        status: '',
        createTimeStart: '',
        createTimeEnd: ''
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
    resetFilter() {
      this.listQuery.status = ''
      this.listQuery.createTimeStart = ''
      this.listQuery.createTimeEnd = ''
      this.time = ''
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
