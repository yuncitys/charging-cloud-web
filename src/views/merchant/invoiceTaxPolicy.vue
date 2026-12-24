<template>
  <div class="app-container">
    <el-alert
      class="page-alert"
      type="info"
      :closable="false"
      show-icon
      title="开票税率字典"
      description="这里维护给司机开票能用的税率和发票项目（税收分类编码）。商户建档时只能从这里选，选不到就开不了票；改完对之后新开的票生效，已经开出去的票不受影响。"
    />

    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="纳税人性质">
          <el-select v-model="query.taxpayerType" style="width: 160px" clearable placeholder="全部" @change="handleFilter">
            <el-option :value="1" label="小规模纳税人" />
            <el-option :value="2" label="一般纳税人" />
          </el-select>
        </el-form-item>
        <el-form-item label="费目">
          <el-select v-model="query.feeType" style="width: 130px" clearable placeholder="全部" @change="handleFilter">
            <el-option :value="1" label="电费" />
            <el-option :value="2" label="服务费" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button v-if="btnAuthen.permsVerifAuthention(':invoiceTaxPolicy:view')" type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':invoiceTaxPolicy:view')" icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':invoiceTaxPolicy:save')" type="primary" icon="el-icon-plus" @click="openForm()">新增税率</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table v-loading="listLoading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%;">
      <el-table-column label="税率 / 发票项目" min-width="260">
        <template slot="header">
          税率 / 发票项目
          <el-tooltip effect="dark" placement="top" content="一般纳税人：电费固定 13%，服务费可选 13% 或 6%；小规模：只能 1% 或 3%。13% 用「供电」口径（如 *供电*电费）；6% 用现代服务/经纪代理口径，两者不能混用。">
            <i class="el-icon-warning-outline hint-icon" />
          </el-tooltip>
        </template>
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.taxRate != null ? scope.row.taxRate + '%' : '-' }}</div>
          <div class="cell-sub">{{ scope.row.taxCode || '-' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="纳税人 / 费目" min-width="170">
        <template slot-scope="scope">
          <div class="cell-normal">{{ taxpayerText(scope.row.taxpayerType) }}</div>
          <div class="cell-sub">{{ feeText(scope.row.feeType) }}</div>
        </template>
      </el-table-column>
      <el-table-column label="有效期" min-width="200">
        <template slot="header">
          有效期
          <el-tooltip effect="dark" placement="top" content="留空表示长期有效；小规模 1% 这类阶段性优惠可以填起止日期，到期后自动不再带出。">
            <i class="el-icon-warning-outline hint-icon" />
          </el-tooltip>
        </template>
        <template slot-scope="scope">
          <span v-if="!scope.row.effectiveFrom && !scope.row.effectiveTo" class="cell-sub">长期</span>
          <span v-else class="cell-sub">{{ formatDate(scope.row.effectiveFrom) }} ~ {{ scope.row.effectiveTo ? formatDate(scope.row.effectiveTo) : '长期' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="默认" width="80" align="center">
        <template slot="header">
          默认
          <el-tooltip effect="dark" placement="top" content="同一纳税人性质与费目只能有一个默认；建档时会带出默认这一行。">
            <i class="el-icon-warning-outline hint-icon" />
          </el-tooltip>
        </template>
        <template slot-scope="scope">
          <el-tag v-if="scope.row.isDefault === 1" type="success" size="mini">默认</el-tag>
          <span v-else class="cell-sub">-</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90" align="center">
        <template slot-scope="scope">
          <el-tag :type="scope.row.status === 0 ? 'success' : 'info'" size="mini">
            {{ scope.row.status === 0 ? '启用' : '停用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160" align="right" fixed="right">
        <template slot-scope="scope">
          <div class="op-actions">
            <el-button v-if="btnAuthen.permsVerifAuthention(':invoiceTaxPolicy:save')" type="primary" size="mini" @click="openForm(scope.row)">编辑</el-button>
            <el-button
              v-if="btnAuthen.permsVerifAuthention(':invoiceTaxPolicy:save')"
              :type="scope.row.status === 0 ? 'danger' : 'success'"
              size="mini"
              @click="handleToggle(scope.row)"
            >{{ scope.row.status === 0 ? '停用' : '启用' }}</el-button>
          </div>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-document" />
          <p>暂无税率配置</p>
        </div>
      </template>
    </el-table>

    <div class="pagination-container">
      <el-pagination
        :current-page="query.page"
        :page-sizes="[10,20,50]"
        :page-size="query.limit"
        :total="total"
        background
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <el-drawer :title="form.id ? '编辑税率' : '新增税率'" :visible.sync="drawerVisible" direction="rtl" size="42%" append-to-body>
      <div style="padding: 0 24px;">
        <el-alert
          type="info"
          :closable="false"
          show-icon
          style="margin-bottom: 16px;"
          title="税率必须和发票项目搭配正确：13% 配「供电」口径，6% 配现代服务口径，配错会导致开出的发票项目与税率不符。"
        />
        <el-form ref="form" :model="form" :rules="rules" label-width="140px" size="small">
          <el-form-item label="纳税人性质" prop="taxpayerType">
            <el-radio-group v-model="form.taxpayerType">
              <el-radio :label="1">小规模纳税人</el-radio>
              <el-radio :label="2">一般纳税人</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="费目" prop="feeType">
            <el-radio-group v-model="form.feeType">
              <el-radio :label="1">电费</el-radio>
              <el-radio :label="2">服务费</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="税率(%)" prop="taxRate">
            <el-input-number v-model="form.taxRate" :min="1" :max="13" :step="1" :precision="0" style="width: 160px;" />
            <span style="margin-left: 10px; color: #909399;">{{ rateHint }}</span>
          </el-form-item>
          <el-form-item label="发票项目" prop="taxCode">
            <el-input v-model="form.taxCode" placeholder="如 *供电*电费 / *经纪代理服务*充电服务费" />
          </el-form-item>
          <el-form-item label="生效开始">
            <el-date-picker v-model="form.effectiveFrom" type="date" value-format="yyyy-MM-dd" placeholder="留空=立即生效" style="width: 100%;" />
          </el-form-item>
          <el-form-item label="生效结束">
            <el-date-picker v-model="form.effectiveTo" type="date" value-format="yyyy-MM-dd" placeholder="留空=长期有效" style="width: 100%;" />
          </el-form-item>
          <el-form-item label="设为默认">
            <el-switch v-model="form.isDefault" :active-value="1" :inactive-value="0" />
            <span style="margin-left: 10px; color: #909399;">同一纳税人性质与费目只能有一个默认</span>
          </el-form-item>
        </el-form>
        <div style="text-align: right; margin-top: 20px;">
          <el-button @click="drawerVisible = false">取消</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':invoiceTaxPolicy:save')" type="primary" @click="handleSave">保存</el-button>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import { page as getPage, save, toggle } from '@/api/merchant/invoiceTaxPolicy'
import { parseTime } from '@/utils/index'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'invoiceTaxPolicy',
  data() {
    return {
      listLoading: false,
      list: [],
      total: 0,
      query: { page: 1, limit: 20, taxpayerType: undefined, feeType: undefined },
      drawerVisible: false,
      form: {},
      rules: {
        taxpayerType: [{ required: true, message: '请选择纳税人性质', trigger: 'change' }],
        feeType: [{ required: true, message: '请选择费目', trigger: 'change' }],
        taxRate: [{ required: true, message: '请填写税率', trigger: 'change' }],
        taxCode: [{ required: true, message: '请填写发票项目', trigger: 'blur' }]
      }
    }
  },
  computed: {
    rateHint() {
      if (Number(this.form.taxpayerType) === 1) return '小规模只能填 1 或 3'
      if (Number(this.form.feeType) === 1) return '一般纳税人电费固定 13'
      return '一般纳税人服务费填 13 或 6'
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.listLoading = true
      getPage(this.query).then(res => {
        this.list = (res && res.data) || []
        this.total = (res && res.count) || 0
      }).finally(() => { this.listLoading = false })
    },
    handleFilter() {
      this.query.page = 1
      this.getList()
    },
    resetFilter() {
      this.query.taxpayerType = undefined
      this.query.feeType = undefined
      this.query.page = 1
      this.getList()
    },
    handleSizeChange(size) {
      this.query.limit = size
      this.getList()
    },
    handleCurrentChange(page) {
      this.query.page = page
      this.getList()
    },
    openForm(row) {
      this.form = row
        ? Object.assign({}, row, { isDefault: row.isDefault || 0 })
        : { taxpayerType: 2, feeType: 1, taxRate: 13, isDefault: 0, status: 0 }
      this.drawerVisible = true
    },
    handleSave() {
      this.$refs.form.validate(valid => {
        if (!valid) return
        save(this.form).then(res => {
          this.$message.success(res.msg || '保存成功')
          this.drawerVisible = false
          this.getList()
        })
      })
    },
    handleToggle(row) {
      const enable = row.status !== 0
      this.$confirm('确认' + (enable ? '启用' : '停用') + '该税率？停用后建档时不能再选到它。', '提示', { type: 'warning' }).then(() => {
        toggle(row.id, enable).then(res => {
          this.$message.success(res.msg || '操作成功')
          this.getList()
        })
      }).catch(() => {})
    },
    taxpayerText(v) {
      return { 1: '小规模纳税人', 2: '一般纳税人' }[v] || '-'
    },
    feeText(v) {
      return { 1: '电费', 2: '服务费' }[v] || '-'
    },
    formatDate(v) {
      return v ? parseTime(v, '{y}-{m}-{d}') : ''
    }
  }
}
</script>

<style scoped>
.page-alert {
  margin-bottom: 16px;
}

.hint-icon {
  color: #909399;
  font-size: 15px;
  cursor: help;
  vertical-align: middle;
}
</style>
