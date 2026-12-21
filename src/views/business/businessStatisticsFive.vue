<template>
  <div class="app-container">
    <div class="filter-container">
      <StatsTimeRangeFilter
        :time-type.sync="listQuery.timeType"
        :start.sync="listQuery.startTime"
        :end.sync="listQuery.endTime"
        @change="onTimeChange"
      />
      <el-input
        v-model="listQuery.userCode"
        style="width: 200px; margin-right: 20px ;"
        placeholder="请输入用户编号"
        class="filter-item"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter()"
      />
      <el-input
        v-model="listQuery.phoneNumber"
        style="width: 200px; margin-right: 20px ;"
        placeholder="请输入用户手机号"
        class="filter-item"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter()"
      />
      <el-button type="primary" style="margin-right: 20px ;" class="filter-item" icon="el-icon-search" @click="handleFilter">
        查询
      </el-button>

      <div class="report-header">
        <div class="title-section">
          <!-- 标题 -->
          <span class="title">交易趋势</span>
          <!-- 带有统计说明的图标提示 -->
          <el-tooltip content="报告统计口径说明" placement="top" effect="dark">
            <el-icon><i class="el-icon-question" /></el-icon>
          </el-tooltip>
        </div>
      </div>
      <div class="summary-cards">
        <div class="summary-card summary-card--service-count">
          <div class="summary-label">总服务次数(次)</div>
          <div class="summary-value summary-count">{{ formatNumber(summaryTotal.totalChargeNumber, 0) }}</div>
          <div class="summary-card-icon" />
        </div>
        <div class="summary-card summary-card--amount">
          <div class="summary-label">总消费金额(元)</div>
          <div class="summary-value summary-money">{{ formatMoney(summaryTotal.actualPrice) }}</div>
          <div class="summary-card-icon" />
        </div>
        <div class="summary-card summary-card--reality-pay">
          <div class="summary-label">实收金额(元)</div>
          <div class="summary-value summary-money">{{ formatMoney(summaryTotal.realityPayMoney) }}</div>
          <div class="summary-card-icon" />
        </div>
        <div class="summary-card summary-card--power">
          <div class="summary-label">总使用电量(度)</div>
          <div class="summary-value summary-energy">{{ formatNumber(summaryTotal.totalPower, 4) }}</div>
          <div class="summary-card-icon" />
        </div>
        <div class="summary-card summary-card--duration">
          <div class="summary-label">总充电时长(分)</div>
          <div class="summary-value summary-duration">{{ formatNumber(summaryTotal.totalChargeDurations, 0) }}</div>
          <div class="summary-card-icon" />
        </div>
        <div class="summary-card summary-card--electric">
          <div class="summary-label">总电费(元)</div>
          <div class="summary-value summary-money">{{ formatNumber(summaryTotal.electricityPrice, 4) }}</div>
          <div class="summary-card-icon" />
        </div>
        <div class="summary-card summary-card--servicefee">
          <div class="summary-label">总服务费(元)</div>
          <div class="summary-value summary-money">{{ formatNumber(summaryTotal.servicePrice, 4) }}</div>
          <div class="summary-card-icon" />
        </div>
        <div class="summary-card summary-card--placeholder">
          <div class="summary-label">总占桩费(元)</div>
          <div class="summary-value summary-money">{{ formatMoney(summaryTotal.placeholderPrice) }}</div>
          <div class="summary-card-icon" />
        </div>
      </div>
      <el-row class="borRadduis10" style="background:#fff;padding:16px 16px 0;margin-bottom:32px;">
        <user-charging-line-stacked-area-chart :chart-data="lineChartData" />
      </el-row>

      <div class="report-header">
        <div class="title-section">
          <!-- 标题 -->
          <span class="title">充电明细</span>
          <!-- 带有统计说明的图标提示 -->
          <el-tooltip content="报告统计口径说明" placement="top" effect="dark">
            <el-icon><i class="el-icon-question" /></el-icon>
          </el-tooltip>
        </div>
        <!-- 靠右的导出按钮 -->
        <!-- <el-button type="primary" icon="el-icon-download" class="export-button">导出</el-button> -->
        <DownChargingUserChargeSingle :query-data="listQuery" />
      </div>
      <el-table
        id="tableBox"
        :key="chargingUserChargingSingleList.userCode"
        v-loading="listLoading1"
        :data="chargingUserChargingSingleList"
        class="stats-nested-table"
        element-loading-text="拼命加载中......"
        fithighlight-current-row
        style="width: 100%;"
        align="center"
      >
        <el-table-column type="index" width="55" label="序号" align="center">
          <template slot-scope="scope"><span>{{ scope.$index+(listQuery.page - 1) * listQuery.limit + 1 }} </span></template>
        </el-table-column>
        <el-table-column label="统计维度" align="center">
          <el-table-column label="日期" prop="datetime" align="center" :show-overflow-tooltip="isPc" />
          <el-table-column label="用户编号" prop="userCode" align="center" :show-overflow-tooltip="isPc" />
          <el-table-column label="用户名称" prop="userName" align="center" :show-overflow-tooltip="isPc" />
          <el-table-column prop="phoneNumber" align="center" :show-overflow-tooltip="isPc">
            <template slot="header">
              <span>用户手机</span>
              <i
                :class="['el-icon-view', 'phone-eye-icon', phoneMaskEnabled ? 'is-masked' : 'is-unmasked']"
                @click.stop="togglePhoneMask"
              />
            </template>
            <template slot-scope="scope">
              <span>{{ displayPhone(scope.row.phoneNumber) }}</span>
            </template>
          </el-table-column>
        </el-table-column>
        <el-table-column label="充电概况" align="center">
          <el-table-column label="服务次数(次)" prop="chargingCount" align="center" sortable :show-overflow-tooltip="isPc">
            <template slot-scope="scope">
              <span>{{ formatNumber(scope.row.chargingCount, 0) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="使用电量(次)" prop="chargingPowerCount" align="center" sortable :show-overflow-tooltip="isPc">
            <template slot-scope="scope">
              <span>{{ formatNumber(scope.row.chargingPowerCount, 4) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="充电时长(分)" prop="actualDuration" align="center" sortable :show-overflow-tooltip="isPc">
            <template slot-scope="scope">
              <span>{{ formatNumber(scope.row.actualDuration, 0) }}</span>
            </template>
          </el-table-column>
        </el-table-column>
        <el-table-column label="原价费用" align="center">
          <el-table-column label="消费金额(元)" prop="actualPrice" align="center" sortable :show-overflow-tooltip="isPc">
            <template slot-scope="scope">
              <span>{{ formatMoney(scope.row.actualPrice) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="电费(元)" prop="electricityPrice" align="center" sortable :show-overflow-tooltip="isPc">
            <template slot-scope="scope">
              <span>{{ formatNumber(scope.row.electricityPrice, 4) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="服务费(元)" prop="servicePrice" align="center" sortable :show-overflow-tooltip="isPc">
            <template slot-scope="scope">
              <span>{{ formatNumber(scope.row.servicePrice, 4) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="占桩费(元)" prop="placeholderPrice" align="center" sortable :show-overflow-tooltip="isPc">
            <template slot-scope="scope">
              <span>{{ formatMoney(scope.row.placeholderPrice) }}</span>
            </template>
          </el-table-column>
        </el-table-column>
      </el-table>
      <div class="pagination-container">
        <el-pagination
          :current-page="listQuery.page"
          :page-sizes="[10,20,30,50]"
          :page-size="listQuery.limit"
          :total="chargingUserChargingSingleTotal"
          background
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange1"
          @current-change="handleCurrentChange1"
        />
      </div>

      <div class="report-header">
        <div class="title-section">
          <!-- 标题 -->
          <span class="title">充电汇总</span>
          <!-- 带有统计说明的图标提示 -->
          <el-tooltip content="报告统计口径说明" placement="top" effect="dark">
            <el-icon><i class="el-icon-question" /></el-icon>
          </el-tooltip>
        </div>
        <!-- 靠右的导出按钮 -->
        <!-- <el-button type="primary" icon="el-icon-download" class="export-button">导出</el-button> -->
        <DownChargingUserChargeSection :query-data="listQuery" />
      </div>
      <el-table
        id="tableBox"
        :key="chargingUserChargingSectionList.userCode"
        v-loading="listLoading2"
        :data="chargingUserChargingSectionList"
        class="stats-nested-table"
        element-loading-text="拼命加载中......"
        fithighlight-current-row
        style="width: 100%;"
        align="center"
      >
        <el-table-column type="index" width="55" label="序号" align="center">
          <template slot-scope="scope"><span>{{ scope.$index+(listQuery.page - 1) * listQuery.limit + 1 }} </span></template>
        </el-table-column>
        <el-table-column label="统计维度" align="center">
          <el-table-column label="日期" prop="datetime" align="center" :show-overflow-tooltip="isPc" />
          <el-table-column label="用户编号" prop="userCode" align="center" :show-overflow-tooltip="isPc" />
          <el-table-column label="用户名称" prop="userName" align="center" :show-overflow-tooltip="isPc" />
          <el-table-column prop="phoneNumber" align="center" :show-overflow-tooltip="isPc">
            <template slot="header">
              <span>用户手机</span>
              <i
                :class="['el-icon-view', 'phone-eye-icon', phoneMaskEnabled ? 'is-masked' : 'is-unmasked']"
                @click.stop="togglePhoneMask"
              />
            </template>
            <template slot-scope="scope">
              <span>{{ displayPhone(scope.row.phoneNumber) }}</span>
            </template>
          </el-table-column>
        </el-table-column>
        <el-table-column label="充电概况" align="center">
          <el-table-column label="服务次数(次)" prop="chargingCount" align="center" sortable :show-overflow-tooltip="isPc">
            <template slot-scope="scope">
              <span>{{ formatNumber(scope.row.chargingCount, 0) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="使用电量(次)" prop="chargingPowerCount" align="center" sortable :show-overflow-tooltip="isPc">
            <template slot-scope="scope">
              <span>{{ formatNumber(scope.row.chargingPowerCount, 4) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="充电时长(分)" prop="actualDuration" align="center" sortable :show-overflow-tooltip="isPc">
            <template slot-scope="scope">
              <span>{{ formatNumber(scope.row.actualDuration, 0) }}</span>
            </template>
          </el-table-column>
        </el-table-column>
        <el-table-column label="原价费用" align="center">
          <el-table-column label="消费金额(元)" prop="actualPrice" align="center" sortable :show-overflow-tooltip="isPc">
            <template slot-scope="scope">
              <span>{{ formatMoney(scope.row.actualPrice) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="电费(元)" prop="electricityPrice" align="center" sortable :show-overflow-tooltip="isPc">
            <template slot-scope="scope">
              <span>{{ formatNumber(scope.row.electricityPrice, 4) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="服务费(元)" prop="servicePrice" align="center" sortable :show-overflow-tooltip="isPc">
            <template slot-scope="scope">
              <span>{{ formatNumber(scope.row.servicePrice, 4) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="占桩费(元)" prop="placeholderPrice" align="center" sortable :show-overflow-tooltip="isPc">
            <template slot-scope="scope">
              <span>{{ formatMoney(scope.row.placeholderPrice) }}</span>
            </template>
          </el-table-column>
        </el-table-column>
      </el-table>
      <div class="pagination-container">
        <el-pagination
          :current-page="listQuery.page"
          :page-sizes="[10,20,30,50]"
          :page-size="listQuery.limit"
          :total="chargingUserChargingSectionTotal"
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
import UserChargingLineStackedAreaChart from './components/UserChargingLineStackedAreaChart.vue'
import DownChargingUserChargeSingle from './components/DownChargingUserChargeSingle'
import DownChargingUserChargeSection from './components/DownChargingUserChargeSection'
import StatsTimeRangeFilter, { defaultRangeForTimeType } from './components/StatsTimeRangeFilter.vue'
import './styles/statsNestedTable.css'
import {
  chargingUserChargeCurve,
  chargingUserChargeSingle,
  chargingUserChargeSection,
  chargingUserChargeSectionSummary
} from '@/api/business/businessStatistics.js'
const lineChartData = {
  chargingOrderCount: [],
  chargingActualPrice: [],
  chargingUserCount: [],
  datetime: []
}
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'businessStatisticsFive',
  components: {
    UserChargingLineStackedAreaChart,
    DownChargingUserChargeSingle,
    DownChargingUserChargeSection,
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
        actualPrice: 0,
        realityPayMoney: 0,
        electricityPrice: 0,
        servicePrice: 0,
        totalPower: 0,
        totalChargeNumber: 0,
        totalChargeDurations: 0,
        placeholderPrice: 0
      },
      phoneMaskEnabled: true,
      chargingUserChargingSectionTotal: 10,
      chargingUserChargingSingleTotal: 10,
      listLoading1: false,
      listLoading2: false,
      chargingUserChargingSingleList: [],
      chargingUserChargingSectionList: [],
      listQuery: {
        timeType: 3,
        startTime: range[0],
        endTime: range[1],
        userCode: '',
        phoneNumber: '',
        page: 1,
        limit: 20
      },
      chargingStationList: []
    }
  },
  created() {
    this.getChargingUserChargeCurve()
    this.getChargingUserChargeSingle()
    this.getChargingUserChargeSection()
    this.getChargingUserChargeSectionSummary()
  },
  methods: {
    getChargingUserChargeSectionSummary() {
      const listQuery = JSON.parse(JSON.stringify(this.listQuery))
      chargingUserChargeSectionSummary(listQuery).then(res => {
        if (res.code === 200 && res.data) {
          this.summaryTotal = {
            actualPrice: Number(res.data.actualPrice) || 0,
            realityPayMoney: Number(res.data.realityPayMoney) || 0,
            electricityPrice: Number(res.data.electricityPrice) || 0,
            servicePrice: Number(res.data.servicePrice) || 0,
            totalPower: Number(res.data.totalPower) || 0,
            totalChargeNumber: Number(res.data.totalChargeNumber) || 0,
            totalChargeDurations: Number(res.data.totalChargeDurations) || 0,
            placeholderPrice: 0
          }
        } else {
          this.$message.error(res.msg || '合计统计失败')
          this.summaryTotal = {
            actualPrice: 0,
            realityPayMoney: 0,
            electricityPrice: 0,
            servicePrice: 0,
            totalPower: 0,
            totalChargeNumber: 0,
            totalChargeDurations: 0,
            placeholderPrice: 0
          }
        }
      }).catch(() => {
        this.$message.error('合计统计失败')
        this.summaryTotal = {
          actualPrice: 0,
          realityPayMoney: 0,
          electricityPrice: 0,
          servicePrice: 0,
          totalPower: 0,
          totalChargeNumber: 0,
          totalChargeDurations: 0,
          placeholderPrice: 0
        }
      })
    },
    formatPhone(value) {
      if (!value) return ''
      const str = String(value)
      if (str.length < 7) return str
      return str.slice(0, 3) + '****' + str.slice(-4)
    },
    displayPhone(value) {
      if (!value) return ''
      return this.phoneMaskEnabled ? this.formatPhone(value) : String(value)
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
    togglePhoneMask() {
      this.phoneMaskEnabled = !this.phoneMaskEnabled
    },
    onTimeChange() {
      this.handleFilter()
    },
    getChargingUserChargeCurve() {
      const listQuery = JSON.parse(JSON.stringify(this.listQuery))
      chargingUserChargeCurve(listQuery).then(res => {
        if (res.code === 200) {
          const chargingUserChargeCurve = res.data
          const lineChartData = {
            chargingOrderCount: [],
            chargingActualPrice: [],
            chargingUserCount: [],
            datetime: []
          }
          if (chargingUserChargeCurve.length !== 0) {
            chargingUserChargeCurve.forEach((item, index) => {
              lineChartData.chargingOrderCount.push(item.chargingOrderCount)
              lineChartData.chargingActualPrice.push(item.chargingActualPrice)
              lineChartData.chargingUserCount.push(item.chargingUserCount)
              lineChartData.datetime.push(item.datetime)
            })
          }
          this.lineChartData = lineChartData

          this.$forceUpdate()
        }
      })
    },
    getChargingUserChargeSingle() {
      this.listLoading1 = true
      const listQuery = JSON.parse(JSON.stringify(this.listQuery))
      chargingUserChargeSingle(listQuery).then(res => {
        if (res.code === 200) {
          this.listLoading1 = false
          this.chargingUserChargingSingleTotal = res.count
          this.chargingUserChargingSingleList = res.data
          this.$forceUpdate()
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    getChargingUserChargeSection() {
      this.listLoading2 = true
      const listQuery = JSON.parse(JSON.stringify(this.listQuery))
      chargingUserChargeSection(listQuery).then(res => {
        if (res.code === 200) {
          this.listLoading2 = false
          this.chargingUserChargingSectionTotal = res.count
          this.chargingUserChargingSectionList = res.data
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
      this.listQuery.limit = 20
      this.getChargingUserChargeCurve()
      this.getChargingUserChargeSingle()
      this.getChargingUserChargeSection()
      this.getChargingUserChargeSectionSummary()
    },
    handleSizeChange1(val) {
      this.listQuery.limit = val
      this.getChargingUserChargeSingle()
    },
    handleCurrentChange1(val) {
      this.listQuery.page = val
      this.getChargingUserChargeSingle()
    },
    handleSizeChange2(val) {
      this.listQuery.limit = val
      this.getChargingUserChargeSection()
    },
    handleCurrentChange2(val) {
      this.listQuery.page = val
      this.getChargingUserChargeSection()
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

.phone-eye-icon {
  margin-left: 4px;
  cursor: pointer;
  font-size: 14px;
  vertical-align: middle;
  position: relative;
  transition: color 0.2s ease, transform 0.2s ease;
}

.phone-eye-icon.is-masked {
  color: #c0c4cc;
  transform: scale(0.95);
}

.phone-eye-icon.is-unmasked {
  color: #409EFF;
  transform: scale(1.05);
}

.phone-eye-icon.is-masked::after {
  content: '';
  position: absolute;
  left: 2px;
  right: 2px;
  top: 50%;
  height: 2px;
  background-color: currentColor;
  transform: translateY(-50%) rotate(-45deg);
  border-radius: 2px;
}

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

.summary-card--reality-pay {
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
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

.summary-card--reality-pay .summary-card-icon {
  background-image: url(../../assets/home-panel/order-panel.png);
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
