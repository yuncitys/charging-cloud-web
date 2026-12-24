<template>
  <div class="app-container">
    <el-alert
      class="page-alert"
      type="info"
      :closable="false"
      show-icon
      title="商户开票档案"
      description="这里维护商户给司机开票时用的抬头、税号和税率。资料填全后提交审核，审核通过该商户才能给司机开票；开票渠道是平台统一配置的，不用在这里重复填。"
    />

    <div v-if="pendingStats.pending > 0" class="pending-bar">
      <i class="el-icon-warning-outline pending-bar__icon" />
      <div class="pending-bar__text">
        <div class="pending-bar__title">
          有 {{ pendingStats.pending }} 条开票档案待审核<template v-if="pendingStats.oldestDays > 0">（最久已等 {{ pendingStats.oldestDays }} 天）</template>
        </div>
        <div class="pending-bar__desc">商户提交后需审核通过才能给司机开票<template v-if="pendingStats.pendingConfirm > 0">；另有 {{ pendingStats.pendingConfirm }} 个档案等待商户确认</template></div>
      </div>
      <el-button v-if="canAudit" type="warning" size="mini" @click="showPending">去处理</el-button>
    </div>

    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent="handleFilter">
        <el-form-item label="关键词">
          <el-input v-model.trim="listQuery.keyword" style="width: 220px" placeholder="商户名称 / 销方抬头 / 税号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="档案状态">
          <el-select v-model="listQuery.status" style="width: 150px" clearable placeholder="全部" @change="handleFilter">
            <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button v-if="canAudit" :disabled="!selection.length" icon="el-icon-s-check" @click="handleBatchAudit(true)">批量通过</el-button>
          <el-button v-if="canAudit" :disabled="!selection.length" icon="el-icon-close" @click="handleBatchAudit(false)">批量驳回</el-button>
          <el-button v-if="canSubmit" :disabled="!selection.length" icon="el-icon-s-promotion" @click="handleBatchSubmit">
            批量提交审核{{ selection.length ? '（' + selection.length + '）' : '' }}
          </el-button>
          <el-button v-if="canView" icon="el-icon-download" :loading="exportLoading" @click="handleExport">导出</el-button>
          <el-button icon="el-icon-setting" @click="$router.push('/finance/invoiceChannel')">渠道配置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table v-loading="listLoading" :data="list" fit highlight-current-row style="width: 100%;" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="50" align="center" />
      <el-table-column label="商户 / 销方" min-width="220">
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.merchantName || '-' }}</div>
          <div class="cell-meta cell-meta--stack">
            <span class="cell-meta__item"><em>销方抬头</em>{{ scope.row.sellerName || '-' }}</span>
            <span class="cell-meta__item"><em>纳税人识别号</em>{{ scope.row.sellerTaxNo || '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="纳税人 / 税率" width="180" align="center">
        <template slot="header">
          纳税人 / 税率
          <el-tooltip effect="dark" placement="top" content="一般纳税人电费固定 13%、服务费可选 13% 或 6%；小规模电费与服务费只能 1% 或 3%。税率只能取税率字典中的值，改动后需重新审核。">
            <i class="el-icon-warning-outline hint-icon" />
          </el-tooltip>
        </template>
        <template slot-scope="scope">
          <div class="cell-normal">{{ scope.row.taxpayerType === 1 ? '小规模' : (scope.row.taxpayerType === 2 ? '一般纳税人' : '-') }}</div>
          <div class="cell-meta cell-meta--stack">
            <span class="cell-meta__item"><em>电费税率</em>{{ scope.row.elecTaxRate != null ? scope.row.elecTaxRate + '%' : '-' }}</span>
            <span class="cell-meta__item"><em>服务费税率</em>{{ scope.row.svcTaxRate != null ? scope.row.svcTaxRate + '%' : '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="状态 / 渠道" width="220" align="center">
        <template slot="header">
          状态 / 渠道
          <el-tooltip effect="dark" placement="top" content="待补全：资料未填全；待确认：已建档等商户确认；待审核：等运营审核；已生效：可正常开票；已停用：该商户暂不能开票。">
            <i class="el-icon-warning-outline hint-icon" />
          </el-tooltip>
        </template>
        <template slot-scope="scope">
          <div class="cell-normal">{{ statusText(scope.row.status) }}</div>
          <div class="cell-meta cell-meta--stack">
            <span class="cell-meta__item"><em>开票渠道</em>{{ scope.row.channelName || '-' }}</span>
            <span class="cell-meta__item"><em>更新</em>{{ (scope.row.updateTime | formatDate) || '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="250" align="right" fixed="right">
        <template slot-scope="scope">
          <div class="op-actions">
            <el-button v-if="canView" type="primary" size="mini" @click="openProfile(scope.row)">维护</el-button>
            <el-button
              v-if="Number(scope.row.status) === 1 && canAudit"
              type="success"
              size="mini"
              plain
              @click="handleRowAudit(scope.row)"
            >审核</el-button>
            <el-button size="mini" icon="el-icon-key" @click="toLoginConfig(scope.row)">渠道登录</el-button>
          </div>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-document" />
          <p>暂无商户开票档案</p>
        </div>
      </template>
    </el-table>

    <div class="pagination-container">
      <el-pagination
        :current-page="listQuery.page"
        :page-sizes="[10,20,30,50]"
        :page-size="listQuery.limit"
        :total="total"
        background
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <InvoiceProfileDialog ref="profileDialog" @saved="getList" />
  </div>
</template>

<script>
import { page as getProfilePage, batchSubmit, pendingCount, auditBatch } from '@/api/merchant/invoiceProfile'
import { parseTime } from '@/utils/index'
import InvoiceProfileDialog from './components/InvoiceProfileDialog'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'merchantInvoiceProfile',
  components: { InvoiceProfileDialog },
  filters: {
    formatDate: function(time) {
      if (!time) return ''
      return parseTime(time)
    }
  },
  data() {
    return {
      listLoading: false,
      list: [],
      selection: [],
      exportLoading: false,
      pendingStats: { pending: 0, oldestDays: 0, pendingConfirm: 0 },
      total: 0,
      listQuery: { page: 1, limit: 10, keyword: '', status: undefined },
      statusOptions: [
        { label: '待补全', value: 0 },
        { label: '待审核', value: 1 },
        { label: '已生效', value: 2 },
        { label: '已停用', value: 3 }
      ]
    }
  },
  computed: {
    canView() {
      return this.btnAuthen.permsVerifAuthention(':merchantInvoiceProfile:view')
    },
    canSubmit() {
      return this.btnAuthen.permsVerifAuthention(':merchantInvoiceProfile:submit')
    },
    canAudit() {
      return this.btnAuthen.permsVerifAuthention(':merchantInvoiceProfile:audit')
    }
  },
  created() {
    // 站内信/列表提示条跳转带来 status 参数
    const status = this.$route && this.$route.query ? this.$route.query.status : undefined
    if (status !== undefined && status !== null && status !== '') {
      this.listQuery.status = Number(status)
    }
    this.getList()
    this.loadPendingStats()
  },
  methods: {
    getList() {
      this.listLoading = true
      // 空值不要提交（后端按 Integer 解析 status，传 undefined/空串会 400）
      const payload = { page: this.listQuery.page, limit: this.listQuery.limit }
      if (this.listQuery.keyword) {
        payload.keyword = this.listQuery.keyword
      }
      if (this.listQuery.status !== undefined && this.listQuery.status !== null && this.listQuery.status !== '') {
        payload.status = this.listQuery.status
      }
      getProfilePage(payload).then(res => {
        this.list = (res && res.data) || []
        this.total = (res && res.count) || 0
      }).finally(() => { this.listLoading = false })
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getList()
    },
    resetFilter() {
      this.listQuery.keyword = ''
      this.listQuery.status = undefined
      this.listQuery.page = 1
      this.getList()
    },
    handleSizeChange(size) {
      this.listQuery.limit = size
      this.getList()
    },
    handleCurrentChange(page) {
      this.listQuery.page = page
      this.getList()
    },
    handleRowAudit(row) {
      this.$confirm('确认通过「' + (row.sellerName || row.merchantName) + '」的开票档案？通过后该商户即可开票', '审核通过', {
        type: 'warning',
        distinguishCancelAndClose: true,
        confirmButtonText: '通过',
        cancelButtonText: '驳回'
      }).then(() => {
        this.doBatchAudit([row.id], true, '')
      }).catch(action => {
        if (action !== 'cancel') return
        this.$prompt('请填写驳回原因（会显示给提交人）', '审核驳回', {
          inputValidator: value => (value ? true : '驳回必须填写原因')
        }).then(({ value }) => {
          this.doBatchAudit([row.id], false, value)
        }).catch(() => {})
      })
    },
    handleSelectionChange(rows) {
      this.selection = rows || []
    },
    loadPendingStats() {
      pendingCount().then(res => {
        const data = (res && res.data) || {}
        this.pendingStats = {
          pending: Number(data.pending) || 0,
          oldestDays: Number(data.oldestDays) || 0,
          pendingConfirm: Number(data.pendingConfirm) || 0
        }
      }).catch(() => {
        this.pendingStats = { pending: 0, oldestDays: 0 }
      })
    },
    showPending() {
      this.listQuery.status = 1
      this.listQuery.page = 1
      this.getList()
    },
    /** 批量审核：只处理「待审核」的档案 */
    handleBatchAudit(pass) {
      const ids = this.selection.filter(r => Number(r.status) === 1).map(r => r.id)
      if (!ids.length) {
        this.$message.warning('所选档案都不是「待审核」状态，无需审核')
        return
      }
      if (pass) {
        this.$confirm('确认通过所选 ' + ids.length + ' 条开票档案？通过后商户即可开票', '批量审核', { type: 'warning' }).then(() => {
          this.doBatchAudit(ids, true, '')
        }).catch(() => {})
        return
      }
      this.$prompt('请填写驳回原因（会显示给提交人）', '批量驳回', {
        inputValidator: value => (value ? true : '驳回必须填写原因')
      }).then(({ value }) => {
        this.doBatchAudit(ids, false, value)
      }).catch(() => {})
    },
    doBatchAudit(ids, pass, remark) {
      auditBatch(ids, pass, remark).then(res => {
        this.$alert(res.msg || '审核完成', '审核结果', {
          type: (res.data && res.data.failures && res.data.failures.length) ? 'warning' : 'success'
        })
        this.getList()
        this.loadPendingStats()
      })
    },
    /** 批量提交审核：只挑「待补全」的档案，失败的会给原因 */
    handleBatchSubmit() {
      const ids = this.selection.filter(r => Number(r.status) === 0).map(r => r.id)
      if (!ids.length) {
        this.$message.warning('所选档案都不是「待补全」状态，无需提交')
        return
      }
      this.$confirm('确认提交所选 ' + ids.length + ' 条开票档案审核？', '批量提交审核', { type: 'warning' }).then(() => {
        batchSubmit(ids).then(res => {
          this.$alert(res.msg || '提交完成', '提交结果', {
            type: (res.data && res.data.failures && res.data.failures.length) ? 'warning' : 'success',
            dangerouslyUseHTMLString: false
          })
          this.getList()
          this.loadPendingStats()
        })
      }).catch(() => {})
    },
    /** 导出当前筛选结果（按筛选条件取全量） */
    handleExport() {
      const payload = { page: 1, limit: 500 }
      if (this.listQuery.keyword) {
        payload.keyword = this.listQuery.keyword
      }
      if (this.listQuery.status !== undefined && this.listQuery.status !== null && this.listQuery.status !== '') {
        payload.status = this.listQuery.status
      }
      this.exportLoading = true
      getProfilePage(payload).then(res => {
        const list = (res && res.data) || []
        if (!list.length) {
          this.$message.warning('当前筛选条件没有可导出的数据')
          return
        }
        this.doExport(list)
        if ((res && res.count) > list.length) {
          this.$message.warning('数据超过 500 条，本次只导出前 500 条，请缩小筛选范围')
        }
      }).finally(() => { this.exportLoading = false })
    },
    doExport(list) {
      const header = ['商户名称', '销方抬头', '纳税人识别号', '纳税人性质', '电费税率', '服务费税率', '开票渠道', '状态', '更新时间']
      const rows = list.map(r => [
        r.merchantName || '',
        r.sellerName || '',
        r.sellerTaxNo || '',
        r.taxpayerType === 1 ? '小规模纳税人' : (r.taxpayerType === 2 ? '一般纳税人' : ''),
        r.elecTaxRate != null ? r.elecTaxRate + '%' : '',
        r.svcTaxRate != null ? r.svcTaxRate + '%' : '',
        r.channelName || '',
        this.statusText(r.status),
        r.updateTime || ''
      ])
      import('@/vendor/Export2Excel').then(excel => {
        excel.export_json_to_excel({ header: header, data: rows, filename: '商户开票档案' })
      })
    },
    /** 跳到渠道登录授权页并带上税号 */
    toLoginConfig(row) {
      if (!row.sellerTaxNo) {
        this.$message.warning('该商户还没有销方税号，先补全档案')
        return
      }
      this.$router.push({
        path: '/finance/invoiceLoginConfig',
        query: { taxNumber: row.sellerTaxNo }
      })
    },
    openProfile(row) {
      this.$refs.profileDialog.open({ id: row.merchantId, name: row.merchantName })
    },
    statusText(status) {
      const map = { 0: '待补全', 1: '待审核', 2: '已生效', 3: '已停用', 4: '待确认' }
      return map[status] || '-'
    },
    statusTagType(status) {
      const map = { 0: 'info', 1: 'warning', 2: 'success', 3: 'danger' }
      return map[status] || 'info'
    }
  }
}
</script>

<style scoped>
.filter-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.page-alert {
  margin-bottom: 16px;
}

.pending-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  margin-bottom: 16px;
  border-radius: 4px;
  background: #fdf6ec;
  border: 1px solid #faecd8;
}

.pending-bar__icon {
  color: #e6a23c;
  font-size: 18px;
}

.pending-bar__text {
  flex: 1;
  line-height: 1.5;
}

.pending-bar__title {
  color: #b88230;
  font-weight: 500;
}

.pending-bar__desc {
  color: #909399;
  font-size: 12px;
}

.filter-row > .el-button + .el-button {
  margin-left: 0;
}

.hint-icon {
  color: #909399;
  font-size: 15px;
  cursor: help;
  vertical-align: middle;
}
</style>
