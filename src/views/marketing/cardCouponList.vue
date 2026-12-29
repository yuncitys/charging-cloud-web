<template>
  <div class="app-container">
    <el-alert
      class="marketing-page-alert"
      type="info"
      :closable="false"
      show-icon
      title="卡券管理"
      description="创建抵用卡、满减券、电量卡或折扣券模板，配置面额、有效期与可用范围，供各类营销活动发放使用。"
    />

    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="卡券名称">
          <el-input v-model.trim="listQuery.cardCouponName" style="width: 180px" placeholder="请输入卡券名称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="卡券类型">
          <el-select v-model="listQuery.cardCouponType" style="width: 140px" placeholder="全部" clearable @change="handleFilter">
            <el-option v-for="item in cardCouponTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="listQuery.cancelFlag" style="width: 120px" placeholder="全部" clearable @change="handleFilter">
            <el-option v-for="item in cardCouponStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button v-if="canCreate" type="primary" icon="el-icon-plus" @click="handleCreate">新增卡券</el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="listLoading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%;">
        <el-table-column label="卡券名称 / ID" min-width="240">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.cardCouponName || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>ID</em>{{ scope.row.cardCouponId || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="类型 / 优惠" min-width="180">
          <template slot-scope="scope">
            <div class="cell-meta">
              <span class="cell-meta__item"><em>类型</em>{{ cardCouponTypeLabel(scope.row.cardCouponType) }}</span>
              <span class="cell-meta__item"><em>优惠</em>{{ deductionTypeLabel(scope.row) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="库存 / 发放" width="190">
          <template slot-scope="scope">
            <div class="cell-meta">
              <span class="cell-meta__item"><em>库存</em>{{ scope.row.stockNum || 0 }}</span>
              <span class="cell-meta__item"><em>已发</em>{{ scope.row.issuedNum || 0 }}</span>
              <span class="cell-meta__item"><em>作废</em>{{ scope.row.cancelNum || 0 }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template slot-scope="scope">
            <span :class="['cell-normal', isRowCancelled(scope.row) ? 'text-danger' : '']">
              {{ isRowCancelled(scope.row) ? '已作废' : '正常' }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="180">
          <template slot-scope="scope"><span class="cell-sub">{{ scope.row.createTime | formatDate }}</span></template>
        </el-table-column>
        <el-table-column label="操作" align="right" width="200" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button v-if="canUserCouponPage" type="primary" size="mini" @click="handleIssueDetail(scope.row)">发放明细</el-button>
              <el-dropdown v-if="hasMoreActions(scope.row)" trigger="click" @command="(cmd) => handleMoreCommand(cmd, scope.row)">
                <el-button type="primary" size="mini">更多<i class="el-icon-arrow-down el-icon--right" /></el-button>
                <el-dropdown-menu slot="dropdown">
                  <el-dropdown-item v-if="canUpdate && !isRowCancelled(scope.row)" command="edit">编辑卡券</el-dropdown-item>
                  <el-dropdown-item v-if="canIncreaseStock && !isRowCancelled(scope.row)" command="stock">增加库存</el-dropdown-item>
                  <el-dropdown-item v-if="canDetail" command="detail">卡券详情</el-dropdown-item>
                  <el-dropdown-item v-if="canCancel && !isRowCancelled(scope.row)" command="cancel" divided>作废卡券</el-dropdown-item>
                </el-dropdown-menu>
              </el-dropdown>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无卡券</p>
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

    <el-dialog title="选择卡券类型" :visible.sync="typeDialogVisible" width="560px" append-to-body>
      <div class="card-coupon-type-picker">
        <div class="card-coupon-type-picker__item" @click="openDrawer('1')">
          <i class="el-icon-bank-card card-coupon-type-picker__icon card-coupon-type-picker__icon--voucher" />
          <div>
            <div class="card-coupon-type-picker__title">抵用卡</div>
            <div class="card-coupon-type-picker__desc">按面额抵扣电费/服务费/总费用，支持使用门槛与限额</div>
          </div>
        </div>
        <div class="card-coupon-type-picker__item" @click="openDrawer('2')">
          <i class="el-icon-tickets card-coupon-type-picker__icon card-coupon-type-picker__icon--coupon" />
          <div>
            <div class="card-coupon-type-picker__title">满减券</div>
            <div class="card-coupon-type-picker__desc">满减优惠，支持电费/服务费/总费用三选一</div>
          </div>
        </div>
        <div class="card-coupon-type-picker__item" @click="openDrawer('3')">
          <i class="el-icon-lightning card-coupon-type-picker__icon card-coupon-type-picker__icon--power" />
          <div>
            <div class="card-coupon-type-picker__title">电量卡</div>
            <div class="card-coupon-type-picker__desc">面额按度数计量，使用限额与抵用卡规则一致</div>
          </div>
        </div>
        <div class="card-coupon-type-picker__item" @click="openDrawer('4')">
          <i class="el-icon-discount card-coupon-type-picker__icon card-coupon-type-picker__icon--discount" />
          <div>
            <div class="card-coupon-type-picker__title">折扣券</div>
            <div class="card-coupon-type-picker__desc">按比例折扣，支持折扣上限及使用门槛</div>
          </div>
        </div>
      </div>
    </el-dialog>

    <card-coupon-form-drawer
      :visible.sync="drawerVisible"
      :card-coupon-type="drawerCouponType"
      :card-coupon-id="editingCouponId"
      @saved="getList"
    />

    <card-coupon-detail-drawer
      :visible.sync="detailDrawerVisible"
      :card-coupon-id="detailCouponId"
      @edit="onDetailEdit"
    />

    <card-coupon-stock-drawer
      :visible.sync="stockDrawerVisible"
      :coupon="stockCoupon"
      @saved="getList"
    />
  </div>
</template>

<script>
import { cardCouponPage, cancelCardCoupon } from '@/api/marketing/marketing'
import CardCouponFormDrawer from './components/CardCouponFormDrawer'
import CardCouponDetailDrawer from './components/CardCouponDetailDrawer'
import CardCouponStockDrawer from './components/CardCouponStockDrawer'
import { getDeductionTypeLabel, getCardCouponTypeLabel, loadCardCouponTypeOptions, loadCardCouponStatusOptions } from './constants/cardCoupon'
import { MARKETING_PERMS } from './constants/marketingPermissions'
import { hasMarketingPerm } from './utils/marketingActivityAuth'
import { parseTime } from '@/utils/index'
import './styles/marketing.scss'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'cardCouponList',
  components: { CardCouponFormDrawer, CardCouponDetailDrawer, CardCouponStockDrawer },
  filters: {
    formatDate(time) {
      if (!time) return ''
      return parseTime(time)
    }
  },
  data() {
    return {
      cardCouponTypeOptions: [],
      cardCouponStatusOptions: [],
      listLoading: false,
      page: 1,
      limit: 10,
      list: [],
      total: 0,
      listQuery: {
        page: 1,
        limit: 10,
        cardCouponName: '',
        cardCouponType: '',
        cancelFlag: ''
      },
      typeDialogVisible: false,
      drawerVisible: false,
      drawerCouponType: '1',
      editingCouponId: '',
      detailDrawerVisible: false,
      detailCouponId: '',
      stockDrawerVisible: false,
      stockCoupon: {
        cardCouponId: '',
        cardCouponName: '',
        cardCouponType: '1',
        currentStock: 0
      }
    }
  },
  computed: {
    canCreate() { return hasMarketingPerm(MARKETING_PERMS.cardCouponCreate) },
    canUpdate() { return hasMarketingPerm(MARKETING_PERMS.cardCouponUpdate) },
    canDetail() { return hasMarketingPerm(MARKETING_PERMS.cardCouponDetail) },
    canCancel() { return hasMarketingPerm(MARKETING_PERMS.cardCouponCancel) },
    canIncreaseStock() { return hasMarketingPerm(MARKETING_PERMS.cardCouponIncreaseStock) },
    canUserCouponPage() { return hasMarketingPerm(MARKETING_PERMS.userCouponPage) }
  },
  created() {
    loadCardCouponTypeOptions().then(list => { this.cardCouponTypeOptions = list || [] })
    loadCardCouponStatusOptions().then(list => { this.cardCouponStatusOptions = list || [] })

    this.getList()
  },
  methods: {
    isRowCancelled(row) {
      return row && String(row.cancelFlag) === '1'
    },
    deductionTypeLabel(row) {
      return getDeductionTypeLabel(row.deductionType)
    },
    cardCouponTypeLabel(type) {
      return getCardCouponTypeLabel(type)
    },
    getList() {
      this.listLoading = true
      cardCouponPage(this.listQuery).then(res => {
        this.listLoading = false
        this.list = res.data || []
        this.total = res.count || 0
      }).catch(() => { this.listLoading = false })
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getList()
    },
    resetFilter() {
      this.listQuery.cardCouponName = ''
      this.listQuery.cardCouponType = ''
      this.listQuery.cancelFlag = ''
      this.listQuery.page = 1
      this.getList()
    },
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.limit = val
      this.getList()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.page = val
      this.getList()
    },
    handleCreate() {
      if (!this.canCreate) return
      this.editingCouponId = ''
      this.typeDialogVisible = true
    },
    openDrawer(type) {
      if (!this.canCreate) return
      this.typeDialogVisible = false
      this.drawerCouponType = type
      this.editingCouponId = ''
      this.drawerVisible = true
    },
    handleEdit(row) {
      if (!this.canUpdate) return
      if (this.isRowCancelled(row)) {
        this.$message.warning('卡券已作废，不可编辑')
        return
      }
      this.drawerCouponType = row.cardCouponType
      this.editingCouponId = row.cardCouponId
      this.drawerVisible = true
    },
    handleDetail(row) {
      if (!this.canDetail) return
      this.detailCouponId = row.cardCouponId
      this.detailDrawerVisible = true
    },
    handleIssueDetail(row) {
      if (!this.canUserCouponPage) return
      this.$router.push({
        name: 'cardCouponIssueList',
        query: {
          cardCouponId: row.cardCouponId,
          cardCouponName: row.cardCouponName
        }
      })
    },
    onDetailEdit(coupon) {
      if (!coupon) return
      this.handleEdit(coupon)
    },
    hasMoreActions(row) {
      return (this.canUpdate && !this.isRowCancelled(row)) ||
        (this.canIncreaseStock && !this.isRowCancelled(row)) ||
        this.canDetail ||
        (this.canCancel && !this.isRowCancelled(row))
    },
    handleMoreCommand(command, row) {
      if (command === 'edit') {
        this.handleEdit(row)
      } else if (command === 'detail') {
        this.handleDetail(row)
      } else if (command === 'cancel') {
        this.handleCancel(row)
      } else if (command === 'stock') {
        this.openStockDrawer(row)
      }
    },
    openStockDrawer(row) {
      if (!this.canIncreaseStock) return
      this.stockCoupon = {
        cardCouponId: row.cardCouponId,
        cardCouponName: row.cardCouponName,
        cardCouponType: row.cardCouponType,
        currentStock: row.stockNum || 0
      }
      this.stockDrawerVisible = true
    },
    handleCancel(row) {
      if (!this.canCancel) return
      this.$confirm('确认作废该卡券？未使用的用户券将同步作废。', '提示', { type: 'warning' }).then(() => {
        cancelCardCoupon(row.cardCouponId).then(res => {
          if (res.code === 200) {
            this.$message.success('作废成功')
            this.getList()
          } else {
            this.$message.error(res.msg || '作废失败')
          }
        })
      }).catch(() => {})
    }
  }
}
</script>

<style scoped>
.card-coupon-type-picker {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.card-coupon-type-picker__item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  border: 1px solid #ebeef5;
  border-radius: 10px;
  cursor: pointer;
  transition: border-color 0.2s, box-shadow 0.2s;
}
.card-coupon-type-picker__item:hover {
  border-color: #86efac;
  box-shadow: 0 2px 12px rgba(48, 176, 143, 0.12);
}
.card-coupon-type-picker__icon {
  font-size: 32px;
}
.card-coupon-type-picker__icon--voucher {
  color: #30B08F;
}
.card-coupon-type-picker__icon--coupon {
  color: #22c55e;
}
.card-coupon-type-picker__icon--power {
  color: #059669;
}
.card-coupon-type-picker__icon--discount {
  color: #22c55e;
}
.card-coupon-type-picker__title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 4px;
}
.card-coupon-type-picker__desc {
  font-size: 13px;
  color: #909399;
  line-height: 1.5;
}
</style>
