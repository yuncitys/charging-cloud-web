<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="任务名称">
          <el-input
            v-model.trim="queryParams.jobName"
            placeholder="请输入任务名称"
            clearable
            style="width: 170px"
            @keyup.enter.native="handleQuery"
          />
        </el-form-item>
        <el-form-item label="任务组名">
          <el-select v-model="queryParams.jobGroup" placeholder="全部" clearable style="width: 140px">
            <el-option
              v-for="dict in sys_job_group"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="执行状态">
          <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 130px">
            <el-option
              v-for="dict in sys_common_status"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="时间范围">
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
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleQuery">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetQuery">重置</el-button>
          <el-button
            type="danger"
            icon="el-icon-delete"
            :disabled="multiple"
            @click="handleDelete"
          >删除</el-button>
          <el-button
            type="danger"
            icon="el-icon-delete"
            @click="handleClean"
          >清空</el-button>
          <!-- 导出Excel -->
          <downExcel :query-data="queryParams" />
        </el-form-item>
      </el-form>

      <el-table
        id="tableBox"
        v-loading="loading"
        :data="jobLogList"
        element-loading-text="加载中..."
        fit
        highlight-current-row
        style="width: 100%;"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="50" align="center" />
        <el-table-column label="任务 / 日志" min-width="220">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.jobName || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>日志</em>#{{ scope.row.jobLogId }}</span>
              <span class="cell-meta__item">
                <em>分组</em>
                <template v-if="scope.row.jobGroup === 'DEFAULT'">默认</template>
                <template v-else-if="scope.row.jobGroup === 'SYSTEM'">系统</template>
                <template v-else>{{ scope.row.jobGroup || '-' }}</template>
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="调用目标字符串" min-width="220" prop="invokeTarget" show-overflow-tooltip>
          <template slot-scope="scope">
            <span class="cell-sub">{{ scope.row.invokeTarget || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="日志信息" min-width="240" prop="jobMessage" show-overflow-tooltip>
          <template slot-scope="scope">
            <span class="cell-sub">{{ scope.row.jobMessage || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="执行状态" width="100" align="center">
          <template slot-scope="scope">
            <span class="cell-normal">
              {{ $dict.formatSysCommonResult(scope.row.status) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="执行时间" width="170">
          <template slot-scope="scope">
            <span class="cell-sub">{{ scope.row.createTime || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" align="right" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button size="mini" type="primary" @click="handleView(scope.row)">详细</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无任务日志</p>
          </div>
        </template>
      </el-table>

      <div class="pagination-container">
        <el-pagination
          :current-page="queryParams.page"
          :page-sizes="[10,20,30, 50]"
          :page-size="queryParams.limit"
          :total="total"
          background
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>

      <!-- 调度日志详细 -->
      <el-dialog title="调度日志详细" :visible.sync="open" width="700px" append-to-body>
        <el-form ref="form" :model="form" label-width="100px" size="mini">
          <el-row>
            <el-col :span="12">
              <el-form-item label="日志序号：">{{ form.jobLogId }}</el-form-item>
              <el-form-item label="任务名称：">{{ form.jobName }}</el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="任务分组：">{{ form.jobGroup }}</el-form-item>
              <el-form-item label="执行时间：">{{ form.createTime }}</el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="调用方法：">{{ form.invokeTarget }}</el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="日志信息：">{{ form.jobMessage }}</el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="执行状态：">
                <div>{{ $dict.formatSysCommonResult(form.status) }}</div>
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item v-if="form.status == 1" label="异常信息：">{{ form.exceptionInfo }}</el-form-item>
            </el-col>
          </el-row>
        </el-form>
        <div slot="footer" class="dialog-footer">
          <el-button @click="open = false">关 闭</el-button>
        </div>
      </el-dialog>
    </div>
  </div>
</template>

<script>
import { getJob } from '@/api/monitor/job'

import downExcel from './components/downJobLogExcel.vue'

import { listJobLog, delJobLog, cleanJobLog, exportExcel } from '@/api/monitor/jobLog'

import {
  getNowTime
} from '@/utils/index'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'jobLog',
  components: {
    downExcel
  },
  data() {
    return {
      // 时间查询
      time: '',
      // 排序
      page: 1,
      limit: 10,
      // 字典
      sys_job_group: [],
      sys_common_status: [],
      // 遮罩层
      loading: true,
      // 选中数组
      ids: [],
      // 非多个禁用
      multiple: true,
      // 显示搜索条件
      showSearch: true,
      // 总条数
      total: 0,
      // 调度日志表格数据
      jobLogList: [],
      // 是否显示弹出层
      open: false,
      // 日期范围
      dateRange: [],
      // 表单参数
      form: {},
      // 查询参数
      queryParams: {
        page: 1,
        limit: 10,
        jobName: '',
        jobGroup: '',
        status: '',
        createTimeStart: '',
        createTimeEnd: ''
      }
    }
  },
  created() {
    this.$dict.getSelector('sys_job_group').then(group => {
      this.sys_job_group = group
    })
    this.$dict.getSysCommonResultOptions().then(list => {
      // 任务日志 status 多为字符串 '0'/'1'
      this.sys_common_status = (list || []).map(i => ({ label: i.label, value: String(i.value) }))
    })
    // const jobId = this.$route.params && this.$route.params.jobId;
    const jobId = this.$route.query.jobId
    if (jobId !== undefined && jobId !== 0 && jobId !== '0' && jobId !== '') {
      getJob(jobId).then(response => {
        this.queryParams.jobName = response.data.jobName
        this.queryParams.jobGroup = response.data.jobGroup
        this.getList()
      })
    } else {
      this.getList()
    }
  },
  methods: {
    // 日期查询参数
    dateChange(e) {
      if (e) {
        this.queryParams.createTimeStart = e[0]
        this.queryParams.createTimeEnd = e[1]
      } else {
        this.queryParams.createTimeStart = ''
        this.queryParams.createTimeEnd = ''
      }
      this.getList()
    },
    /** 查询调度日志列表 */
    getList() {
      this.loading = true
      listJobLog(this.queryParams).then(response => {
        this.jobLogList = response.data
        this.total = response.count
        this.loading = false
      }
      )
    },
    // 返回按钮
    handleClose() {
      const obj = { path: '/monitor/job' }
      this.$tab.closeOpenPage(obj)
    },
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.page = 1
      this.getList()
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.dateRange = []
      this.time = ''
      this.queryParams = {
        page: 1,
        limit: 10,
        jobName: '',
        jobGroup: '',
        status: '',
        createTimeStart: '',
        createTimeEnd: ''
      }
      this.handleQuery()
    },
    // 多选框选中数据
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.jobLogId)
      this.multiple = !selection.length
    },
    /** 详细按钮操作 */
    handleView(row) {
      this.open = true
      this.form = row
    },
    /** 删除按钮操作 */
    handleDelete(row) {
      const jobLogIds = this.ids
      this.$confirm('是否确认删除调度日志编号为"' + jobLogIds + '"的数据项？', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(function() {
        return delJobLog(jobLogIds)
      }).then(() => {
        this.getList()
        this.$message.success('删除成功')
      }).catch(() => {})
    },
    /** 清空按钮操作 */
    handleClean() {
      this.$confirm('是否确认清空所有调度日志数据项？', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(function() {
        return cleanJobLog()
      }).then(() => {
        this.getList()
        this.$message.success('清空成功')
      }).catch(() => {})
    },
    /** 导出按钮操作 */
    handleExport() {
      exportExcel(this.queryParams).then(res => {
        const blob = res
        const objectUrl = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = objectUrl
        const time = getNowTime()
        a.download = `定时任务日志列表${time}.xlsx`
        a.click()
        this.downloadLoading = false
      })
      // this.download('schedule/job/log/export', {
      //   ...this.queryParams
      // }, `log_${new Date().getTime()}.xlsx`)
    },
    // 分页
    handleSizeChange(val) {
      this.queryParams.limit = val
      this.getList()
    },
    handleCurrentChange(val) {
      this.queryParams.page = val
      this.getList()
    }
  }
}
</script>
