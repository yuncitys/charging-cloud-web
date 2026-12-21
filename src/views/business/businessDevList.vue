<template>
  <div id="page">
    <el-form label-position="left" label-width="80px" :inline="true">
      <el-form-item :label="''">
        <el-input
          v-model="listQuery.deviceCode"
          placeholder="请输入设备号"
          class="filter-item"
          clearable
          @keyup.enter.native="handleFilter"
          @clear="handleFilter()"
        />
      </el-form-item>
      <!-- <el-autocomplete style="width: 200px;margin-right: 20px ;" class="filter-item" v-model="listQuery.adminName"
        :fetch-suggestions="querySearch" placeholder="请选择代理商" @select="handleSelect" clearable :debounce='0'
        @change="changeName" @clear="handleFilter()">
      </el-autocomplete> -->
      <el-select
        v-model="listQuery.dealerId"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        filterable
        clearable
        placeholder="请选择代理商"
        @change="handleFilter()"
      >
        <el-option
          v-for="item in dealerList"
          :key="item.id"
          :label="item.adminFullname"
          :value="item.id"
        />
      </el-select>
      <el-form-item>
        <el-button type="primary" style="margin-right: 20px ;" class="filter-item" icon="el-icon-search" @click="handleFilter">
          查询
        </el-button>
      </el-form-item>
    </el-form>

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
      <el-table-column prop="deviceCode" label="设备号" align="center" :show-overflow-tooltip="isPc" />
      <el-table-column prop="deviceName" label="设备名称" align="center" :show-overflow-tooltip="isPc" />
      <el-table-column prop="networkName" label="站点名称" align="center" :show-overflow-tooltip="isPc" />
      <el-table-column prop="networkAddress" label="站点地址" align="center" :show-overflow-tooltip="isPc" />
      <el-table-column prop="orderCount" label="订单总数" align="center" sortable :show-overflow-tooltip="isPc" />
      <el-table-column prop="totalDuration" label="充电时长" align="center" sortable :show-overflow-tooltip="isPc" />
      <el-table-column prop="totalPower" label="使用电量" align="center" sortable :show-overflow-tooltip="isPc" />
      <el-table-column prop="totalElectricityPrice" label="电费" align="center" sortable :show-overflow-tooltip="isPc" />
      <el-table-column prop="totalServicePrice" label="服务费" align="center" sortable :show-overflow-tooltip="isPc" />
      <el-table-column prop="countCashByCard" label="刷卡收入" align="center" sortable :show-overflow-tooltip="isPc" />
      <el-table-column prop="countCashByScan" label="扫码收入" align="center" sortable :show-overflow-tooltip="isPc" />
      <el-table-column prop="adminId" label="代理商" align="center" :show-overflow-tooltip="isPc">
        <template slot-scope="scope">
          <div v-if="scope.row.adminId">
            <deviceAdmin :row_data="scope.row" />
          </div>
        </template>
      </el-table-column>
    </el-table>
    <div class="pagination-container">
      <el-pagination
        :current-page="listQuery.page"
        :page-sizes="[10,20,30, 50]"
        :page-size="limit"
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
  findDealerList,
  findReportsAndStatisticsByDevice
} from '@/api/business/businessStatistics.js'
import {
  parseTime
} from '@/utils/index'
import deviceAdmin from '../device/components/deviceAdmin.vue'
export default {
  name: 'BusinessDevList',
  components: {
    deviceAdmin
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
      listLoading: false,
      page: 1,
      limit: 10,
      list: [],
      total: 10,
      listQuery: {
        page: 1,
        limit: 10,
        dealerId: '',
        deviceCode: '',
        allocationStatus: 1,
        chargingStationIds: '',
        createTimeStart: '',
        createTimeEnd: ''
      },
      dealerList: [],
      tableKey: 0
    }
  },
  created() {
    this.findDealerList()
    this.getLists()
  },
  methods: {
    // 查询搜索代理商
    // querySearch(queryString, cb) {
    // 	var restaurants = this.restaurants;
    // 	let restaurantsText = restaurants.map((item) => {
    // 		let value = item.adminName + "(" + item.adminFullname + ")"
    // 		let dealerId = item.id
    // 		return {
    // 			value,
    // 			dealerId
    // 		}
    // 	})
    // 	var results = queryString ? restaurantsText.filter(this.createFilter(queryString)) : restaurantsText;
    // 	// 调用 callback 返回建议列表的数据
    // 	cb(results);
    // },
    // createFilter(queryString) {
    // 	return (restaurant) => {
    // 		return (restaurant.value.toLowerCase().includes(queryString.toLowerCase()))
    // 	};
    // },
    // 选择代理商
    // handleSelect(item) {
    // 	console.log(item);
    // 	this.listQuery.dealerId = item.dealerId + ''
    // 	this.listQuery.adminName = item.value + ''
    // 	this.handleFilter()
    // },
    // 清除已选择代理商
    // changeName() {
    // 	if (this.listQuery.adminName == '') {
    // 		this.listQuery.dealerId = ''
    // 	}
    // },
    findDealerList() {
      findDealerList().then(res => {
        if (res.code === 200) {
          this.dealerList = res.data
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    getLists() {
      this.listLoading = true
      findReportsAndStatisticsByDevice(this.listQuery).then(res => {
        if (res.code === 200) {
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
    handleFilter() {
      this.listQuery.page = 1
      this.getLists()
    },
    resetForm(formName) {
      this.$refs[formName].resetFields()
    }
  }
}
</script>

<style scoped="scoped">
  #page {
    margin-top: 30px;
    margin-left: 20px;
  }
</style>
