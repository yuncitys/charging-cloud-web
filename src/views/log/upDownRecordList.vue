<template>
  <div class="app-container">
    <div class="filter-container">
      <el-select
        v-model="listQuery.networkDotId"
        class="filter-item"
        style="width: 220px; margin-right: 20px;"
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
        <el-option
          v-for="item in stationOptions"
          :key="item.id"
          :label="item.networkName"
          :value="item.id"
        />
      </el-select>
      <el-input
        v-model="listQuery.alarmCode"
        class="filter-item"
        style="width: 180px; margin-right: 20px;"
        placeholder="请输入日志编号"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter"
      />
      <el-input
        v-model="listQuery.connectorCode"
        class="filter-item"
        style="width: 180px; margin-right: 20px;"
        placeholder="请输入终端编号"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter"
      />
      <el-input
        v-model="listQuery.deviceCode"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请输入设备号"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter()"
      />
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
      <!-- 导出Excel -->
      <downExcel :query-data="listQuery" />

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
        <el-table-column prop="deviceCode" label="设备编号" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="connectorCode" label="终端编号" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="networkName" label="充电站点" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="networkAddress" label="详细地址" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="alarmCode" label="日志编号" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="alarmItem" label="日志事件" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="reason" label="故障原因" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="createTime" label="时间" align="center" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <span>{{ scope.row.createTime | formatDate }}</span>
          </template>
        </el-table-column>
        <!-- <el-table-column label="操作" align="center" width="200">
          <template slot-scope="scope">

          </template>
        </el-table-column> -->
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
