<template>
  <div class="app-container">
    <div class="filter-container">
      <StatsTimeRangeFilter
        :time-type.sync="listQuery.timeType"
        :start.sync="listQuery.startTime"
        :end.sync="listQuery.endTime"
        @change="onTimeChange"
      />
      <el-select
        v-model="listQuery.adminId"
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
      <el-button type="primary" style="margin-right: 20px ;" class="filter-item" icon="el-icon-search" @click="handleFilter">
        查询
      </el-button>

      <div class="report-header">
        <div class="title-section">
          <!-- 标题 -->
          <span class="title">分账趋势</span>
          <!-- 带有统计说明的图标提示 -->
          <el-tooltip content="报告统计口径说明" placement="top" effect="dark">
            <el-icon><i class="el-icon-question" /></el-icon>
          </el-tooltip>
        </div>
      </div>
      <div class="summary-cards">
        <div class="summary-card summary-card--service-count">
          <div class="summary-label">分账总次数(次)</div>
          <div class="summary-value summary-count">{{ formatNumber(summaryTotal.totalCount, 0) }}</div>
          <div class="summary-card-icon" />
        </div>
        <div class="summary-card summary-card--duration">
          <div class="summary-label">成功次数(次)</div>
          <div class="summary-value summary-duration">{{ formatNumber(summaryTotal.successCount, 0) }}</div>
          <div class="summary-card-icon" />
        </div>
        <div class="summary-card summary-card--electric">
          <div class="summary-label">失败次数(次)</div>
          <div class="summary-value summary-duration">{{ formatNumber(summaryTotal.failCount, 0) }}</div>
          <div class="summary-card-icon" />
        </div>
        <div class="summary-card summary-card--amount">
          <div class="summary-label">到账金额(元)</div>
          <div class="summary-value summary-money">{{ formatMoney(summaryTotal.totalAmount) }}</div>
          <div class="summary-card-icon" />
        </div>
      </div>
      <el-row class="borRadduis10" style="background:#fff;padding:16px 16px 0;margin-bottom:32px;">
        <OrderSplitLineStackedAreaChart :chart-data="lineChartData" />
      </el-row>

      <div class="report-header">
        <div class="title-section">
          <!-- 标题 -->
          <span class="title">分账明细</span>
          <!-- 带有统计说明的图标提示 -->
          <el-tooltip content="报告统计口径说明" placement="top" effect="dark">
            <el-icon><i class="el-icon-question" /></el-icon>
          </el-tooltip>
        </div>
        <!-- 靠右的导出按钮 -->
        <!-- <el-button type="primary" icon="el-icon-download" class="export-button">导出</el-button> -->
        <DownChargingOrderSplitSingle :query-data="listQuery" />
      </div>
      <el-table
        id="tableBox"
        :key="singleList.adminId"
        v-loading="listLoading1"
        :data="singleList"
        class="stats-nested-table"
        element-loading-text="拼命加载中......"
        fithighlight-current-row
        style="width: 100%;"
        align="center"
      >
        <el-table-column type="index" width="55" label="序号" align="center">
          <template slot-scope="scope"><span>{{ scope.$index+(singleQueryPage.page - 1) * singleQueryPage.limit + 1 }} </span></template>
        </el-table-column>
        <el-table-column label="统计维度" align="center">
          <el-table-column label="日期" prop="datetime" align="center" :show-overflow-tooltip="isPc" />
          <el-table-column label="分账用户" prop="adminName" align="center" :show-overflow-tooltip="isPc" />
          <el-table-column label="分账主体" prop="adminFullname" align="center" :show-overflow-tooltip="isPc" />
        </el-table-column>
        <el-table-column label="充电概况" align="center">
          <el-table-column label="分帐次数" prop="totalCount" align="center" :show-overflow-tooltip="isPc" />
          <el-table-column label="成功次数" prop="successCount" align="center" sortable :show-overflow-tooltip="isPc" />
          <el-table-column label="失败次数" prop="failCount" align="center" sortable :show-overflow-tooltip="isPc" />
          <el-table-column label="到账金额" prop="totalAmount" align="center" sortable :show-overflow-tooltip="isPc" />
        </el-table-column>
      </el-table>
      <div class="pagination-container">
        <el-pagination
          :current-page="singleQueryPage.page"
          :page-sizes="[10,20,30,50]"
          :page-size="singleQueryPage.limit"
          :total="singleTotal"
          background
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange1"
          @current-change="handleCurrentChange1"
        />
      </div>

      <div class="report-header">
        <div class="title-section">
          <!-- 标题 -->
          <span class="title">分账汇总</span>
          <!-- 带有统计说明的图标提示 -->
          <el-tooltip content="报告统计口径说明" placement="top" effect="dark">
            <el-icon><i class="el-icon-question" /></el-icon>
          </el-tooltip>
        </div>
        <!-- 靠右的导出按钮 -->
        <!-- <el-button type="primary" icon="el-icon-download" class="export-button">导出</el-button> -->
        <DownChargingOrderSplitSection :query-data="listQuery" />
      </div>
      <el-table
        id="tableBox"
        :key="sectionList.adminId"
        v-loading="listLoading2"
        :data="sectionList"
        class="stats-nested-table"
        element-loading-text="拼命加载中......"
        fithighlight-current-row
        style="width: 100%;"
        align="center"
      >
        <el-table-column type="index" width="55" label="序号" align="center">
          <template slot-scope="scope"><span>{{ scope.$index+(sectionQueryPage.page - 1) * sectionQueryPage.limit + 1 }} </span></template>
        </el-table-column>
        <el-table-column label="统计维度" align="center">
          <el-table-column label="日期" prop="datetime" align="center" :show-overflow-tooltip="isPc" />
          <el-table-column label="分账用户" prop="adminName" align="center" :show-overflow-tooltip="isPc" />
          <el-table-column label="分账主体" prop="adminFullname" align="center" :show-overflow-tooltip="isPc" />
        </el-table-column>
        <el-table-column label="充电概况" align="center">
          <el-table-column label="分帐次数" prop="totalCount" align="center" :show-overflow-tooltip="isPc" />
          <el-table-column label="成功次数" prop="successCount" align="center" sortable :show-overflow-tooltip="isPc" />
          <el-table-column label="失败次数" prop="failCount" align="center" sortable :show-overflow-tooltip="isPc" />
          <el-table-column label="到账金额" prop="totalAmount" align="center" sortable :show-overflow-tooltip="isPc" />
        </el-table-column>
      </el-table>
      <div class="pagination-container">
        <el-pagination
          :current-page="sectionQueryPage.page"
          :page-sizes="[10,20,30,50]"
          :page-size="sectionQueryPage.limit"
          :total="sectionTotal"
          background
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange2"
          @current-change="handleCurrentChange2"
        />
      </div>
    </div>
  </div>
</template>

<script>
import OrderSplitLineStackedAreaChart from './components/OrderSplitLineStackedAreaChart.vue'
import DownChargingOrderSplitSingle from './components/DownChargingOrderSplitSingle'
import DownChargingOrderSplitSection from './components/DownChargingOrderSplitSection'
import StatsTimeRangeFilter, { defaultRangeForTimeType } from './components/StatsTimeRangeFilter.vue'
import './styles/statsNestedTable.css'
import {
  findDealerList,
  chargingOrderSplitCurve,
  chargingOrderSplitSingle,
  chargingOrderSplitSection
} from '@/api/business/businessStatistics.js'
const lineChartData = {
  chargingOrderCount: [],
  chargingActualPrice: [],
  chargingUserCount: [],
  datetime: []
}
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'businessStatisticsSix',
  components: {
    OrderSplitLineStackedAreaChart,
    DownChargingOrderSplitSingle,
    DownChargingOrderSplitSection,
    StatsTimeRangeFilter
  },
  data() {
    const range = defaultRangeForTimeType(3)
    return {
      lineChartData: {
        chargingOrderCount: [],
        chargingActualPrice: [],
        chargingUserCount: [],
        datetime: []
      },
      summaryTotal: {
        totalCount: 0,
        successCount: 0,
        failCount: 0,
        totalAmount: 0
      },
      sectionTotal: 10,
      singleTotal: 10,
      listLoading1: false,
      listLoading2: false,
      singleList: [],
      sectionList: [],
      listQuery: {
        timeType: 3,
        startTime: range[0],
        endTime: range[1],
        adminId: '',
        page: 1,
        limit: 10
      },
      singleQueryPage: {
        page: 1,
        limit: 10
      },
      sectionQueryPage: {
        page: 1,
        limit: 10
      },
      dealerList: [],
      chargingStationList: []
    }
  },
  created() {
    this.getDealerList()
    this.getChargingOrderSplitCurve()
    this.getChargingOrderSplitSingle()
    this.getChargingOrderSplitSection()
  },
  methods: {
    /**
       * 根据分账汇总列表数据汇总顶部统计卡片展示的数据
       * @param {Array} list 分账汇总数据列表
       */
    updateSummaryTotalFromSectionList(list) {
      const total = {
        totalCount: 0,
        successCount: 0,
        failCount: 0,
        totalAmount: 0
      }
      if (Array.isArray(list) && list.length) {
        list.forEach(item => {
          total.totalCount += Number(item.totalCount) || 0
          total.successCount += Number(item.successCount) || 0
          total.failCount += Number(item.failCount) || 0
          total.totalAmount += Number(item.totalAmount) || 0
        })
      }
      this.summaryTotal = total
    },
    /**
       * 金额格式化，保留两位小数并添加千分位分隔
       * @param {number|string} value 原始数值
       * @returns {string}
       */
    formatMoney(value) {
      return this.formatNumber(value, 2)
    },
    /**
       * 通用数字格式化，可控制小数位并添加千分位分隔
       * @param {number|string} value 原始数值
       * @param {number} fractionDigits 小数位，默认 0
       * @returns {string}
       */
    formatNumber(value, fractionDigits = 0) {
      if (value === null || value === undefined || value === '') return '-'
      const num = Number(value)
      if (Number.isNaN(num)) return value
      const fixed = fractionDigits >= 0 ? num.toFixed(fractionDigits) : String(num)
      const parts = fixed.split('.')
      const intWithComma = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',')
      return parts[1] ? `${intWithComma}.${parts[1]}` : intWithComma
    },
    onTimeChange() {
      this.handleFilter()
    },
    getDealerList() {
      findDealerList().then(res => {
        if (res.code === 200) {
          this.dealerList = res.data
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    getChargingOrderSplitCurve() {
      const listQuery = JSON.parse(JSON.stringify(this.listQuery))
      chargingOrderSplitCurve(listQuery).then(res => {
        if (res.code === 200) {
          const chargingUserChargeCurve = res.data
          const lineChartData = {
            totalCount: [],
            totalAmount: [],
            datetime: []
          }
          if (chargingUserChargeCurve.length !== 0) {
            chargingUserChargeCurve.forEach((item, index) => {
              lineChartData.totalCount.push(item.totalCount)
              lineChartData.totalAmount.push(item.totalAmount)
              lineChartData.datetime.push(item.datetime)
            })
          }
          this.lineChartData = lineChartData

          this.$forceUpdate()
        }
      })
    },
    getChargingOrderSplitSingle() {
      this.listLoading1 = true
      this.listQuery.page = this.singleQueryPage.page
      this.listQuery.limit = this.singleQueryPage.limit
      const listQuery = JSON.parse(JSON.stringify(this.listQuery))
      chargingOrderSplitSingle(listQuery).then(res => {
        if (res.code === 200) {
          this.listLoading1 = false
          this.singleTotal = res.count
          this.singleList = res.data
          this.$forceUpdate()
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    getChargingOrderSplitSection() {
      this.listLoading2 = true
      this.listQuery.page = this.sectionQueryPage.page
      this.listQuery.limit = this.sectionQueryPage.limit
      const listQuery = JSON.parse(JSON.stringify(this.listQuery))
      chargingOrderSplitSection(listQuery).then(res => {
        if (res.code === 200) {
          this.listLoading2 = false
          this.sectionTotal = res.count
          this.sectionList = res.data
          this.updateSummaryTotalFromSectionList(res.data)
          this.$forceUpdate()
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    handleSetLineChartData(type) {
      this.lineChartData = lineChartData[type]
    },
    handleFilter() {
      this.listQuery.page = 1
      this.listQuery.limit = 10
      this.getChargingOrderSplitCurve()
      this.getChargingOrderSplitSingle()
      this.getChargingOrderSplitSection()
    },
    handleSizeChange1(val) {
      this.singleQueryPage.limit = val
      this.getChargingOrderSplitSingle()
    },
    handleCurrentChange1(val) {
      this.singleQueryPage.page = val
      this.getChargingOrderSplitSingle()
    },
    handleSizeChange2(val) {
      this.sectionQueryPage.limit = val
      this.getChargingOrderSplitSection()
    },
    handleCurrentChange2(val) {
      this.sectionQueryPage.page = val
      this.getChargingOrderSplitSection()
    }
  }
}

</script>

<style>
/* 父容器，用于布局 */
.report-header {
  display: flex;
  justify-content: space-between; /* 标题部分和按钮部分两端对齐 */
  align-items: center;
  padding: 10px;
}

/* 标题和提示图标 */
.title-section {
  display: flex;
  align-items: center;
}

.title {
  font-size: 16px;
  font-weight: bold;
  margin-right: 8px;
}

.export-button {
  background-color: #409EFF;
  color: white;
}

/* 顶部统计卡片统一样式 */
.summary-cards {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
  gap: 24px;
  margin: 12px 0 24px;
}

.summary-card {
  position: relative;
  flex: 0 0 260px;
  height: 94px;
  border-radius: 15px;
  padding: 14px 18px;
  box-shadow: 4px 4px 40px rgba(0, 0, 0, 0.05);
  color: #ffffff;
  overflow: hidden;
}

.summary-card-icon {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 80px;
  height: 80px;
  background-size: 100% 100%;
  background-repeat: no-repeat;
}

.summary-label {
  font-size: 13px;
  opacity: 0.9;
  margin-bottom: 6px;
}

.summary-value {
  font-size: 24px;
  font-weight: 700;
  line-height: 1.3;
}

.summary-card--service-count {
  background: linear-gradient(135deg, #2ecc71, #1abc9c);
}

.summary-card--amount {
  background: linear-gradient(135deg, #409EFF, #2d8cf0);
}

.summary-card--power {
  background: linear-gradient(135deg, #00c9ff, #92fe9d);
}

.summary-card--duration {
  background: linear-gradient(135deg, #a855f7, #6366f1);
}

.summary-card--electric {
  background: linear-gradient(135deg, #f97316, #fb923c);
}

.summary-card--servicefee {
  background: linear-gradient(135deg, #14b8a6, #06b6d4);
}

.summary-card--placeholder {
  background: linear-gradient(135deg, #f97373, #fb7185);
}

.summary-card--service-count .summary-card-icon {
  background-image: url(../../assets/home-panel/user-panel.png);
}

.summary-card--amount .summary-card-icon {
  background-image: url(../../assets/home-panel/trade-panel.png);
}

.summary-card--power .summary-card-icon {
  background-image: url(../../assets/home-panel/device-panel.png);
}

.summary-card--duration .summary-card-icon {
  background-image: url(../../assets/home-panel/order-panel.png);
}

.summary-card--electric .summary-card-icon {
  background-image: url(../../assets/home-panel/trade-panel.png);
}

.summary-card--servicefee .summary-card-icon {
  background-image: url(../../assets/home-panel/order-panel.png);
}

.summary-card--placeholder .summary-card-icon {
  background-image: url(../../assets/home-panel/device-panel.png);
}
</style>
