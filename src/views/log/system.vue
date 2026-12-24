<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="业务类型">
          <el-select v-model="listQuery.businessType" placeholder="全部" clearable style="width: 150px" @change="handleFilter">
            <el-option v-for="item in businessType" :key="item.id" :label="item.title" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="操作类别">
          <el-select v-model="listQuery.operatorType" placeholder="全部" clearable style="width: 140px" @change="handleFilter">
            <el-option v-for="item in operatorType" :key="item.id" :label="item.title" :value="item.id" />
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
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table id="tableBox" :key="tableKey" v-loading="listLoading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%;">
      <el-table-column label="操作功能 / 方法" min-width="220">
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.title || '-' }}</div>
          <div class="cell-meta">
            <span class="cell-meta__item"><em>方法</em>{{ scope.row.method || '-' }}</span>
            <span v-if="scope.row.requestMethod" class="cell-meta__item"><em>请求方式</em>{{ scope.row.requestMethod }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="业务 / 类别" min-width="180">
        <template slot-scope="scope">
          <div class="cell-normal">{{ $dict.formatSysOperBusinessType(scope.row.businessType) }}</div>
          <div class="cell-sub">{{ $dict.formatSysOperOperatorType(scope.row.operatorType) }}</div>
        </template>
      </el-table-column>
      <el-table-column label="操作人员 / IP" min-width="180">
        <template slot-scope="scope">
          <div class="cell-normal">{{ scope.row.operName || '-' }}</div>
          <div class="cell-meta">
            <span class="cell-meta__item"><em>IP</em>{{ scope.row.operIp || '-' }}</span>
            <span v-if="scope.row.operLocation" class="cell-meta__item"><em>地点</em>{{ scope.row.operLocation }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="operUrl" label="请求地址" min-width="190" show-overflow-tooltip>
        <template slot-scope="scope"><span class="cell-sub">{{ scope.row.operUrl || '-' }}</span></template>
      </el-table-column>
      <el-table-column prop="operParam" label="请求参数" min-width="180" show-overflow-tooltip>
        <template slot-scope="scope"><span class="cell-sub">{{ scope.row.operParam || '-' }}</span></template>
      </el-table-column>
      <el-table-column prop="jsonResult" label="返回参数" min-width="180" show-overflow-tooltip>
        <template slot-scope="scope"><span class="cell-sub">{{ scope.row.jsonResult || '-' }}</span></template>
      </el-table-column>
      <el-table-column prop="errorMsg" label="错误消息" min-width="150" show-overflow-tooltip>
        <template slot-scope="scope">
          <span :class="['cell-sub', scope.row.errorMsg ? 'text-danger' : '']">{{ scope.row.errorMsg || '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100" align="center">
        <template slot-scope="scope">
          <span class="cell-normal">
            {{ $dict.formatSysCommonResult(scope.row.status) }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="操作时间" width="170">
        <template slot-scope="scope">
          <span class="cell-sub">{{ scope.row.operTime | formatDate }}</span>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-document" />
          <p>暂无系统日志</p>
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
  page
} from '@/api/log/system.js'
import {
  parseTime
} from '@/utils/index'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing, vue/multi-word-component-names -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'system',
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
      businessType: [],
      operatorType: [],
      listQuery: {
        page: 1,
        limit: 10,
        businessType: '',
        operatorType: '',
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
    this.$dict.getSysOperBusinessTypeOptions().then(list => {
      this.businessType = (list || []).map(i => ({ id: i.value, title: i.label }))
    })
    this.$dict.getSysOperOperatorTypeOptions().then(list => {
      this.operatorType = (list || []).map(i => ({ id: i.value, title: i.label }))
    })
    this.getLists()
    this.isPc = !this.$common.isMobile()
  },
  methods: {
    dateChange(e) {
      if (e) {
        this.listQuery.createTimeStart = e[0]
        this.listQuery.createTimeEnd = e[1]
      } else {
        this.listQuery.createTimeStart = ''
        this.listQuery.createTimeEnd = ''
      }
      this.handleFilter()
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getLists()
    },
    resetFilter() {
      this.listQuery.businessType = ''
      this.listQuery.operatorType = ''
      this.listQuery.createTimeStart = ''
      this.listQuery.createTimeEnd = ''
      this.time = ''
      this.listQuery.page = 1
      this.getLists()
    },
    getLists() {
      this.listLoading = true
      const listQuery = JSON.parse(JSON.stringify(this.listQuery))
      if (listQuery.createTimeStart == null) {
        listQuery.createTimeStart = ''
      }
      if (listQuery.createTimeEnd == null) {
        listQuery.createTimeEnd = ''
      }
      page(listQuery).then(res => {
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
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.getLists()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.getLists()
    },
    resetForm(formName) {
      this.$refs[formName].resetFields()
    }
  }
}
</script>

<style>

</style>
