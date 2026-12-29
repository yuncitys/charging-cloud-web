<template>
  <div class="app-container">
    <loss-guide title="电损单处理引导" :steps="guideSteps" />
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" :model="searchForm" class="filter-form" @submit.native.prevent="search">
        <el-form-item label="账期">
          <el-date-picker
            v-model="searchForm.periodKey"
            type="month"
            value-format="yyyy-MM"
            placeholder="全部"
            clearable
            style="width: 150px"
          />
        </el-form-item>
        <el-form-item label="站点">
          <el-select v-model="searchForm.stationId" clearable filterable placeholder="全部" style="width: 220px">
            <el-option v-for="s in stationList" :key="s.id" :label="s.networkName" :value="s.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.billStatus" clearable placeholder="全部" style="width: 140px">
            <el-option v-for="o in statusOptions" :key="'st' + o.value" :label="o.label" :value="o.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="筛选">
          <el-checkbox v-model="searchForm.onlyAbnormal" @change="search">只看异常</el-checkbox>
        </el-form-item>
        <el-form-item label="视图">
          <el-radio-group v-model="viewMode" size="mini">
            <el-radio-button :label="2">单列科目视图</el-radio-button>
            <el-radio-button :label="1">折算单价视图</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:bill:page')" type="primary" icon="el-icon-search" @click="search">查询</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:bill:page')" icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:bill:generate')" type="primary" icon="el-icon-refresh" @click="generateVisible = true">生成/重算</el-button>
        </el-form-item>
      </el-form>

      <div class="kpi-row">
        <el-card shadow="never" class="kpi-card">
          <div class="kpi-label">损耗电量合计
            <el-tooltip content="所有单据的（抄见电量 − 出账电量）合计" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </div>
          <div class="kpi-value">{{ formatDegree(summary.lossDegree) }} 度</div>
        </el-card>
        <el-card shadow="never" class="kpi-card">
          <div class="kpi-label">加权损耗率（抄见口径）
            <el-tooltip content="Σ损耗电量 ÷ Σ抄见电量，比逐单平均更准" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </div>
          <div class="kpi-value kpi-strong">{{ formatBp(summary.lossRate) }}</div>
        </el-card>
        <el-card shadow="never" class="kpi-card">
          <div class="kpi-label">电损金额合计
            <el-tooltip content="损耗电量 × 电网度电成本价，合计" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </div>
          <div class="kpi-value kpi-strong">{{ formatMoney(summary.lossAmount) }} 元</div>
        </el-card>
        <el-card shadow="never" class="kpi-card">
          <div class="kpi-label">站点 / 单据</div>
          <div class="kpi-value">{{ summary.stationCount || 0 }} / {{ summary.billCount || 0 }}</div>
        </el-card>
        <el-card shadow="never" class="kpi-card">
          <div class="kpi-label">异常 / 待确认 / 已锁定</div>
          <div class="kpi-value">
            <span style="color: #f56c6c">{{ summary.abnormalCount || 0 }}</span> /
            {{ summary.pendingCount || 0 }} / {{ summary.lockedCount || 0 }}
          </div>
        </el-card>
      </div>

      <el-table :key="tableKey" v-loading="listLoading" :data="list" fit highlight-current-row style="width: 100%">
        <el-table-column prop="periodKey" label="账期" align="center" width="90" />
        <el-table-column prop="stationName" label="站点" align="center" min-width="150" show-overflow-tooltip />
        <el-table-column align="center" width="120">
          <template slot="header">
            抄见电量 M
            <el-tooltip content="你从电网实际买了多少电（关口总表 − 子表）" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </template>
          <template slot-scope="scope">{{ formatDegree(scope.row.meterDegree) }}</template>
        </el-table-column>
        <el-table-column align="center" width="120">
          <template slot="header">
            出账电量 B
            <el-tooltip content="平台按充电枪计量、跟车主结算的电量" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </template>
          <template slot-scope="scope">{{ formatDegree(scope.row.billedDegree) }}</template>
        </el-table-column>
        <el-table-column align="center" width="110">
          <template slot="header">
            损耗电量
            <el-tooltip content="抄见电量 − 出账电量；为负说明抄表或统计有问题，需人工核对" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </template>
          <template slot-scope="scope">{{ formatDegree(scope.row.lossDegree) }}</template>
        </el-table-column>
        <el-table-column align="center" width="160">
          <template slot="header">
            损耗率 采用/实际
            <el-tooltip content="采用＝本次落单用的比例；实际＝按抄表算出来的比例。取小模式下两者会不同。" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </template>
          <template slot-scope="scope">
            {{ formatBp(scope.row.lossRateUsed) }} / {{ formatBp(scope.row.lossRateActual) }}
          </template>
        </el-table-column>
        <el-table-column v-if="viewMode === 1" align="center" width="130">
          <template slot="header">
            折算结算单价
            <el-tooltip content="把电损摊进电价后的单价＝电网价 ÷ (1 − 损耗率)" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </template>
          <template slot-scope="scope">{{ scope.row.settlePrice }} 元/度</template>
        </el-table-column>
        <el-table-column v-if="viewMode === 1" label="折算后电费" align="center" width="120">
          <template slot-scope="scope">{{ formatMoney(scope.row.settleAmount) }}</template>
        </el-table-column>
        <el-table-column v-if="viewMode === 2" label="电网侧电费" align="center" width="120">
          <template slot-scope="scope">{{ formatMoney(scope.row.gridAmount) }}</template>
        </el-table-column>
        <el-table-column align="center" width="120">
          <template slot="header">
            电损金额
            <el-tooltip content="损耗电量 × 电网度电成本价；这张单真正要结算的钱" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </template>
          <template slot-scope="scope">
            <span style="font-weight: 600">{{ formatMoney(scope.row.lossAmount) }}</span>
          </template>
        </el-table-column>
        <el-table-column align="center" width="140">
          <template slot="header">
            状态
            <el-tooltip content="待确认→已确认→已锁定；负数/空载/待抄表必须先处理才能确认，估算单不能锁定；超阈值单填写原因后可确认。" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </template>
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.billStatusText }}</div>
            <div v-if="scope.row.resultFlag" class="cell-sub text-danger">{{ scope.row.resultFlagText }}</div>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="300" fixed="right">
          <template slot-scope="scope">
            <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:bill:page')" size="mini" type="primary" @click="onDetail(scope.row)">详情</el-button>
            <el-button
              v-if="canConfirm(scope.row) && btnAuthen.permsVerifAuthention(':web:stationLoss:bill:confirm')"
              type="success"
              size="mini"
              @click="onConfirm(scope.row)"
            >确认</el-button>
            <el-button
              v-if="scope.row.billStatus === 1 && btnAuthen.permsVerifAuthention(':web:stationLoss:bill:confirm')"
              type="warning"
              size="mini"
              @click="onWithdraw(scope.row)"
            >撤回</el-button>
            <el-button
              v-if="scope.row.billStatus === 1 && btnAuthen.permsVerifAuthention(':web:stationLoss:bill:lock')"
              size="mini"
              type="primary"
              @click="onLock(scope.row)"
            >锁定</el-button>
            <el-button
              v-if="(scope.row.billStatus === 1 || scope.row.billStatus === 2) && btnAuthen.permsVerifAuthention(':web:stationLoss:bill:reversal')"
              type="danger"
              size="mini"
              @click="onReversal(scope.row)"
            >红冲</el-button>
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
    </div>

    <!-- 生成 / 试算 -->
    <el-dialog title="生成 / 重算电损单" :visible.sync="generateVisible" width="720px" append-to-body>
      <el-form :model="generateForm" label-width="120px" size="small">
        <el-form-item label="账期" required>
          <el-date-picker v-model="generateForm.periodKey" type="month" value-format="yyyy-MM" style="width: 100%" />
        </el-form-item>
        <el-form-item label="站点">
          <el-select v-model="generateForm.stationIds" multiple filterable collapse-tags placeholder="不选=全部已配置站点" style="width: 100%">
            <el-option v-for="s in stationList" :key="s.id" :label="s.networkName" :value="s.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="调整单落账月">
          <el-date-picker v-model="generateForm.adjustPeriodKey" type="month" value-format="yyyy-MM" placeholder="默认账期次月" style="width: 100%" />
        </el-form-item>
        <el-form-item label="仅试算">
          <el-switch v-model="generateForm.dryRun" />
        </el-form-item>
        <el-form-item label="单站试算">
          <el-select v-model="previewStationId" filterable clearable placeholder="选择站点试算计算过程" style="width: 240px" />
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:bill:preview')" size="mini" style="margin-left: 8px" @click="onPreview">试算</el-button>
        </el-form-item>
      </el-form>

      <el-alert
        v-if="preview"
        :type="preview.warnings && preview.warnings.length ? 'warning' : 'success'"
        :closable="false"
        show-icon
        style="margin-bottom: 12px"
        :title="previewTitle"
      />
      <el-descriptions v-if="preview" :column="3" size="small" border>
        <el-descriptions-item label="抄见电量 M">{{ formatDegree(preview.meterDegree) }} 度</el-descriptions-item>
        <el-descriptions-item label="出账电量 B">{{ formatDegree(preview.billedDegree) }} 度</el-descriptions-item>
        <el-descriptions-item label="损耗电量">{{ formatDegree(preview.lossDegree) }} 度</el-descriptions-item>
        <el-descriptions-item label="实际损耗率">{{ formatBp(preview.lossRateActual) }}</el-descriptions-item>
        <el-descriptions-item label="采用损耗率">{{ formatBp(preview.lossRateUsed) }}</el-descriptions-item>
        <el-descriptions-item label="电网成本价">{{ preview.gridPrice }} 元/度</el-descriptions-item>
        <el-descriptions-item label="折算单价 Pset">{{ preview.settlePrice }} 元/度</el-descriptions-item>
        <el-descriptions-item label="电损金额">{{ formatMoney(preview.lossAmount) }} 元</el-descriptions-item>
        <el-descriptions-item label="尾差">{{ preview.roundDiff }} 元</el-descriptions-item>
        <el-descriptions-item label="建议状态">{{ preview.suggestStatusText }}</el-descriptions-item>
        <el-descriptions-item label="可确认">{{ preview.confirmable ? '是' : '否' }}</el-descriptions-item>
        <el-descriptions-item label="可锁定">{{ preview.lockable ? '是' : '否' }}</el-descriptions-item>
      </el-descriptions>
      <div v-if="preview && preview.warnings && preview.warnings.length" style="margin-top: 8px">
        <div v-for="(w, i) in preview.warnings" :key="'w' + i" class="tip">· {{ w }}</div>
      </div>

      <div v-if="generateResult" style="margin-top: 12px">
        <el-alert
          :type="generateResult.failedCount ? 'error' : 'success'"
          :closable="false"
          show-icon
          :title="`站点 ${generateResult.stationTotal} 个：新建 ${generateResult.createdCount}，重算 ${generateResult.updatedCount}，调整 ${generateResult.adjustCount}，跳过 ${generateResult.skippedCount}，失败 ${generateResult.failedCount}`"
        />
        <el-table :data="generateResult.items" size="mini" max-height="240" style="margin-top: 8px">
          <el-table-column prop="stationId" label="站点ID" width="100" align="center" />
          <el-table-column prop="action" label="动作" width="110" align="center" />
          <el-table-column prop="message" label="说明" align="center" show-overflow-tooltip />
        </el-table>
      </div>

      <span slot="footer">
        <el-button @click="generateVisible = false">关闭</el-button>
        <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:bill:generate')" type="primary" :loading="generating" @click="onGenerate">执行</el-button>
      </span>
    </el-dialog>

    <!-- 详情 -->
    <el-drawer
      :title="detailTitle"
      :visible.sync="detailVisible"
      direction="rtl"
      size="640px"
      append-to-body
      custom-class="loss-bill-detail"
    >
      <div v-if="detail" class="detail-drawer">
        <div class="detail-drawer__body">
          <el-descriptions :column="2" size="small" border>
            <el-descriptions-item label="账期">{{ detail.periodKey }}</el-descriptions-item>
            <el-descriptions-item label="站点">{{ detail.stationName }}</el-descriptions-item>
            <el-descriptions-item label="商户">{{ detail.merchantName }}</el-descriptions-item>
            <el-descriptions-item label="状态">{{ detail.billStatusText }}</el-descriptions-item>
            <el-descriptions-item label="计算方式">{{ detail.lossMode === 1 ? '折算单价' : '单列科目' }}</el-descriptions-item>
            <el-descriptions-item label="出账电量口径">{{ degreeSourceText(detail.degreeSource) }}</el-descriptions-item>
            <el-descriptions-item label="抄见电量 M">{{ formatDegree(detail.meterDegree) }} 度</el-descriptions-item>
            <el-descriptions-item label="出账电量 B">{{ formatDegree(detail.billedDegree) }} 度</el-descriptions-item>
            <el-descriptions-item label="损耗电量">{{ formatDegree(detail.lossDegree) }} 度</el-descriptions-item>
            <el-descriptions-item label="损耗率（采用/实际）">{{ formatBp(detail.lossRateUsed) }} / {{ formatBp(detail.lossRateActual) }}</el-descriptions-item>
            <el-descriptions-item label="电网成本价 Pgrid">{{ detail.gridPrice }} 元/度</el-descriptions-item>
            <el-descriptions-item label="折算单价 Pset">{{ detail.settlePrice }} 元/度</el-descriptions-item>
            <el-descriptions-item label="电网侧电费 B×Pgrid">{{ formatMoney(detail.gridAmount) }} 元</el-descriptions-item>
            <el-descriptions-item label="折算后电费 B×Pset">{{ formatMoney(detail.settleAmount) }} 元</el-descriptions-item>
            <el-descriptions-item label="电损金额 Aloss">
              <span style="font-weight: 700">{{ formatMoney(detail.lossAmount) }} 元</span>
            </el-descriptions-item>
            <el-descriptions-item label="②③ 一致性尾差">{{ detail.roundDiff }} 元</el-descriptions-item>
            <el-descriptions-item label="计算版本">v{{ detail.calcVersion }}</el-descriptions-item>
            <el-descriptions-item label="确认人">{{ detail.confirmUser || '—' }}</el-descriptions-item>
          </el-descriptions>

          <el-alert
            type="info"
            :closable="false"
            show-icon
            style="margin: 12px 0"
            title="本单电损为电网计量点与充电枪计量点之间的损耗（变压器、线路、充电桩效率等），属于站点运营成本口径，不影响车主充电账单；车主按枪侧计量电量计费。"
          />

          <div class="section-title">承担方明细</div>
          <el-table :data="detail.lines || []" size="mini">
            <el-table-column label="承担方" align="center" width="100">
              <template slot-scope="scope">{{ scope.row.bearerTypeText }}</template>
            </el-table-column>
            <el-table-column prop="merchantId" label="商户ID" align="center" width="90" />
            <el-table-column label="比例" align="center" width="90">
              <template slot-scope="scope">{{ (Number(scope.row.shareRate) / 100).toFixed(2) }}%</template>
            </el-table-column>
            <el-table-column label="承担电量" align="center" width="130">
              <template slot-scope="scope">{{ formatDegree(scope.row.lossDegree) }}</template>
            </el-table-column>
            <el-table-column label="承担金额" align="center" width="130">
              <template slot-scope="scope">{{ formatMoney(scope.row.lossAmount) }}</template>
            </el-table-column>
            <el-table-column label="尾差行" align="center" width="80">
              <template slot-scope="scope">{{ scope.row.isTail ? '是' : '否' }}</template>
            </el-table-column>
          </el-table>

        </div>
        <div class="detail-drawer__footer">
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:bill:confirm')" type="success" size="small" :disabled="!canConfirm(detail)" @click="onConfirm(detail)">确认</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:bill:confirm')" type="warning" size="small" :disabled="detail.billStatus !== 1" @click="onWithdraw(detail)">撤回确认</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:bill:lock')" type="primary" size="small" :disabled="detail.billStatus !== 1" @click="onLock(detail)">锁定入账</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:bill:reversal')" type="danger" size="small" :disabled="detail.billStatus !== 1 && detail.billStatus !== 2" @click="onReversal(detail)">红冲</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:bill:invalid')" type="danger" size="small" :disabled="detail.billStatus === 2" @click="onInvalid(detail)">作废</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:bill:remark')" type="primary" size="small" @click="onRemark(detail)">备注</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:bill:preview')" type="primary" size="small" @click="onPreviewById(detail)">重新试算</el-button>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import { getChargingStationList } from '@/api/netWorkDot/netWorkDotList'
import {
  billPage, billDetail, billPreview, billGenerate, billConfirm, billWithdraw,
  billLock, billReversal, billInvalid, billRemark, reportSummary
} from '@/api/finance/stationLoss'

function prevMonth() {
  const d = new Date()
  d.setMonth(d.getMonth() - 1)
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}`
}

import LossGuide from '../components/LossGuide.vue'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'stationLossBill',
  components: { LossGuide },
  data() {
    return {
      guideSteps: [
        {
          title: '先确认口径',
          lines: ['站点要先在「站点电损配置」里配好损耗率与电价来源，没配置的站点不会生单。'],
          note: '损耗率分母是抄见电量，别和「损耗÷出账电量」的合同口径混用。'
        },
        {
          title: '生成与试算',
          lines: [
            '点「生成/重算」选账期，先勾「仅试算」看每站金额和提示，确认没问题再正式生成。',
            '同一账期重复生成只覆盖同一张单，不会重复出账。'
          ]
        },
        {
          title: '处理异常',
          lines: [
            '缺抄表 / 抄见小于出账 / 超阈值 / 空载损耗会标异常，点「详情」看计算过程，补抄表或写备注后重算。'
          ]
        },
        {
          title: '确认、锁定与红冲',
          lines: [
            '商户确认 → 锁定入账；撤回可退回待确认重新算。',
            '已锁定的错单走「红冲」，生成相反金额的调整单，原单不动。'
          ],
          note: '原账期已经分账时，差额只会落到下个月的跨期调整单里。'
        }
      ],
      searchForm: {
        periodKey: '',
        stationId: null,
        billStatus: null,
        onlyAbnormal: false,
        page: 1,
        limit: 10
      },
      list: [],
      total: 0,
      listLoading: false,
      tableKey: 'stationLossBill',
      stationList: [],
      summary: {},
      viewMode: 2,
      statusOptions: [
        { value: 0, label: '待确认' },
        { value: 1, label: '已确认' },
        { value: 2, label: '已锁定' },
        { value: 4, label: '异常' },
        { value: 5, label: '待抄表' },
        { value: 6, label: '负数' },
        { value: 7, label: '估算' },
        { value: 8, label: '跨期调整' }
      ],
      generateVisible: false,
      generating: false,
      generateForm: { periodKey: prevMonth(), stationIds: [], adjustPeriodKey: '', dryRun: false },
      generateResult: null,
      previewStationId: null,
      preview: null,
      detailVisible: false,
      detail: null
    }
  },
  computed: {
    detailTitle() {
      if (!this.detail) return '电损单详情'
      return `电损单详情：${this.detail.periodKey}${this.detail.stationName ? ' - ' + this.detail.stationName : ''}`
    },
    previewTitle() {
      if (!this.preview) return ''
      if (this.preview.warnings && this.preview.warnings.length) {
        return `试算结果：电损 ${this.formatMoney(this.preview.lossAmount)} 元，存在 ${this.preview.warnings.length} 条提示`
      }
      return `试算结果：电损 ${this.formatMoney(this.preview.lossAmount)} 元`
    }
  },
  created() {
    this.initStationList()
    this.getLists()
    this.loadSummary()
  },
  methods: {
    initStationList() {
      getChargingStationList({}).then(res => {
        if (res.code === 200) this.stationList = res.data || []
      }).catch(() => { this.stationList = [] })
    },
    search() {
      this.searchForm.page = 1
      this.getLists()
      this.loadSummary()
    },
    resetFilter() {
      this.searchForm.periodKey = ''
      this.searchForm.stationId = null
      this.searchForm.billStatus = null
      this.searchForm.onlyAbnormal = false
      this.searchForm.page = 1
      this.search()
    },
    getLists() {
      this.listLoading = true
      billPage(this.searchForm).then(res => {
        if (res.code === 200) {
          this.list = res.data || []
          this.total = res.count || 0
        } else {
          this.$message.error(res.msg || '加载失败')
        }
        this.listLoading = false
      }).catch(() => { this.listLoading = false })
    },
    loadSummary() {
      const query = { ...this.searchForm }
      delete query.page
      delete query.limit
      reportSummary(query).then(res => {
        this.summary = res.code === 200 ? (res.data || {}) : {}
      }).catch(() => { this.summary = {} })
    },
    onSizeChange(val) {
      this.searchForm.limit = val
      this.getLists()
    },
    onCurrentChange(val) {
      this.searchForm.page = val
      this.getLists()
    },
    onGenerate() {
      if (!this.generateForm.periodKey) {
        this.$message.error('请选择账期')
        return
      }
      this.generating = true
      this.generateResult = null
      const payload = {
        periodKey: this.generateForm.periodKey,
        stationIds: this.generateForm.stationIds && this.generateForm.stationIds.length
          ? this.generateForm.stationIds : undefined,
        adjustPeriodKey: this.generateForm.adjustPeriodKey || undefined,
        dryRun: this.generateForm.dryRun
      }
      billGenerate(payload).then(res => {
        this.generating = false
        if (res.code === 200) {
          this.generateResult = res.data || null
          if (!payload.dryRun) {
            this.getLists()
            this.loadSummary()
          }
        } else {
          this.$message.error(res.msg || '生成失败')
        }
      }).catch(() => { this.generating = false })
    },
    onPreview() {
      if (!this.previewStationId) {
        this.$message.error('请选择要试算的站点')
        return
      }
      this.callPreview(this.previewStationId, this.generateForm.periodKey)
    },
    onPreviewById(row) {
      this.callPreview(row.stationId, row.periodKey)
    },
    callPreview(stationId, periodKey) {
      billPreview({ stationId, periodKey }).then(res => {
        if (res.code === 200) {
          this.preview = res.data || null
          if (!this.generateVisible) {
            this.generateVisible = true
            this.previewStationId = stationId
          }
        } else {
          this.$message.error(res.msg || '试算失败')
        }
      })
    },
    onDetail(row) {
      billDetail(row.id).then(res => {
        if (res.code === 200) {
          this.detail = res.data
          this.detailVisible = true
        } else {
          this.$message.error(res.msg || '加载失败')
        }
      })
    },
    canConfirm(row) {
      if (!row) return false
      if (row.billStatus === 0 || row.billStatus === 7) return true
      // 超阈值（resultFlag=3）仅告警，填原因后可确认
      return row.billStatus === 4 && row.resultFlag === 3
    },
    async onConfirm(row) {
      const overLimit = row.resultFlag === 3
      let remark = ''
      try {
        if (overLimit) {
          const { value } = await this.$prompt(
            '该单实际损耗率超过告警阈值。确认前请填写原因（如：变压器空载、子表未装、抄表偏差、长期低负载）',
            '超阈值确认',
            {
              inputType: 'textarea',
              inputValidator: v => (v && v.trim().length >= 4) || '请填写至少 4 个字的原因说明',
              confirmButtonText: '确认',
              cancelButtonText: '取消'
            }
          )
          remark = (value || '').trim()
        } else {
          await this.$confirm(`确认电损单（${row.periodKey} / 电损 ${this.formatMoney(row.lossAmount)} 元）？`, '确认', { type: 'warning' })
        }
        const res = await billConfirm({ id: row.id, confirmSource: 1, remark })
        this.afterAction(res, '已确认')
      } catch (e) {
        // 用户取消
      }
    },
    onWithdraw(row) {
      this.$confirm('撤回后单据回到待确认，可重新生成。确认撤回？', '提示', { type: 'warning' })
        .then(() => billWithdraw(row.id))
        .then(res => this.afterAction(res, '已撤回'))
        .catch(() => {})
    },
    onLock(row) {
      this.$confirm('锁定后单据金额不可修改（更正需红冲），确认锁定入账？', '提示', { type: 'warning' })
        .then(() => billLock(row.id))
        .then(res => this.afterAction(res, '已锁定'))
        .catch(() => {})
    },
    onReversal(row) {
      this.$prompt('红冲将生成金额相反的调整单，原单不动。请输入落账月份（yyyy-MM，留空取原账期次月）', '红冲', {
        inputPlaceholder: '如 2026-12',
        confirmButtonText: '确定红冲',
        cancelButtonText: '取消',
        inputValidator: (value) => !value || /^\d{4}-(0[1-9]|1[0-2])$/.test(value) || '格式应为 yyyy-MM'
      }).then(({ value }) => {
        return billReversal({ id: row.id, adjustPeriodKey: value || undefined })
      }).then(res => this.afterAction(res, '已红冲')).catch(() => {})
    },
    onInvalid(row) {
      this.$confirm('作废后该单据不可恢复，确认作废？', '提示', { type: 'warning' })
        .then(() => billInvalid(row.id))
        .then(res => this.afterAction(res, '已作废'))
        .catch(() => {})
    },
    onRemark(row) {
      this.$prompt('异常说明 / 备注', '备注', {
        inputValue: row.remark || '',
        inputType: 'textarea',
        confirmButtonText: '保存'
      }).then(({ value }) => billRemark({ id: row.id, remark: value || '' }))
        .then(res => this.afterAction(res, '备注已保存')).catch(() => {})
    },
    afterAction(res, successText) {
      if (res && res.code === 200) {
        this.$message.success(successText)
        this.getLists()
        this.loadSummary()
        if (this.detailVisible && this.detail) this.onDetail(this.detail)
      } else {
        this.$message.error((res && res.msg) || '操作失败')
      }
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
    degreeSourceText(v) {
      const map = { 1: '订单总电量', 2: '出账电量', 3: '枪侧计量' }
      return map[v] || '—'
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
.tip {
  color: #909399;
  font-size: 12px;
  line-height: 18px;
}
.section-title {
  margin: 16px 0 8px;
  font-weight: 600;
}
.detail-drawer {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.detail-drawer__body {
  flex: 1;
  overflow-y: auto;
  padding: 0 20px 16px;
}
.detail-drawer__footer {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 20px;
  border-top: 1px solid #ebeef5;
  background: #fff;
}
::v-deep .loss-bill-detail .el-drawer__body {
  padding: 0;
  overflow: hidden;
}
.tip-icon {
  color: #909399;
  margin-left: 2px;
  cursor: help;
}
</style>
