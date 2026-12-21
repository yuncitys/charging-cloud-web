<template>
  <div class="app-container">
    <div class="filter-container">
      <el-select
        v-model="listQuery.businessType"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="业务类型"
        clearable
        @change="handleFilter"
      >
        <el-option v-for="item in businessType" :key="item.id" :label="item.title" :value="item.id" />
      </el-select>
      <el-select
        v-model="listQuery.operatorType"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="操作类别"
        clearable
        @change="handleFilter"
      >
        <el-option v-for="item in operatorType" :key="item.id" :label="item.title" :value="item.id" />
      </el-select>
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

      <el-button
        type="primary"
        style="margin-right: 20px ;"
        class="filter-item"
        icon="el-icon-search"
        @click="handleFilter"
      >查询</el-button>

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
        <el-table-column prop="title" label="操作功能" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="businessType" label="业务类型" align="center" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            {{ $dict.formatSysOperBusinessType(scope.row.businessType) }}
          </template>
        </el-table-column>
        <el-table-column prop="method" label="方法名称" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="requestMethod" label="请求方式" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="operatorType" label="操作类别" align="center" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            {{ $dict.formatSysOperOperatorType(scope.row.operatorType) }}
          </template>
        </el-table-column>
        <el-table-column prop="operName" label="操作人员" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="operUrl" label="请求地址" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="operIp" label="操作IP" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="operLocation" label="操作地点" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="operParam" label="请求参数" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="jsonResult" label="返回参数" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="errorMsg" label="错误消息" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="status" label="操作状态" align="center" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <el-tag :type="scope.row.status == 0 ? 'success' : 'danger'">
              {{ $dict.formatSysCommonResult(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="operTime" label="操作时间" align="center" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <span>{{ scope.row.operTime | formatDate }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="200">
          <template />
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
