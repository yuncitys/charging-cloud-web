<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="电站名称">
          <el-input v-model.trim="listQuery.networkName" style="width: 180px" placeholder="请输入电站名称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="是否配置并充">
          <el-select v-model="listQuery.isMoreCharge" style="width: 150px" placeholder="全部" clearable @change="handleFilter">
            <el-option v-for="item in yesNoBoolOptions" :key="'ynb'+String(item.value)" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table
        v-loading="listLoading"
        :data="list"
        element-loading-text="加载中..."
        fit
        highlight-current-row
        style="width: 100%;"
      >
        <el-table-column label="电站 / 商户" min-width="230">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.networkName || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>归属商户</em>{{ scope.row.merchantName || '—' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="配置 / 桩数" min-width="190">
          <template slot-scope="scope">
            <div class="cell-meta">
              <span class="cell-meta__item"><em>并充</em>{{ formatConfigured(scope.row.isMoreCharge) }}</span>
              <span class="cell-meta__item"><em>已选桩数</em>{{ scope.row.selectedDeviceCount == null ? 0 : scope.row.selectedDeviceCount }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="修改时间 / 用户" width="220">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.updateTime ? parseTime(scope.row.updateTime) : '—' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>修改用户</em>{{ scope.row.updateUser || '—' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="right" width="130" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':netWorkDot:parallelCharge:edit')"
                type="primary"
                size="mini"
                @click="openConfig(scope.row)"
              >配置</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无并充配置</p>
          </div>
        </template>
      </el-table>
      <div class="pagination-container">
        <el-pagination
          :current-page="listQuery.page"
          :page-sizes="[10, 20, 30, 50]"
          :page-size="listQuery.limit"
          :total="total"
          background
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>
    <parallel-charge-config ref="configDrawer" @saved="getLists" />
  </div>
</template>

<script>
import { pageParallelCharge } from '@/api/netWorkDot/parallelCharge.js'
import ParallelChargeConfig from './components/parallelChargeConfig.vue'
import { parseTime } from '@/utils/index'
import { formatDictLabel } from '@/utils/dictionary'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'parallelChargeList',
  components: { ParallelChargeConfig },
  data() {
    return {
      listLoading: true,
      list: [],
      total: 0,
      listQuery: {
        page: 1,
        limit: 10,
        networkName: '',
        isMoreCharge: null
      },
      yesNoBoolOptions: []
    }
  },
  created() {
    this.$dict.getSelectorOptions('common_yes_no', { numeric: true }).then(list => {
      this.yesNoBoolOptions = (list || []).map(item => ({
        label: item.label,
        value: Number(item.value) === 1
      }))
    })
    this.getLists()
  },
  methods: {
    parseTime,
    formatConfigured(val) {
      const code = (val === true || val === 1 || val === '1') ? 1 : 0
      return formatDictLabel('common_yes_no', code)
    },
    buildParams() {
      const params = {
        page: this.listQuery.page,
        limit: this.listQuery.limit
      }
      const name = (this.listQuery.networkName || '').trim()
      if (name) {
        params.networkName = name
      }
      if (this.listQuery.isMoreCharge === true || this.listQuery.isMoreCharge === false) {
        params.isMoreCharge = this.listQuery.isMoreCharge
      }
      return params
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getLists()
    },
    resetFilter() {
      this.listQuery.networkName = ''
      this.listQuery.isMoreCharge = null
      this.listQuery.page = 1
      this.getLists()
    },
    getLists() {
      this.listLoading = true
      pageParallelCharge(this.buildParams()).then(res => {
        if (res && res.code === 200) {
          this.list = Array.isArray(res.data) ? res.data : []
          this.total = res.count || 0
        } else {
          this.$message.error((res && res.msg) || '获取失败')
        }
      }).catch(() => {
        this.$message.error('获取失败')
      }).finally(() => {
        this.listLoading = false
      })
    },
    openConfig(row) {
      this.$refs.configDrawer && this.$refs.configDrawer.open(row)
    },
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.getLists()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.getLists()
    }
  }
}
</script>
