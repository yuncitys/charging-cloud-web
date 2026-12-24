<template>
  <div class="app-container fleet-hitlog-page">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="日期范围">
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="yyyy-MM-dd"
            style="width: 260px"
            :clearable="false"
            @change="search"
          />
        </el-form-item>
        <el-form-item label="车队">
          <el-select v-model="query.fleetId" placeholder="全部" clearable filterable style="width: 170px" @change="search">
            <el-option v-for="f in fleetOptions" :key="f.id" :label="f.name" :value="f.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="场景">
          <el-select v-model="query.scene" placeholder="全部" clearable style="width: 130px" @change="search">
            <el-option value="START_CHECK" label="下单拒绝" />
            <el-option value="AUTO_STOP" label="自动停充" />
          </el-select>
        </el-form-item>
        <el-form-item label="命中类型">
          <el-select v-model="query.hitType" placeholder="全部" clearable style="width: 140px" @change="search">
            <el-option value="STATION" label="站点不在范围" />
            <el-option value="TIME" label="非允许时段" />
            <el-option value="SINGLE" label="单次限额" />
            <el-option value="DAY" label="日限额" />
            <el-option value="MONTH" label="月限额" />
          </el-select>
        </el-form-item>
        <el-form-item label="司机账号">
          <el-input v-model="query.userAccount" placeholder="请输入司机账号" clearable style="width: 150px" @keyup.enter.native="search" />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="search">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table v-loading="loading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%">
      <el-table-column prop="createTime" label="命中时间" width="170">
        <template slot-scope="scope"><span class="cell-sub">{{ scope.row.createTime || '-' }}</span></template>
      </el-table-column>
      <el-table-column label="司机 / 车队" min-width="220">
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.userAccount || '-' }}</div>
          <div class="cell-meta">
            <span class="cell-meta__item"><em>车队</em>{{ scope.row.fleetName || '未编队' }}</span>
            <span class="cell-meta__item"><em>所属机构</em>{{ scope.row.orgName || '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="场景 / 类型" min-width="190">
        <template slot-scope="scope">
          <div :class="['cell-normal', scope.row.scene === 'AUTO_STOP' ? 'text-danger' : '']">
            {{ scope.row.scene === 'AUTO_STOP' ? '自动停充' : (scope.row.scene === 'START_CHECK' ? '下单拒绝' : '-') }}
          </div>
          <div class="cell-meta">
            <span class="cell-meta__item"><em>命中类型</em>{{ hitTypeText(scope.row.hitType) }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="reason" label="命中原因" min-width="240" show-overflow-tooltip />
      <el-table-column prop="orderCode" label="订单号" width="200" show-overflow-tooltip />
      <el-table-column label="设备 / 枪口" width="180">
        <template slot-scope="scope">
          <div class="cell-normal">{{ scope.row.deviceCode || '-' }}</div>
          <div class="cell-meta">
            <span class="cell-meta__item"><em>枪口</em>{{ scope.row.devicePort || '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-document" />
          <p>暂无命中日志</p>
        </div>
      </template>
    </el-table>

    <div class="pagination-container">
      <el-pagination
        :current-page="query.page"
        :page-size="query.limit"
        :page-sizes="[10, 20, 50, 100]"
        :total="total"
        background
        layout="total, sizes, prev, pager, next"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>
  </div>
</template>

<script>
import { getFleetPage } from '@/api/enterpriseFleet/fleet'
import { getFleetPolicyHitPage } from '@/api/enterpriseFleet/policy'

function dayStr(offset) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default {
  name: 'ChargingFleetHitLog',
  data() {
    return {
      dateRange: [dayStr(-6), dayStr(0)],
      query: { page: 1, limit: 20, fleetId: null, scene: null, hitType: null, userAccount: '' },
      list: [],
      total: 0,
      loading: false,
      fleetOptions: []
    }
  },
  created() {
    this.loadOptions()
    this.loadList()
  },
  methods: {
    loadOptions() {
      getFleetPage({ page: 1, limit: 200 }).then(res => {
        if (res.code === 200) this.fleetOptions = res.data || []
      }).catch(() => {})
    },
    loadList() {
      this.loading = true
      const range = this.dateRange || []
      const params = Object.assign({}, this.query, {
        startDate: range[0],
        endDate: range[1]
      })
      getFleetPolicyHitPage(params).then(res => {
        this.loading = false
        if (res.code === 200) {
          this.list = res.data || []
          this.total = res.count || 0
        } else {
          this.$message.error(res.msg || '查询失败')
        }
      }).catch(() => { this.loading = false })
    },
    search() {
      this.query.page = 1
      this.loadList()
    },
    resetQuery() {
      this.dateRange = [dayStr(-6), dayStr(0)]
      this.query = { page: 1, limit: this.query.limit, fleetId: null, scene: null, hitType: null, userAccount: '' }
      this.loadList()
    },
    handleSizeChange(val) {
      this.query.limit = val
      this.loadList()
    },
    handleCurrentChange(val) {
      this.query.page = val
      this.loadList()
    },
    hitTypeText(type) {
      return {
        STATION: '站点不在范围',
        TIME: '非允许时段',
        SINGLE: '单次限额',
        DAY: '日限额',
        MONTH: '月限额'
      }[type] || (type || '-')
    }
  }
}
</script>

<style scoped>
.pagination-container {
  margin-top: 10px;
  text-align: right;
}
</style>
