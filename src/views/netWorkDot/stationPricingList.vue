<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="充电站名称">
          <el-input v-model.trim="listQuery.networkName" style="width: 180px" placeholder="请输入充电站名称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="运营商户">
          <el-select v-model="listQuery.merchantId" style="width: 180px" placeholder="全部" filterable clearable @change="handleFilter">
            <el-option v-for="item in merchantList" :key="item.id" :label="item.name" :value="item.id" />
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
        <el-table-column label="充电站 / 运营商户" min-width="240">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.networkName || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>运营商户</em>{{ scope.row.merchantName || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="类型 / 状态" width="180">
          <template slot-scope="scope">
            <div class="cell-meta">
              <span class="cell-meta__item"><em>直连/互联</em>{{ formatType(scope.row.type) }}</span>
              <span class="cell-meta__item"><em>配置状态</em>{{ formatSetPrice(scope.row.isSetPrice) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="更新时间 / 用户" width="220">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.updateTime | formatDate }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>更新用户</em>{{ scope.row.updateUser || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="right" width="170" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':station:charge:carCharge:set')"
                type="primary"
                size="mini"
                @click="toPricingAddPage(scope.row)"
              >设置</el-button>
              <el-button type="primary" size="mini" @click="toPricingDetailPage(scope.row)">详情</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无电价配置</p>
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
  </div>
</template>

<script>
import { getStationPricingManagePage } from '@/api/netWorkDot/stationPricingRule.js'
import { getMerchant } from '@/api/merchant/merchant'
import { parseTime } from '@/utils/index'

/** 电价管理仅支持汽车时段计费（与后端 ruleId=2 一致） */
const RULE_ID_CAR = 2

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'stationPricingList',
  filters: {
    formatDate(time) {
      if (!time) return ''
      return parseTime(time)
    }
  },
  data() {
    return {
      listLoading: true,
      list: [],
      total: 0,
      merchantList: [],
      listQuery: {
        page: 1,
        limit: 10,
        ruleId: RULE_ID_CAR,
        type: 1,
        merchantId: '',
        networkName: ''
      }
    }
  },
  created() {
    this.getLists()
    this.getMerchantList()
  },
  methods: {
    formatSetPrice(val) {
      if (val === 1 || val === '1' || val === true) return '已配置'
      return '未配置'
    },
    formatType(val) {
      if (val === 1) return '直连'
      if (val === 2) return '互联'
      return '-'
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getLists()
    },
    resetFilter() {
      this.listQuery.networkName = ''
      this.listQuery.merchantId = ''
      this.listQuery.page = 1
      this.getLists()
    },
    getLists() {
      this.listLoading = true
      const payload = { ...this.listQuery }
      if (payload.merchantId === '') {
        delete payload.merchantId
      }
      getStationPricingManagePage(payload).then(res => {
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
    toPricingAddPage(row) {
      const stationId = row && row.id
      if (!stationId) {
        this.$message.error('缺少站点ID')
        return
      }
      const query = {
        stationId: String(stationId),
        merchantId: row.merchantId != null && row.merchantId !== '' ? String(row.merchantId) : '',
        merchantName: row.merchantName || '',
        stationName: row.networkName || '',
        ruleId: String(RULE_ID_CAR)
      }
      this.$router.push({ path: '/netWorkDot/stationPricingCarAdd', query })
    },
    toPricingDetailPage(row) {
      const stationId = row && row.id
      if (!stationId) {
        this.$message.error('缺少站点ID')
        return
      }
      this.$router.push({
        path: '/netWorkDot/stationPricingDetail',
        query: {
          stationId: String(stationId),
          stationName: row.networkName || ''
        }
      })
    },
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.getLists()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.getLists()
    },
    getMerchantList() {
      getMerchant({ roleType: 'OPERATOR', type: 1 }).then(res => {
        this.merchantList = (res && res.code === 200) ? (res.data || []) : []
      }).catch(() => {
        this.merchantList = []
      })
    }
  }
}
</script>
