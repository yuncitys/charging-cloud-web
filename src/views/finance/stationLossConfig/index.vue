<template>
  <div class="app-container">
    <div class="filter-container">
      <el-form :inline="true" :model="searchForm" class="form left" label-width="auto">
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
        <el-form-item>
          <el-button type="primary" icon="el-icon-search" @click="search">搜索</el-button>
          <el-checkbox v-model="searchForm.onlyCurrent" style="margin-left: 12px" @change="search">
            只看当前生效版本
          </el-checkbox>
        </el-form-item>
      </el-form>

      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="口径说明：损耗率分母统一为「抄见电量」（关口总表 − 子表）。电损仅用于平台与商户/场地方的 B 端结算，不改变车主充电账单。"
        style="margin-bottom: 12px"
      />

      <el-table :key="tableKey" v-loading="listLoading" :data="list" fit highlight-current-row border style="width: 100%">
        <el-table-column type="index" width="55" label="序号" align="center">
          <template slot-scope="scope"><span>{{ scope.$index + (searchForm.page - 1) * searchForm.limit + 1 }}</span></template>
        </el-table-column>
        <el-table-column prop="stationName" label="站点" align="center" min-width="180" show-overflow-tooltip />
        <el-table-column prop="merchantName" label="归属商户" align="center" min-width="160" show-overflow-tooltip />
        <el-table-column label="计算方式" align="center" width="120">
          <template slot-scope="scope">
            <el-tag :type="lossModeTag(scope.row.lossMode)">{{ lossModeText(scope.row.lossMode) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="损耗率（抄见 / 出账口径）" align="center" width="200">
          <template slot-scope="scope">
            <span>{{ formatPercent(scope.row.lossRatePercent) }}（{{ formatPercent(scope.row.lossRateBilledPercent) }}）</span>
          </template>
        </el-table-column>
        <el-table-column label="损耗率来源" align="center" width="110">
          <template slot-scope="scope">{{ rateSourceText(scope.row.lossRateSource) }}</template>
        </el-table-column>
        <el-table-column label="告警上限" align="center" width="100">
          <template slot-scope="scope">{{ formatBp(scope.row.lossRateMax) }}</template>
        </el-table-column>
        <el-table-column label="出账电量口径" align="center" width="130">
          <template slot-scope="scope">{{ degreeSourceText(scope.row.degreeSource) }}</template>
        </el-table-column>
        <el-table-column label="电价来源" align="center" width="140">
          <template slot-scope="scope">{{ priceSourceText(scope.row.priceSource) }}</template>
        </el-table-column>
        <el-table-column label="电网成本价" align="center" width="110">
          <template slot-scope="scope">{{ scope.row.gridPrice == null ? '—' : scope.row.gridPrice }}</template>
        </el-table-column>
        <el-table-column label="承担方" align="center" width="90">
          <template slot-scope="scope">{{ bearerTypeText(scope.row.bearerType) }}</template>
        </el-table-column>
        <el-table-column label="生效期" align="center" width="200">
          <template slot-scope="scope">
            {{ formatDay(scope.row.effectiveFrom) }} ~ {{ scope.row.effectiveTo ? formatDay(scope.row.effectiveTo) : '长期' }}
          </template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="90">
          <template slot-scope="scope">
            <el-tag v-if="scope.row.isCurrent === 1" type="success">生效中</el-tag>
            <el-tag v-else type="info">历史</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="200" fixed="right">
          <template slot-scope="scope">
            <el-button size="mini" type="text" icon="el-icon-edit" @click="onEdit(scope.row)">编辑</el-button>
            <el-button size="mini" type="text" icon="el-icon-time" @click="onHistory(scope.row)">历史</el-button>
            <el-button
              v-if="scope.row.isCurrent === 1"
              size="mini"
              type="text"
              style="color: #f56c6c"
              icon="el-icon-switch-button"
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
          <el-form-item label="计算方式" prop="lossMode">
            <el-select v-model="form.lossMode" style="width: 100%">
              <el-option v-for="o in lossModeOptions" :key="'flm' + o.value" :label="o.label" :value="o.value" />
            </el-select>
            <div class="tip">②折算单价与③单列科目金额完全等价，只是呈现方式不同。</div>
          </el-form-item>
          <el-form-item label="损耗率(%)" prop="lossRatePercent">
            <el-input-number v-model="form.lossRatePercent" :min="0" :max="99.99" :precision="2" :step="0.5" style="width: 160px" />
            <span class="tip" style="margin-left: 8px">分母 = 抄见电量</span>
          </el-form-item>
          <el-form-item label="损耗率来源" prop="lossRateSource">
            <el-radio-group v-model="form.lossRateSource">
              <el-radio :label="1">固定</el-radio>
              <el-radio :label="2">据实抄表</el-radio>
              <el-radio :label="3">取小</el-radio>
            </el-radio-group>
            <div class="tip">固定：按配置率估算；据实：按抄表算，无抄表不出金额；取小：min(实测, 配置上限)</div>
          </el-form-item>
          <el-form-item label="告警上限(%)">
            <el-input-number v-model="form.lossRateMaxPercent" :min="0" :max="99.99" :precision="2" :step="0.5" style="width: 160px" />
            <span class="tip" style="margin-left: 8px">超上限单据标记异常，需人工确认</span>
          </el-form-item>
          <el-form-item label="出账电量口径" prop="degreeSource">
            <el-select v-model="form.degreeSource" style="width: 100%">
              <el-option :value="1" label="订单总电量" />
              <el-option :value="2" label="出账电量（推荐）" />
              <el-option :value="3" label="枪侧计量" />
            </el-select>
          </el-form-item>
          <el-form-item label="电价来源" prop="priceSource">
            <el-select v-model="form.priceSource" style="width: 100%">
              <el-option :value="1" label="站点配置（填电网成本价）" />
              <el-option :value="2" label="当期订单加权平均电费单价（推荐）" />
              <el-option :value="3" label="计费方案平段电费" />
            </el-select>
          </el-form-item>
          <el-form-item v-if="form.priceSource === 1" label="电网成本价" prop="gridPrice">
            <el-input-number v-model="form.gridPrice" :min="0" :precision="4" :step="0.01" style="width: 160px" />
            <span class="tip" style="margin-left: 8px">元/度</span>
          </el-form-item>
          <el-form-item label="承担方">
            <el-select v-model="form.bearerType" style="width: 100%">
              <el-option :value="1" label="运营商" />
              <el-option :value="2" label="场地方" />
              <el-option :value="3" label="平台" />
              <el-option :value="4" label="按分成比例" />
            </el-select>
          </el-form-item>
          <el-form-item label="必须抄表">
            <el-switch v-model="form.meterRequired" :active-value="1" :inactive-value="0" />
            <span class="tip" style="margin-left: 8px">开启后缺抄表只出占位单，不做估算</span>
          </el-form-item>
          <el-form-item label="生效月份" prop="effectiveMonth">
            <el-date-picker v-model="form.effectiveMonth" type="month" value-format="yyyy-MM" placeholder="选择月份" style="width: 160px" />
            <div class="tip">同一生效月再次保存为就地修正；更晚月份会归档旧版本并新增版本。</div>
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model="form.remark" type="textarea" :rows="2" maxlength="255" show-word-limit />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" :loading="saving" @click="onSave">保存</el-button>
            <el-button @click="drawerVisible = false">取消</el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-drawer>

    <!-- 历史版本 -->
    <el-dialog title="配置历史版本" :visible.sync="historyVisible" width="880px" append-to-body>
      <el-table :data="historyList" size="mini" border>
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

export default {
  name: 'StationLossConfig',
  data() {
    return {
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
</style>
