<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="充电站">
          <el-select
            v-model="listQuery.networkDotId"
            style="width: 200px"
            filterable
            remote
            clearable
            reserve-keyword
            placeholder="请选择充电站"
            :remote-method="searchStations"
            :loading="stationLoading"
            @visible-change="onStationVisible"
            @change="handleFilter"
            @clear="handleFilter"
          >
            <el-option v-for="item in stationOptions" :key="item.id" :label="item.networkName" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="设备号">
          <el-input v-model.trim="listQuery.deviceCode" style="width: 170px" placeholder="请输入设备号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="终端编号">
          <el-input v-model.trim="listQuery.connectorCode" style="width: 150px" placeholder="请输入终端编号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="日志编号">
          <el-input v-model.trim="listQuery.alarmCode" style="width: 150px" placeholder="请输入日志编号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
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
          <!-- 导出Excel -->
          <downExcel :query-data="listQuery" />
        </el-form-item>
      </el-form>
    </div>

    <el-table id="tableBox" :key="tableKey" v-loading="listLoading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%;">
      <el-table-column label="设备 / 站点" min-width="230">
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.deviceCode || '-' }}</div>
          <div class="cell-meta">
            <span class="cell-meta__item"><em>站点</em>{{ scope.row.networkName || '-' }}</span>
            <span v-if="scope.row.networkAddress" class="cell-meta__item"><em>地址</em>{{ scope.row.networkAddress }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="终端 / 日志" min-width="170">
        <template slot-scope="scope">
          <div class="cell-normal">{{ scope.row.connectorCode || '-' }}</div>
          <div class="cell-sub">{{ scope.row.alarmCode || '-' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="事件 / 原因" min-width="260">
        <template slot-scope="scope">
          <div class="cell-normal">{{ scope.row.alarmItem || '-' }}</div>
          <div class="cell-sub">{{ scope.row.reason || '-' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="时间" width="170">
        <template slot-scope="scope">
          <span class="cell-sub">{{ scope.row.createTime | formatDate }}</span>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-document" />
          <p>暂无设备日志</p>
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
} from '@/api/upDownRecord/upDownRecordList.js'
import { getList as getNetworkDotPage } from '@/api/netWorkDot/netWorkDotList'
import {
  parseTime
} from '@/utils/index'
import downExcel from './components/downExcel.vue'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'upDownRecordList',
  components: {
    downExcel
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
        deviceCode: '',
        createTimeStart: '',
        createTimeEnd: '',
        networkDotId: null,
        alarmCode: '',
        connectorCode: ''
      },
      stationOptions: [],
      stationLoading: false,
      tableKey: 0,
      time: ''
    }
  },
  mounted() {

  },
  created() {
    this.listQuery.deviceCode = this.$route.query.deviceCode || ''
    this.getLists()

    this.isPc = !this.$common.isMobile()
  },
  methods: {
    searchStations(query) {
      this.stationLoading = true
      return getNetworkDotPage({
        page: 1,
        limit: 20,
        type: 1,
        ruleId: 2,
        networkName: (query || '').trim()
      }).then(res => {
        this.stationLoading = false
        if (res && Number(res.code) === 200) {
          this.stationOptions = Array.isArray(res.data) ? res.data : []
        }
      }).catch(() => {
        this.stationLoading = false
      })
    },
    onStationVisible(visible) {
      if (visible && !this.stationOptions.length) {
        this.searchStations('')
      }
    },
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
      this.listQuery.deviceCode = ''
      this.listQuery.connectorCode = ''
      this.listQuery.alarmCode = ''
      this.listQuery.networkDotId = null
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
      // form-urlencoded 会把 null 编成字符串 "null"，Integer 绑定失败
      if (listQuery.networkDotId == null || listQuery.networkDotId === '') {
        delete listQuery.networkDotId
      }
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
