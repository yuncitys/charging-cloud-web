<template>
  <div class="app-container">
    <loss-guide title="抄表操作引导" :steps="guideSteps" />
    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="子表为选配：只录关口总表时，抄见电量 = 总表电量，不做扣减。站内有便利店/照明/其他商户用电，请另录一条「子表」，否则损耗率会偏高。"
      style="margin-bottom: 12px"
    />
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" :model="searchForm" class="filter-form" @submit.native.prevent="search">
        <el-form-item label="账期">
          <el-date-picker
            v-model="searchForm.periodKey"
            type="month"
            value-format="yyyy-MM"
            placeholder="选择月份"
            style="width: 150px"
            @change="onPeriodChange"
          />
        </el-form-item>
        <el-form-item label="站点">
          <el-select v-model="searchForm.stationId" clearable filterable placeholder="全部" style="width: 220px" @change="onStationChange">
            <el-option v-for="s in stationList" :key="s.id" :label="s.networkName" :value="s.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="表角色">
          <el-select v-model="searchForm.meterRole" clearable placeholder="全部" style="width: 140px">
            <el-option :value="1" label="关口总表" />
            <el-option :value="2" label="子表" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" clearable placeholder="全部" style="width: 120px">
            <el-option :value="0" label="草稿" />
            <el-option :value="1" label="已校验" />
            <el-option :value="2" label="已作废" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:meter:page')" type="primary" icon="el-icon-search" @click="search">查询</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:meter:page')" icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:meter:save')" type="primary" icon="el-icon-plus" @click="onAdd">录入抄表</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:meter:import')" type="primary" icon="el-icon-upload2" @click="onOpenImport">导入 Excel</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:meter:validate')"
            type="primary"
            icon="el-icon-check"
            :disabled="!searchForm.stationId"
            @click="onValidate"
          >批量校验</el-button>
        </el-form-item>
      </el-form>

      <div v-if="searchForm.stationId" class="kpi-row">
        <el-card shadow="never" class="kpi-card">
          <div class="kpi-label">关口总表电量
            <el-tooltip content="站内所有关口总表的本月抄见电量合计" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </div>
          <div class="kpi-value">{{ formatDegree(aggregate.mainDegree) }} 度</div>
        </el-card>
        <el-card shadow="never" class="kpi-card">
          <div class="kpi-label">子表电量（扣减）
            <el-tooltip content="便利店/照明等非充电用电，会把从总表里扣掉" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </div>
          <div class="kpi-value">{{ formatDegree(aggregate.subDegree) }} 度</div>
        </el-card>
        <el-card shadow="never" class="kpi-card">
          <div class="kpi-label">抄见电量 M = 总表 − 子表
            <el-tooltip content="也就是你从电网实际买了多少电，电损计算的分母" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </div>
          <div class="kpi-value kpi-strong">{{ formatDegree(aggregate.meterDegree) }} 度</div>
        </el-card>
        <el-card shadow="never" class="kpi-card">
          <div class="kpi-label">记录 / 未校验</div>
          <div class="kpi-value">{{ aggregate.readingCount || 0 }} / {{ aggregate.draftCount || 0 }}</div>
        </el-card>
      </div>

      <el-table :key="tableKey" v-loading="listLoading" :data="list" fit highlight-current-row style="width: 100%">
        <el-table-column prop="periodKey" label="账期" align="center" width="90" />
        <el-table-column prop="stationName" label="站点" align="center" min-width="150" show-overflow-tooltip />
        <el-table-column prop="meterNo" label="电表编号" align="center" min-width="120" show-overflow-tooltip />
        <el-table-column align="center" width="100">
          <template slot="header">
            表角色
            <el-tooltip content="关口总表＝电网进来的总表；子表＝站内非充电用电，计算时要扣掉。" placement="top">
              <i class="el-icon-question tip-icon" />
            </el-tooltip>
          </template>
          <template slot-scope="scope">
            <span class="cell-normal">{{ scope.row.meterRole === 2 ? '子表' : '关口总表' }}</span>
          </template>
        </el-table-column>
        <el-table-column align="center" width="90">
          <template slot="header">
            倍率
            <el-tooltip content="抄见电量 = 走字 × 倍率" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </template>
          <template slot-scope="scope">{{ scope.row.ratio }}</template>
        </el-table-column>
        <el-table-column prop="startReading" label="期初读数" align="center" width="100" />
        <el-table-column prop="endReading" label="期末读数" align="center" width="100" />
        <el-table-column align="center" width="90">
          <template slot="header">
            走字
            <el-tooltip content="期末读数 − 期初读数" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </template>
          <template slot-scope="scope">{{ scope.row.diffReading }}</template>
        </el-table-column>
        <el-table-column align="center" width="120">
          <template slot="header">
            抄见电量(度)
            <el-tooltip content="走字 × 倍率，即这块表本期实际用电量" placement="top"><i class="el-icon-question tip-icon" /></el-tooltip>
          </template>
          <template slot-scope="scope">{{ scope.row.meterDegree }}</template>
        </el-table-column>
        <el-table-column label="抄表日" align="center" width="120">
          <template slot-scope="scope">{{ formatDay(scope.row.readingDate) }}</template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="100">
          <template slot-scope="scope">
            <span class="cell-normal">{{ scope.row.statusText || statusText(scope.row.status) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="190" fixed="right">
          <template slot-scope="scope">
            <template v-if="scope.row.status !== 2">
              <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:meter:save')" size="mini" type="primary" @click="onEdit(scope.row)">编辑</el-button>
              <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:meter:invalid')" size="mini" type="danger" @click="onInvalid(scope.row)">作废</el-button>
            </template>
            <el-button v-else-if="btnAuthen.permsVerifAuthention(':web:stationLoss:meter:invalid')" size="mini" type="warning" @click="onRestore(scope.row)">恢复</el-button>
            <el-button v-if="scope.row.attachmentUrl && btnAuthen.permsVerifAuthention(':web:stationLoss:meter:attachment')" size="mini" type="primary" @click="onViewAttachment(scope.row)">凭证</el-button>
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

    <!-- 录入 -->
    <el-drawer title="录入关口表抄表" :visible.sync="drawerVisible" direction="rtl" size="480px" append-to-body>
      <div style="padding: 0 20px 40px">
        <el-form ref="form" :model="form" :rules="rules" label-width="110px" size="small">
          <el-form-item label="站点" prop="stationId">
            <el-select v-model="form.stationId" filterable placeholder="请选择站点" style="width: 100%">
              <el-option v-for="s in stationList" :key="s.id" :label="s.networkName" :value="s.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="账期" prop="periodKey">
            <el-date-picker v-model="form.periodKey" type="month" value-format="yyyy-MM" style="width: 100%" />
          </el-form-item>
          <el-form-item label="电表编号" prop="meterNo">
            <el-input v-model="form.meterNo" maxlength="64" placeholder="如 1#关口表" />
          </el-form-item>
          <el-form-item prop="meterRole">
            <span slot="label">表角色
              <el-tooltip content="关口总表＝电网总表（交电费按它）；子表＝站内便利店/照明等非充电用电（要扣掉）。" placement="top">
                <i class="el-icon-question tip-icon" />
              </el-tooltip>
            </span>
            <el-radio-group v-model="form.meterRole">
              <el-radio :label="1">关口总表</el-radio>
              <el-radio :label="2">子表（扣减）</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="计量类型">
            <el-select v-model="form.meterType" style="width: 100%">
              <el-option :value="1" label="高压关口" />
              <el-option :value="2" label="低压总表" />
              <el-option :value="3" label="台变低压侧" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <span slot="label">倍率
              <el-tooltip content="电表带互感器时的变比，没有就填 1。抄见电量 = 走字 × 倍率。" placement="top">
                <i class="el-icon-question tip-icon" />
              </el-tooltip>
            </span>
            <el-input-number v-model="form.ratio" :min="0.0001" :precision="4" :step="1" style="width: 100%" />
          </el-form-item>
          <el-form-item label="期初读数" prop="startReading">
            <el-input-number v-model="form.startReading" :min="0" :precision="4" :step="1" style="width: 100%" />
          </el-form-item>
          <el-form-item label="期末读数" prop="endReading">
            <el-input-number v-model="form.endReading" :min="0" :precision="4" :step="1" style="width: 100%" />
          </el-form-item>
          <el-form-item>
            <span slot="label">预估电量
              <el-tooltip content="按你填的读数实时算出来的抄见电量，保存前后都可以对一下。" placement="top">
                <i class="el-icon-question tip-icon" />
              </el-tooltip>
            </span>
            <span class="kpi-strong">{{ previewDegree }} 度</span>
          </el-form-item>
          <el-form-item label="抄表日">
            <el-date-picker v-model="form.readingDate" type="date" value-format="yyyy-MM-dd" style="width: 100%" />
          </el-form-item>
          <el-form-item label="凭证地址">
            <el-input v-model="form.attachmentUrl" maxlength="500" placeholder="抄表单/照片 URL（可选）" />
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model="form.remark" type="textarea" :rows="2" maxlength="255" show-word-limit />
          </el-form-item>
          <el-form-item>
            <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:meter:save')" type="primary" :loading="saving" @click="onSave">保存</el-button>
            <el-button @click="drawerVisible = false">取消</el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-drawer>

    <!-- 导入 -->
    <el-dialog title="导入关口表抄表" :visible.sync="importVisible" width="760px" append-to-body>
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="填好后上传即可，单行出错不影响其它行；账期取下方所选月份。"
        style="margin-bottom: 12px"
      />
      <div class="import-toolbar">
        <span class="import-label">导入账期</span>
        <el-date-picker v-model="importPeriodKey" type="month" value-format="yyyy-MM" placeholder="账期" style="width: 160px" />
        <el-button v-if="btnAuthen.permsVerifAuthention(':web:stationLoss:meter:template')" type="primary" icon="el-icon-download" @click="onDownloadTemplate">下载导入模板</el-button>
        <span class="import-hint">模板含表头与一行示例，按列填写后上传</span>
      </div>
      <el-upload
        v-loading.fullscreen.lock="uploading"
        drag
        :multiple="false"
        :show-file-list="false"
        :http-request="onUpload"
        accept=".xls,.xlsx"
        action=""
      >
        <i class="el-icon-upload" />
        <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
      </el-upload>
      <div v-if="importResult" style="margin-top: 12px">
        <el-alert
          :type="importResult.failCount ? 'warning' : 'success'"
          :closable="false"
          show-icon
          :title="`共 ${importResult.totalRows} 行，成功 ${importResult.successCount} 行，失败 ${importResult.failCount} 行`"
        />
        <el-table v-if="importResult.errors && importResult.errors.length" :data="importResult.errors" size="mini" style="margin-top: 8px" max-height="260">
          <el-table-column prop="rowNo" label="行号" width="80" align="center" />
          <el-table-column prop="meterNo" label="电表编号" width="160" align="center" />
          <el-table-column prop="message" label="失败原因" align="center" show-overflow-tooltip />
        </el-table>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import XLSX from 'xlsx'
import { getChargingStationList } from '@/api/netWorkDot/netWorkDotList'
import {
  meterPage, meterSave, meterValidate, meterInvalid, meterRestore, meterAggregate, meterImport
} from '@/api/finance/stationLoss'

function currentMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}`
}

import LossGuide from '../components/LossGuide.vue'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'stationLossMeter',
  components: { LossGuide },
  data() {
    return {
      guideSteps: [
        {
          title: '选账期与站点',
          lines: ['顶部选月份 + 站点，页面会实时算出本站「总表 − 子表」的抄见电量。']
        },
        {
          title: '录关口总表与子表',
          lines: [
            '点「录入抄表」，表角色选关口总表或子表，填期初/期末读数和倍率。',
            '也可以下载模板用「导入 Excel」批量录。'
          ],
          note: '子表是便利店、照明等非充电用电，不扣会把电损算高。'
        },
        {
          title: '批量校验',
          lines: ['录完点「批量校验」，只有已校验的记录才会参与电损单生成。'],
          note: '期末读数小于期初（换表）请先作废再按新表分两段录。'
        }
      ],
      searchForm: {
        periodKey: currentMonth(),
        stationId: null,
        meterRole: null,
        status: null,
        page: 1,
        limit: 10
      },
      list: [],
      total: 0,
      listLoading: false,
      tableKey: 'stationLossMeter',
      stationList: [],
      aggregate: {},
      drawerVisible: false,
      saving: false,
      form: this.emptyForm(),
      rules: {
        stationId: [{ required: true, message: '请选择站点', trigger: 'change' }],
        periodKey: [{ required: true, message: '请选择账期', trigger: 'change' }],
        meterNo: [{ required: true, message: '请填写电表编号', trigger: 'blur' }],
        startReading: [{ required: true, message: '请填写期初读数', trigger: 'blur' }],
        endReading: [{ required: true, message: '请填写期末读数', trigger: 'blur' }]
      },
      importVisible: false,
      importPeriodKey: currentMonth(),
      importResult: null,
      uploading: false
    }
  },
  computed: {
    previewDegree() {
      const diff = Number(this.form.endReading || 0) - Number(this.form.startReading || 0)
      if (!diff || diff <= 0) return '0.0000'
      return (diff * Number(this.form.ratio || 1)).toFixed(4)
    }
  },
  created() {
    this.initStationList()
    this.getLists()
  },
  methods: {
    emptyForm() {
      return {
        id: null,
        stationId: null,
        periodKey: currentMonth(),
        meterNo: '',
        meterRole: 1,
        meterType: 1,
        ratio: 1,
        startReading: 0,
        endReading: 0,
        readingDate: '',
        attachmentUrl: '',
        remark: ''
      }
    },
    initStationList() {
      getChargingStationList({}).then(res => {
        if (res.code === 200) this.stationList = res.data || []
      }).catch(() => { this.stationList = [] })
    },
    onPeriodChange() {
      this.searchForm.page = 1
      this.getLists()
      this.loadAggregate()
    },
    onStationChange() {
      this.searchForm.page = 1
      this.getLists()
      this.loadAggregate()
    },
    search() {
      this.searchForm.page = 1
      this.getLists()
      this.loadAggregate()
    },
    resetFilter() {
      this.searchForm.periodKey = currentMonth()
      this.searchForm.stationId = null
      this.searchForm.meterRole = null
      this.searchForm.status = null
      this.searchForm.page = 1
      this.search()
    },
    loadAggregate() {
      if (!this.searchForm.stationId || !this.searchForm.periodKey) {
        this.aggregate = {}
        return
      }
      meterAggregate({ stationId: this.searchForm.stationId, periodKey: this.searchForm.periodKey }).then(res => {
        this.aggregate = res.code === 200 ? (res.data || {}) : {}
      }).catch(() => { this.aggregate = {} })
    },
    getLists() {
      this.listLoading = true
      meterPage(this.searchForm).then(res => {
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
    onAdd() {
      const form = this.emptyForm()
      form.stationId = this.searchForm.stationId
      form.periodKey = this.searchForm.periodKey || currentMonth()
      this.form = form
      this.drawerVisible = true
    },
    onEdit(row) {
      const form = this.emptyForm()
      Object.keys(form).forEach(k => { if (row[k] !== undefined) form[k] = row[k] })
      form.stationId = row.stationId
      form.periodKey = row.periodKey
      form.readingDate = row.readingDate ? this.formatDay(row.readingDate) : ''
      this.form = form
      this.drawerVisible = true
    },
    onSave() {
      this.$refs.form.validate(valid => {
        if (!valid) return
        this.saving = true
        const payload = { ...this.form }
        delete payload.id
        meterSave(payload).then(res => {
          this.saving = false
          if (res.code === 200) {
            this.$message.success(res.msg || '保存成功')
            this.drawerVisible = false
            this.getLists()
            this.loadAggregate()
          } else {
            this.$message.error(res.msg || '保存失败')
          }
        }).catch(() => { this.saving = false })
      })
    },
    onValidate() {
      meterValidate({ stationId: this.searchForm.stationId, periodKey: this.searchForm.periodKey }).then(res => {
        if (res.code === 200) {
          this.$message.success(res.msg || '校验通过')
          this.getLists()
          this.loadAggregate()
        } else {
          this.$message.error(res.msg || '校验失败')
        }
      })
    },
    onInvalid(row) {
      this.$confirm(`确认作废「${row.meterNo}」该账期抄表？作废后可重新录入。`, '提示', { type: 'warning' })
        .then(() => meterInvalid(row.id))
        .then(res => {
          if (res.code === 200) {
            this.$message.success('已作废')
            this.getLists()
            this.loadAggregate()
          } else {
            this.$message.error(res.msg || '作废失败')
          }
        }).catch(() => {})
    },
    onRestore(row) {
      meterRestore(row.id).then(res => {
        if (res.code === 200) {
          this.$message.success('已恢复为草稿')
          this.getLists()
        } else {
          this.$message.error(res.msg || '恢复失败')
        }
      })
    },
    onOpenImport() {
      this.importPeriodKey = this.searchForm.periodKey || this.importPeriodKey
      this.importResult = null
      this.importVisible = true
    },
    onDownloadTemplate() {
      const headers = ['站点ID', '站点名称', '电表编号', '表角色', '计量类型', '倍率', '期初读数', '期末读数', '抄表日', '备注']
      const example = {
        '站点ID': '1403',
        '站点名称': '宝安机场测试汽车充电站',
        '电表编号': '1#关口表',
        '表角色': '关口总表',
        '计量类型': '高压关口',
        '倍率': '40',
        '期初读数': '3000',
        '期末读数': '3500',
        '抄表日': `${this.importPeriodKey || ''}-28`,
        '备注': '示例行，可删除'
      }
      const sheet = XLSX.utils.json_to_sheet([example], { header: headers })
      sheet['!cols'] = headers.map(h => ({ wch: h === '站点名称' ? 28 : 14 }))
      const book = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(book, sheet, '抄表导入')
      XLSX.writeFile(book, `关口表抄表导入模板_${this.importPeriodKey || 'yyyy-MM'}.xlsx`)
    },
    onUpload(file) {
      if (!this.importPeriodKey) {
        this.$message.error('请先选择账期')
        return
      }
      const param = new FormData()
      param.append('file', file.file)
      this.uploading = true
      this.importResult = null
      meterImport(param, this.importPeriodKey).then(res => {
        this.uploading = false
        if (res.code === 200) {
          this.importResult = res.data || {}
          this.getLists()
          this.loadAggregate()
        } else {
          this.$message.error(res.msg || '导入失败')
        }
      }).catch(() => { this.uploading = false })
    },
    onViewAttachment(row) {
      window.open(row.attachmentUrl)
    },
    meterTypeText(v) {
      const map = { 1: '高压关口', 2: '低压总表', 3: '台变低压侧' }
      return map[v] || '—'
    },
    sourceText(v) {
      const map = { 1: '手工', 2: 'Excel导入', 3: '采集' }
      return map[v] || '—'
    },
    statusText(v) {
      const map = { 0: '草稿', 1: '已校验', 2: '已作废' }
      return map[v] || '未知'
    },
    statusTag(v) {
      if (v === 1) return 'success'
      if (v === 2) return 'info'
      return 'warning'
    },
    formatDegree(value) {
      if (value === null || value === undefined) return '0.0000'
      return Number(value).toFixed(4)
    },
    formatDay(value) {
      if (!value) return ''
      const d = new Date(value)
      const m = `${d.getMonth() + 1}`.padStart(2, '0')
      const day = `${d.getDate()}`.padStart(2, '0')
      return `${d.getFullYear()}-${m}-${day}`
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
}
.import-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}
.import-label {
  color: #606266;
  font-size: 13px;
}
.import-hint {
  color: #909399;
  font-size: 12px;
}
.tip-icon {
  color: #909399;
  margin-left: 2px;
  cursor: help;
}
</style>
