<template>
  <div class="app-container">
    <loss-guide :steps="guideSteps" />
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" :model="searchForm" class="filter-form" @submit.native.prevent="search">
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
        <el-form-item label="计算方式">
          <el-select v-model="searchForm.lossMode" clearable placeholder="全部" style="width: 160px">
            <el-option v-for="o in lossModeOptions" :key="'lm' + o.value" :label="o.label" :value="o.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="筛选">
          <el-checkbox v-model="searchForm.onlyCurrent" @change="search">只看当前生效版本</el-checkbox>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:config:page')" type="primary" icon="el-icon-search" @click="search">查询</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:config:page')" icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:config:save')" type="primary" icon="el-icon-plus" @click="onAdd">新增电损配置</el-button>
        </el-form-item>
      </el-form>

      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="口径说明：损耗率分母统一为「抄见电量」（关口总表 − 子表）。子表为选配：未录入子表则不做扣减，站内有便利店/照明/其他商户用电时损耗率会偏高，建议在备注中说明。电损仅用于平台与商户/场地方的 B 端结算，不改变车主充电账单。"
        style="margin-bottom: 12px"
      />

      <el-table :key="tableKey" v-loading="listLoading" :data="list" fit highlight-current-row style="width: 100%">
        <el-table-column prop="stationName" label="站点" align="center" min-width="180" show-overflow-tooltip />
        <el-table-column prop="merchantName" label="归属商户" align="center" min-width="130" show-overflow-tooltip />
        <el-table-column label="计算方式" align="center" width="120">
          <template slot-scope="scope">
            <span class="cell-normal">{{ lossModeText(scope.row.lossMode) }}</span>
          </template>
        </el-table-column>
        <el-table-column align="center" width="200">
          <template slot="header">
            损耗率（抄见/出账）
            <el-tooltip content="电损 ÷ 抄见电量；括号里是电损 ÷ 出账电量。合同写哪个口径就用哪个看，数的是同一笔钱。" placement="top">
              <i class="el-icon-question tip-icon" />
            </el-tooltip>
          </template>
          <template slot-scope="scope">
            <span>{{ formatPercent(scope.row.lossRatePercent) }}（{{ formatPercent(scope.row.lossRateBilledPercent) }}）</span>
          </template>
        </el-table-column>
        <el-table-column align="center" width="130">
          <template slot="header">
            来源 / 告警上限
            <el-tooltip content="来源：固定＝按合同比例估算；据实＝按抄表实算；取小＝两者取小，防止算多。上限：实际损耗率超过它就标异常，需人工确认。" placement="top">
              <i class="el-icon-question tip-icon" />
            </el-tooltip>
          </template>
          <template slot-scope="scope">
            {{ rateSourceText(scope.row.lossRateSource) }} / {{ formatBp(scope.row.lossRateMax) }}
          </template>
        </el-table-column>
        <el-table-column align="center" width="130">
          <template slot="header">
            出账电量口径
            <el-tooltip content="算损耗时用哪个电量做「卖出去的电」：订单总电量 / 出账电量（推荐）/ 枪侧计量。" placement="top">
              <i class="el-icon-question tip-icon" />
            </el-tooltip>
          </template>
          <template slot-scope="scope">{{ degreeSourceText(scope.row.degreeSource) }}</template>
        </el-table-column>
        <el-table-column align="center" width="160">
          <template slot="header">
            电价来源
            <el-tooltip content="电损金额按哪个电价算：站点配置（手填电网价）/ 当期订单加权平均电价 / 计费方案平段电费。" placement="top">
              <i class="el-icon-question tip-icon" />
            </el-tooltip>
          </template>
          <template slot-scope="scope">
            {{ priceSourceText(scope.row.priceSource) }}
            <span v-if="scope.row.gridPrice != null" class="grid-price">（{{ scope.row.gridPrice }}）</span>
          </template>
        </el-table-column>
        <el-table-column align="center" width="150">
          <template slot="header">
            生效期
            <el-tooltip content="当前生效版本的起始月份；历史版本可在「历史」里查看。" placement="top">
              <i class="el-icon-question tip-icon" />
            </el-tooltip>
          </template>
          <template slot-scope="scope">
            {{ formatMonth(scope.row.effectiveFrom) }} 起
            <span v-if="scope.row.effectiveTo" class="grid-price">（至 {{ formatMonth(scope.row.effectiveTo) }}）</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="240" fixed="right">
          <template slot-scope="scope">
            <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:config:save')" size="mini" type="primary" @click="onEdit(scope.row)">编辑</el-button>
            <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:config:history')" size="mini" type="primary" @click="onHistory(scope.row)">历史</el-button>
            <el-button
              v-if="scope.row.isCurrent === 1 && btnAuthen.permsVerifAuthention(':web:stationLoss:config:close')"
              size="mini"
              type="warning"
              @click="onClose(scope.row)"
            >停用</el-button>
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

    <!-- 配置表单 -->
    <el-drawer
      :title="form.stationId ? '站点电损配置' : '新增电损配置'"
      :visible.sync="drawerVisible"
      direction="rtl"
      size="520px"
      append-to-body
      @close="drawerVisible = false"
    >
      <div style="padding: 0 20px 40px">
        <el-form ref="form" :model="form" :rules="rules" label-width="130px" size="small">
          <el-form-item label="站点" prop="stationId">
            <el-select v-model="form.stationId" filterable :disabled="!!form.id" placeholder="请选择站点" style="width: 100%">
              <el-option v-for="s in stationList" :key="s.id" :label="s.networkName" :value="s.id" />
            </el-select>
          </el-form-item>
          <el-form-item prop="lossMode">
            <span slot="label">计算方式
              <el-tooltip content="折算单价：把电损摊进每度电价；单列科目：单独列一行金额。两者金额完全相同，只是展示方式不同。" placement="top">
                <i class="el-icon-question tip-icon" />
              </el-tooltip>
            </span>
            <el-select v-model="form.lossMode" style="width: 100%">
              <el-option v-for="o in lossModeOptions" :key="'flm' + o.value" :label="o.label" :value="o.value" />
            </el-select>
          </el-form-item>
          <el-form-item prop="lossRatePercent">
            <span slot="label">损耗率(%)
              <el-tooltip content="按合同填，分母是「抄见电量」。行业常见 8%~13%，做得好的 5% 左右，长期超 15% 一般有问题。" placement="top">
                <i class="el-icon-question tip-icon" />
              </el-tooltip>
            </span>
            <el-input-number v-model="form.lossRatePercent" :min="0" :max="99.99" :precision="2" :step="0.5" style="width: 100%" />
          </el-form-item>
          <el-form-item prop="lossRateSource">
            <span slot="label">损耗率来源
              <el-tooltip content="固定＝按上面比例估算（没抄表也能算）；据实＝按抄表实算，没抄表不出金额；取小＝两者取小，保护运营商不被多算。" placement="top">
                <i class="el-icon-question tip-icon" />
              </el-tooltip>
            </span>
            <el-radio-group v-model="form.lossRateSource">
              <el-radio :label="1">固定</el-radio>
              <el-radio :label="2">据实抄表</el-radio>
              <el-radio :label="3">取小</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item>
            <span slot="label">告警上限(%)
              <el-tooltip content="实际损耗率超过它就标异常，提醒人工核查，不会自动拦死。" placement="top">
                <i class="el-icon-question tip-icon" />
              </el-tooltip>
            </span>
            <el-input-number v-model="form.lossRateMaxPercent" :min="0" :max="99.99" :precision="2" :step="0.5" style="width: 100%" />
          </el-form-item>
          <el-form-item prop="degreeSource">
            <span slot="label">出账电量口径
              <el-tooltip content="平台「卖出去的电」按哪个口径统计，默认出账电量（和财务日账单对得上）。" placement="top">
                <i class="el-icon-question tip-icon" />
              </el-tooltip>
            </span>
            <el-select v-model="form.degreeSource" style="width: 100%">
              <el-option :value="1" label="订单总电量" />
              <el-option :value="2" label="出账电量（推荐）" />
              <el-option :value="3" label="枪侧计量" />
            </el-select>
          </el-form-item>
          <el-form-item prop="priceSource">
            <span slot="label">电价来源
              <el-tooltip content="电损按哪个电价折钱：站点配置＝手填电网成本价；订单加权平均＝当期电费÷电量；计费方案平段＝电价方案里的平段电费。" placement="top">
                <i class="el-icon-question tip-icon" />
              </el-tooltip>
            </span>
            <el-select v-model="form.priceSource" style="width: 100%">
              <el-option :value="1" label="站点配置（填电网成本价）" />
              <el-option :value="2" label="当期订单加权平均电费单价（推荐）" />
              <el-option :value="3" label="计费方案平段电费" />
            </el-select>
          </el-form-item>
          <el-form-item v-if="form.priceSource === 1" label="电网成本价" prop="gridPrice">
            <el-input-number v-model="form.gridPrice" :min="0" :precision="4" :step="0.01" style="width: 100%" />
          </el-form-item>
          <el-form-item>
            <span slot="label">承担方
              <el-tooltip content="这笔电损由谁承担，决定结算单扣谁的钱。" placement="top">
                <i class="el-icon-question tip-icon" />
              </el-tooltip>
            </span>
            <el-select v-model="form.bearerType" style="width: 100%">
              <el-option :value="1" label="运营商" />
              <el-option :value="2" label="场地方" />
              <el-option :value="3" label="平台" />
              <el-option :value="4" label="按分成比例" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <span slot="label">必须抄表
              <el-tooltip content="开启后没录关口表抄表就只能出「待抄表」占位单，不会用比例乱估；关闭则允许按比例估算（估算单不能锁定入账）。" placement="top">
                <i class="el-icon-question tip-icon" />
              </el-tooltip>
            </span>
            <el-switch v-model="form.meterRequired" :active-value="1" :inactive-value="0" />
          </el-form-item>
          <el-form-item prop="effectiveMonth">
            <span slot="label">生效月份
              <el-tooltip content="同月再保存＝就地修改本版本；选更晚的月份＝归档旧版本并新增一版（旧账期口径不变）。" placement="top">
                <i class="el-icon-question tip-icon" />
              </el-tooltip>
            </span>
            <el-date-picker v-model="form.effectiveMonth" type="month" value-format="yyyy-MM" placeholder="选择月份" style="width: 100%" />
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model="form.remark" type="textarea" :rows="2" maxlength="255" show-word-limit />
          </el-form-item>
          <el-form-item>
            <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:config:save')" type="primary" :loading="saving" @click="onSave">保存</el-button>
            <el-button @click="drawerVisible = false">取消</el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-drawer>

    <!-- 历史版本 -->
    <el-dialog title="配置历史版本" :visible.sync="historyVisible" width="880px" append-to-body>
      <el-table :data="historyList" size="mini">
        <el-table-column label="生效期" align="center" width="200">
          <template slot-scope="scope">
            {{ formatDay(scope.row.effectiveFrom) }} ~ {{ scope.row.effectiveTo ? formatDay(scope.row.effectiveTo) : '长期' }}
          </template>
        </el-table-column>
        <el-table-column label="计算方式" align="center" width="110">
          <template slot-scope="scope">{{ lossModeText(scope.row.lossMode) }}</template>
        </el-table-column>
        <el-table-column label="损耗率" align="center" width="90">
          <template slot-scope="scope">{{ formatBp(scope.row.lossRate) }}</template>
        </el-table-column>
        <el-table-column label="来源" align="center" width="90">
          <template slot-scope="scope">{{ rateSourceText(scope.row.lossRateSource) }}</template>
        </el-table-column>
        <el-table-column label="电价来源" align="center" width="140">
          <template slot-scope="scope">{{ priceSourceText(scope.row.priceSource) }}</template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" align="center" show-overflow-tooltip />
        <el-table-column prop="updateUser" label="最后修改人" align="center" width="120" />
      </el-table>
    </el-dialog>
  </div>
</template>

<script>
import { getMerchant } from '@/api/merchant/merchant'
import { getChargingStationList } from '@/api/netWorkDot/netWorkDotList'
import { configPage, configDetail, configSave, configClose } from '@/api/finance/stationLoss'

import LossGuide from '../components/LossGuide.vue'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'stationLossConfig',
  components: { LossGuide },
  data() {
    return {
      guideSteps: [
        {
          title: '配置计算口径',
          lines: [
            '选站点 → 定损耗率（分母是抄见电量）→ 选出账电量口径与电价来源。',
            '合同只给一个比例时用「固定」；想按实算用「据实」；怕被多算用「取小」。'
          ],
          note: '同一生效月再保存＝就地修正；选更晚的月份＝归档旧版本并新增一版，旧账期口径不变。'
        },
        {
          title: '每月录抄表',
          lines: [
            '「关口表抄表」里录关口总表与子表读数，抄见电量＝走字×倍率。',
            '录完点「批量校验」，草稿态不能参与生单。'
          ],
          note: '站内便利店/照明等非充电用电一定要建成子表，否则电损率会虚高。'
        },
        {
          title: '生成电损单',
          lines: [
            '「站点电损对账」选账期 → 先勾「仅试算」看差异和提示，再正式生成。',
            '缺抄表、抄见小于出账、超阈值会标异常，需先处理。'
          ]
        },
        {
          title: '确认与结算',
          lines: [
            '商户确认 → 锁定入账，金额不再变动；错单走「红冲」生成相反金额的调整单。',
            '原账期已分账的差异，自动落到下个月的跨期调整单。'
          ]
        }
      ],
      searchForm: { stationId: null, merchantId: null, lossMode: null, onlyCurrent: true, page: 1, limit: 10 },
      list: [],
      total: 0,
      listLoading: false,
      tableKey: 'stationLossConfig',
      stationList: [],
      merchantList: [],
      lossModeOptions: [
        { value: 0, label: '不计' },
        { value: 1, label: '折算单价' },
        { value: 2, label: '单列科目' }
      ],
      drawerVisible: false,
      saving: false,
      form: this.emptyForm(),
      rules: {
        stationId: [{ required: true, message: '请选择站点', trigger: 'change' }],
        lossMode: [{ required: true, message: '请选择计算方式', trigger: 'change' }],
        lossRatePercent: [{ required: true, message: '请填写损耗率', trigger: 'blur' }],
        effectiveMonth: [{ required: true, message: '请选择生效月份', trigger: 'change' }]
      },
      historyVisible: false,
      historyList: []
    }
  },
  created() {
    this.initMerchant()
    this.initStationList()
    this.getLists()
  },
  methods: {
    onAdd() {
      const form = this.emptyForm()
      const d = new Date()
      form.effectiveMonth = `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}`
      this.form = form
      this.drawerVisible = true
    },
    emptyForm() {
      return {
        id: null,
        stationId: null,
        lossMode: 2,
        lossRatePercent: 8,
        lossRateSource: 1,
        lossRateMaxPercent: 15,
        degreeSource: 2,
        priceSource: 2,
        gridPrice: null,
        bearerType: 1,
        meterRequired: 1,
        effectiveMonth: '',
        remark: ''
      }
    },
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
    search() {
      this.searchForm.page = 1
      this.getLists()
    },
    resetFilter() {
      this.searchForm.stationId = null
      this.searchForm.merchantId = null
      this.searchForm.lossMode = null
      this.searchForm.onlyCurrent = true
      this.searchForm.page = 1
      this.getLists()
    },
    getLists() {
      this.listLoading = true
      configPage(this.searchForm).then(res => {
        if (res.code === 200) {
          this.list = res.data || []
          this.total = res.count || 0
        } else {
          this.$message.error(res.msg || '加载失败')
        }
        this.listLoading = false
      }).catch(() => { this.listLoading = false })
    },
    onSizeChange(val) {
      this.searchForm.limit = val
      this.getLists()
    },
    onCurrentChange(val) {
      this.searchForm.page = val
      this.getLists()
    },
    onEdit(row) {
      const form = this.emptyForm()
      form.id = row.id
      form.stationId = row.stationId
      form.lossMode = row.lossMode
      form.lossRatePercent = this.bpToPercent(row.lossRate)
      form.lossRateSource = row.lossRateSource
      form.lossRateMaxPercent = this.bpToPercent(row.lossRateMax)
      form.degreeSource = row.degreeSource
      form.priceSource = row.priceSource
      form.gridPrice = row.gridPrice
      form.bearerType = row.bearerType
      form.meterRequired = row.meterRequired
      form.effectiveMonth = this.formatMonth(row.effectiveFrom)
      form.remark = row.remark
      this.form = form
      this.drawerVisible = true
    },
    onSave() {
      this.$refs.form.validate(valid => {
        if (!valid) return
        this.saving = true
        const payload = {
          id: this.form.id || undefined,
          stationId: this.form.stationId,
          lossMode: this.form.lossMode,
          lossRate: this.percentToBp(this.form.lossRatePercent),
          lossRateSource: this.form.lossRateSource,
          lossRateMax: this.percentToBp(this.form.lossRateMaxPercent),
          degreeSource: this.form.degreeSource,
          priceSource: this.form.priceSource,
          gridPrice: this.form.priceSource === 1 ? this.form.gridPrice : null,
          bearerType: this.form.bearerType,
          meterRequired: this.form.meterRequired,
          effectiveMonth: this.form.effectiveMonth,
          remark: this.form.remark
        }
        configSave(payload).then(res => {
          this.saving = false
          if (res.code === 200) {
            this.$message.success(res.msg || '保存成功')
            this.drawerVisible = false
            this.getLists()
          } else {
            this.$message.error(res.msg || '保存失败')
          }
        }).catch(() => { this.saving = false })
      })
    },
    onClose(row) {
      this.$prompt('停用后该站点不再生成电损单，可填写停用原因', '停用配置', {
        inputPlaceholder: '停用原因（可选）',
        confirmButtonText: '确定停用',
        cancelButtonText: '取消'
      }).then(({ value }) => {
        configClose(row.stationId, value || '').then(res => {
          if (res.code === 200) {
            this.$message.success('已停用')
            this.getLists()
          } else {
            this.$message.error(res.msg || '停用失败')
          }
        })
      }).catch(() => {})
    },
    onHistory(row) {
      configDetail(row.stationId).then(res => {
        if (res.code === 200) {
          this.historyList = (res.data && res.data.history) || []
          this.historyVisible = true
        } else {
          this.$message.error(res.msg || '加载失败')
        }
      })
    },
    lossModeText(mode) {
      const map = { 0: '不计', 1: '折算单价', 2: '单列科目' }
      return map[mode] || '未知'
    },
    lossModeTag(mode) {
      if (mode === 1) return 'warning'
      if (mode === 2) return 'success'
      return 'info'
    },
    rateSourceText(v) {
      const map = { 1: '固定', 2: '据实抄表', 3: '取小' }
      return map[v] || '—'
    },
    degreeSourceText(v) {
      const map = { 1: '订单总电量', 2: '出账电量', 3: '枪侧计量' }
      return map[v] || '—'
    },
    priceSourceText(v) {
      const map = { 1: '站点配置', 2: '订单加权平均', 3: '计费方案平段' }
      return map[v] || '—'
    },
    bearerTypeText(v) {
      const map = { 1: '运营商', 2: '场地方', 3: '平台', 4: '按比例' }
      return map[v] || '—'
    },
    percentToBp(percent) {
      if (percent === null || percent === undefined || percent === '') return 0
      return Math.round(Number(percent) * 100)
    },
    bpToPercent(bp) {
      if (bp === null || bp === undefined) return 0
      return Number(bp) / 100
    },
    formatBp(bp) {
      if (bp === null || bp === undefined) return '—'
      return `${(Number(bp) / 100).toFixed(2)}%`
    },
    formatPercent(percent) {
      if (percent === null || percent === undefined) return '—'
      return `${Number(percent).toFixed(2)}%`
    },
    formatDay(value) {
      if (!value) return '—'
      const d = new Date(value)
      const m = `${d.getMonth() + 1}`.padStart(2, '0')
      const day = `${d.getDate()}`.padStart(2, '0')
      return `${d.getFullYear()}-${m}-${day}`
    },
    formatMonth(value) {
      if (!value) return ''
      const d = new Date(value)
      return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}`
    }
  }
}
</script>

<style scoped>
.tip {
  color: #909399;
  font-size: 12px;
  line-height: 18px;
}
.grid-price {
  color: #909399;
  font-size: 12px;
}
.tip-icon {
  color: #909399;
  margin-left: 2px;
  cursor: help;
}
</style>
