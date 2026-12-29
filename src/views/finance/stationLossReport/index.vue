<template>
  <div class="app-container">
    <loss-guide title="对账报表使用引导" :steps="guideSteps" />
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" :model="searchForm" class="filter-form" @submit.native.prevent="search">
        <el-form-item label="账期区间">
          <el-date-picker
            v-model="periodRange"
            type="monthrange"
            value-format="yyyy-MM"
            range-separator="至"
            start-placeholder="开始月份"
            end-placeholder="结束月份"
            style="width: 260px"
            @change="onPeriodRange"
          />
        </el-form-item>
        <el-form-item label="站点">
          <el-select v-model="searchForm.stationId" clearable filterable placeholder="全部" style="width: 220px">
            <el-option v-for="s in stationList" :key="s.id" :label="s.networkName" :value="s.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="商户">
          <el-select v-model="searchForm.merchantId" clearable filterable placeholder="全部" style="width: 200px">
            <el-option v-for="m in merchantList" :key="m.id" :label="m.name" :value="m.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="筛选">
          <el-checkbox v-model="searchForm.onlyAbnormal" @change="search">只看异常</el-checkbox>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:report:page')" type="primary" icon="el-icon-search" :loading="loading" @click="search">查询</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:report:page')" icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:report:export')" type="primary" icon="el-icon-download" @click="onExport">导出</el-button>
        </el-form-item>
      </el-form>

      <div class="kpi-row">
        <el-card shadow="never" class="kpi-card">
          <div class="kpi-label">抄见电量合计</div>
          <div class="kpi-value">{{ formatDegree(summary.meterDegree) }} 度</div>
        </el-card>
        <el-card shadow="never" class="kpi-card">
          <div class="kpi-label">出账电量合计</div>
          <div class="kpi-value">{{ formatDegree(summary.billedDegree) }} 度</div>
        </el-card>
        <el-card shadow="never" class="kpi-card">
          <div class="kpi-label">损耗电量合计</div>
          <div class="kpi-value kpi-strong">{{ formatDegree(summary.lossDegree) }} 度</div>
        </el-card>
        <el-card shadow="never" class="kpi-card">
          <div class="kpi-label">加权损耗率
            <el-tooltip content="Σ损耗电量 ÷ Σ抄见电量，比逐单平均更能反映真实水平" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </div>
          <div class="kpi-value kpi-strong">{{ formatBp(summary.lossRate) }}</div>
        </el-card>
        <el-card shadow="never" class="kpi-card">
          <div class="kpi-label">电损金额合计
            <el-tooltip content="所有单据的（损耗电量 × 电网度电成本价）合计" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </div>
          <div class="kpi-value kpi-strong">{{ formatMoney(summary.lossAmount) }} 元</div>
        </el-card>
        <el-card shadow="never" class="kpi-card">
          <div class="kpi-label">异常单
            <el-tooltip content="缺抄表/抄见小于出账/损耗率超阈值/空载损耗的单据，需人工处理" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </div>
          <div class="kpi-value" style="color: #f56c6c">{{ summary.abnormalCount || 0 }}</div>
        </el-card>
      </div>

      <el-tabs v-model="activeTab" type="card">
        <el-tab-pane label="站点×账期明细" name="detail">
          <el-table v-loading="loading" :data="list" fit highlight-current-row style="width: 100%">
            <el-table-column prop="periodKey" label="账期" align="center" width="90" />
            <el-table-column prop="stationName" label="站点" align="center" min-width="170" show-overflow-tooltip />
            <el-table-column prop="merchantName" label="商户" align="center" min-width="120" show-overflow-tooltip />
            <el-table-column label="抄见电量" align="center" width="120">
              <template slot-scope="scope">{{ formatDegree(scope.row.meterDegree) }}</template>
            </el-table-column>
            <el-table-column label="出账电量" align="center" width="120">
              <template slot-scope="scope">{{ formatDegree(scope.row.billedDegree) }}</template>
            </el-table-column>
            <el-table-column label="损耗电量" align="center" width="120">
              <template slot-scope="scope">{{ formatDegree(scope.row.lossDegree) }}</template>
            </el-table-column>
            <el-table-column align="center" width="160">
              <template slot="header">
                损耗率（采用/实际）
                <el-tooltip content="采用＝落单时用的比例；实际＝按抄表算出来的比例" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
              </template>
              <template slot-scope="scope">
                {{ formatBp(scope.row.lossRateUsed) }} / {{ formatBp(scope.row.lossRateActual) }}
              </template>
            </el-table-column>
            <el-table-column align="center" width="110">
              <template slot="header">
                折算单价
                <el-tooltip content="电网价 ÷ (1 − 损耗率)，把电损摊进每度电后的价格" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
              </template>
              <template slot-scope="scope">{{ scope.row.settlePrice }}</template>
            </el-table-column>
            <el-table-column align="center" width="120">
              <template slot="header">
                电损金额
                <el-tooltip content="损耗电量 × 电网度电成本价" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
              </template>
              <template slot-scope="scope">{{ formatMoney(scope.row.lossAmount) }}</template>
            </el-table-column>
            <el-table-column label="状态" align="center" width="110">
              <template slot-scope="scope">
                <span class="cell-normal">{{ scope.row.billStatusText }}</span>
              </template>
            </el-table-column>
            <el-table-column label="操作" align="center" width="170" fixed="right">
              <template slot-scope="scope">
                <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:report:page')" size="mini" type="primary" icon="el-icon-data-line" @click="onDrill(scope.row)">充电枪电量明细</el-button>
              </template>
            </el-table-column>
          </el-table>
          <div class="pagination-container">
            <el-pagination
              :current-page="searchForm.page"
              :page-sizes="[10, 20, 50]"
              :page-size="searchForm.limit"
              :total="total"
              background
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="onSizeChange"
              @current-change="onCurrentChange"
            />
          </div>
        </el-tab-pane>

        <el-tab-pane label="月度趋势" name="trend">
          <el-table :data="trendList" fit size="small">
            <el-table-column prop="periodKey" label="账期" align="center" width="100" />
            <el-table-column prop="stationCount" label="站点数" align="center" width="90" />
            <el-table-column label="抄见电量" align="center">
              <template slot-scope="scope">{{ formatDegree(scope.row.meterDegree) }}</template>
            </el-table-column>
            <el-table-column label="出账电量" align="center">
              <template slot-scope="scope">{{ formatDegree(scope.row.billedDegree) }}</template>
            </el-table-column>
            <el-table-column label="损耗电量" align="center">
              <template slot-scope="scope">{{ formatDegree(scope.row.lossDegree) }}</template>
            </el-table-column>
            <el-table-column label="加权损耗率" align="center" width="130">
              <template slot-scope="scope">{{ formatBp(scope.row.lossRate) }}</template>
            </el-table-column>
            <el-table-column label="电损金额" align="center" width="140">
              <template slot-scope="scope">{{ formatMoney(scope.row.lossAmount) }}</template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="异常排行" name="top">
          <el-table :data="topList" fit size="small">
            <el-table-column prop="periodKey" label="账期" align="center" width="100" />
            <el-table-column prop="stationName" label="站点" align="center" min-width="180" show-overflow-tooltip />
            <el-table-column label="抄见 / 出账" align="center" width="220">
              <template slot-scope="scope">
                {{ formatDegree(scope.row.meterDegree) }} / {{ formatDegree(scope.row.billedDegree) }}
              </template>
            </el-table-column>
            <el-table-column label="实际损耗率" align="center" width="130">
              <template slot-scope="scope">
                <span style="color: #f56c6c">{{ formatBp(scope.row.lossRateActual) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="电损金额" align="center" width="140">
              <template slot-scope="scope">{{ formatMoney(scope.row.lossAmount) }}</template>
            </el-table-column>
            <el-table-column label="异常类型" align="center" width="160">
              <template slot-scope="scope">
                <span class="cell-normal text-danger">{{ scope.row.resultFlagText }}</span>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </div>

    <el-dialog :title="drillTitle" :visible.sync="drillVisible" width="820px" append-to-body>
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="充电枪电量明细只读展示枪侧计量电量，用于定位是否为个别枪计量异常导致的站级损耗偏高。"
        style="margin-bottom: 12px"
      />
      <el-table :data="drillGuns" size="mini" max-height="420">
        <el-table-column prop="gunCode" label="枪编码" align="center" width="150" />
        <el-table-column prop="gunId" label="枪ID" align="center" width="90" />
        <el-table-column prop="deviceId" label="设备ID" align="center" width="90" />
        <el-table-column label="枪侧电量(度)" align="center" width="140">
          <template slot-scope="scope">{{ formatDegree(scope.row.totalDegree) }}</template>
        </el-table-column>
        <el-table-column prop="totalOrderCount" label="订单笔数" align="center" width="100" />
        <el-table-column prop="totalDuration" label="时长(分)" align="center" width="110" />
        <el-table-column label="用户实付电费" align="center">
          <template slot-scope="scope">{{ formatMoney(scope.row.userActualElectricityAmount) }}</template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script>
import { getMerchant } from '@/api/merchant/merchant'
import { getChargingStationList } from '@/api/netWorkDot/netWorkDotList'
import { downloadBlob } from '@/utils/downloadBlob'
import { reportSummary, reportPage, reportTrend, reportTop, reportGunDrill, reportExport } from '@/api/finance/stationLoss'

function currentMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}`
}

function shiftMonth(month, offset) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + offset, 1)
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}`
}

import LossGuide from '../components/LossGuide.vue'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'stationLossReport',
  components: { LossGuide },
  data() {
    return {
      guideSteps: [
        {
          title: '选账期区间',
          lines: ['按月份区间 + 站点/商户筛选，KPI 与明细会一起刷新。'],
          note: '点「只看异常」可以快速定位需要处理的站。'
        },
        {
          title: '看损耗率与金额',
          lines: [
            '「站点×账期明细」看每站每月抄见/出账/损耗与金额；「月度趋势」看是否逐月变差；「异常排行」看哪个站最离谱。'
          ]
        },
        {
          title: '下钻与导出',
          lines: [
            '点「充电枪电量明细」看该站每把枪出了多少电，排查是不是个别枪计量异常；需要审计就点「导出」拉 Excel。'
          ]
        }
      ],
      searchForm: {
        periodFrom: shiftMonth(currentMonth(), -5),
        periodTo: currentMonth(),
        stationId: null,
        merchantId: null,
        onlyAbnormal: false,
        page: 1,
        limit: 10
      },
      periodRange: [shiftMonth(currentMonth(), -5), currentMonth()],
      list: [],
      total: 0,
      loading: false,
      stationList: [],
      merchantList: [],
      summary: {},
      trendList: [],
      topList: [],
      activeTab: 'detail',
      drillVisible: false,
      drillTitle: '充电枪电量明细',
      drillGuns: []
    }
  },
  created() {
    this.initMerchant()
    this.initStationList()
    this.search()
  },
  methods: {
    initMerchant() {
      getMerchant().then(res => {
        if (res.code === 200) this.merchantList = res.data || []
      })
    },
    initStationList() {
      getChargingStationList({}).then(res => {
        if (res.code === 200) this.stationList = res.data || []
      }).catch(() => { this.stationList = [] })
    },
    onPeriodRange(val) {
      if (!val || val.length !== 2) {
        this.searchForm.periodFrom = ''
        this.searchForm.periodTo = ''
        return
      }
      this.searchForm.periodFrom = val[0]
      this.searchForm.periodTo = val[1]
    },
    search() {
      this.searchForm.page = 1
      this.loadAll()
    },
    resetFilter() {
      this.searchForm.periodFrom = shiftMonth(currentMonth(), -5)
      this.searchForm.periodTo = currentMonth()
      this.searchForm.stationId = null
      this.searchForm.merchantId = null
      this.searchForm.onlyAbnormal = false
      this.searchForm.page = 1
      this.periodRange = [this.searchForm.periodFrom, this.searchForm.periodTo]
      this.search()
    },
    loadAll() {
      this.loadSummary()
      this.getLists()
      this.loadTrend()
      this.loadTop()
    },
    loadSummary() {
      const query = { ...this.searchForm }
      delete query.page
      delete query.limit
      reportSummary(query).then(res => {
        this.summary = res.code === 200 ? (res.data || {}) : {}
      }).catch(() => { this.summary = {} })
    },
    getLists() {
      this.loading = true
      reportPage(this.searchForm).then(res => {
        if (res.code === 200) {
          this.list = res.data || []
          this.total = res.count || 0
        } else {
          this.$message.error(res.msg || '加载失败')
        }
        this.loading = false
      }).catch(() => { this.loading = false })
    },
    loadTrend() {
      const query = {
        periodFrom: this.searchForm.periodFrom,
        periodTo: this.searchForm.periodTo,
        stationId: this.searchForm.stationId,
        merchantId: this.searchForm.merchantId
      }
      reportTrend(query).then(res => {
        this.trendList = res.code === 200 ? (res.data || []) : []
      }).catch(() => { this.trendList = [] })
    },
    loadTop() {
      const query = {
        periodFrom: this.searchForm.periodFrom,
        periodTo: this.searchForm.periodTo,
        stationId: this.searchForm.stationId,
        merchantId: this.searchForm.merchantId,
        page: 1,
        limit: 10
      }
      reportTop(query).then(res => {
        this.topList = res.code === 200 ? (res.data || []) : []
      }).catch(() => { this.topList = [] })
    },
    onSizeChange(val) {
      this.searchForm.limit = val
      this.getLists()
    },
    onCurrentChange(val) {
      this.searchForm.page = val
      this.getLists()
    },
    onExport() {
      const query = { ...this.searchForm }
      delete query.page
      delete query.limit
      reportExport(query).then(res => {
        downloadBlob(res, `电损对账报表_${this.searchForm.periodFrom || ''}_${this.searchForm.periodTo || ''}`,
          msg => this.$message.error(msg))
      }).catch(() => this.$message.error('导出失败'))
    },
    onDrill(row) {
      reportGunDrill({ stationId: row.stationId, periodKey: row.periodKey }).then(res => {
        if (res.code === 200) {
          const data = res.data || {}
          this.drillGuns = data.guns || []
          this.drillTitle = `充电枪电量明细：${data.stationName || ''}${data.periodKey ? ' - ' + data.periodKey : ''}`
          this.drillVisible = true
        } else {
          this.$message.error(res.msg || '加载失败')
        }
      })
    },
    formatDegree(value) {
      if (value === null || value === undefined) return '0.0000'
      return Number(value).toFixed(4)
    },
    formatMoney(value) {
      if (value === null || value === undefined) return '0.00'
      return Number(value).toFixed(2)
    },
    formatBp(bp) {
      if (bp === null || bp === undefined) return '—'
      return `${(Number(bp) / 100).toFixed(2)}%`
    },
    statusTag(status) {
      const map = { 0: 'warning', 1: '', 2: 'success', 3: 'info', 4: 'danger', 5: 'info', 6: 'danger', 7: 'warning', 8: 'warning' }
      return map[status] === undefined ? 'info' : map[status]
    }
  }
}
</script>

<style scoped>
.kpi-row {
  display: flex;
  gap: 12px;
  margin-bottom: 12px;
}
.kpi-card {
  flex: 1;
}
.kpi-label {
  color: #909399;
  font-size: 12px;
}
.kpi-value {
  margin-top: 6px;
  font-size: 18px;
  font-weight: 600;
}
.kpi-strong {
  color: #303133;
  font-weight: 700;
}
.tip-icon {
  color: #909399;
  margin-left: 2px;
  cursor: help;
}
</style>
