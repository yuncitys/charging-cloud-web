<template>
  <div class="app-container">
    <order-search-panel
      :list-query="listQuery"
      :time.sync="time"
      :charging-station-list="chargingStationList"
      :tags="tags"
      :pay-tags="payTags"
      :export-keys="exportKeys"
      @filter="handleFilter"
      @reset="resetSearch"
      @date-change="dateChange"
    />

    <div class="filter-container order-list-toolbar">
      <el-tabs v-if="fixedRuleId === null" v-model="activeName" type="card" @tab-click="handleClick">
        <el-tab-pane v-for="item in ruleIdList" :key="item.id" :label="item.title" :name="item.id" />
      </el-tabs>

      <div class="filter-container" style="margin: 15px 0;">
        <el-row>
          <el-col :span="1"><span style="color:#08d374;font-weight:600;font-size:15px">订单：</span></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.orderType" label="订单类型">订单类型</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.orderCode" label="业务单号">业务单号</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.payCode" label="支付单号">支付单号</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.channel" label="渠道">渠道</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.createTime" label="订单创建">订单创建</el-checkbox></el-col>
        </el-row>
        <el-row>
          <el-col :span="1"><span style="color:#08d374;font-weight:600;font-size:15px">电站：</span></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.networkName" label="电站名称">电站名称</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.deviceCode" label="桩编号">桩编号</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.devicePort" label="端口/枪号">端口/枪号</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.electricOut" label="设备类型">设备类型</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.networkAddress" label="设备地址">设备地址</el-checkbox></el-col>
        </el-row>
        <el-row>
          <el-col :span="1"><span style="color:#08d374;font-weight:600;font-size:15px">用户：</span></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.userCode" label="用户编号">用户编号</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.userName" label="用户帐号">用户帐号</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.companyName" label="企业名称">企业名称</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.plateNumber" label="车牌号">车牌号</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.phoneNumber" label="手机号">手机号</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.vinCode" label="VIN码">VIN码</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.startType" label="启动方式">启动方式</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.startCash" label="开始前余额">开始前余额</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.endCash" label="扣费后余额">扣费后余额</el-checkbox></el-col>
        </el-row>
        <el-row>
          <el-col :span="1"><span style="color:#08d374;font-weight:600;font-size:15px">充电：</span></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.orderStatus" label="充电状态">充电状态</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.startTime" label="充电开始时间">充电开始时间</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.endTime" label="充电结束时间">充电结束时间</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.actualDuration" label="实际充电时长">实际充电时长</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.hours" label="工作时长/电量">工作时长/电量</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.priceType" label="计费类型">计费类型</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.stopReason" label="停止原因">停止原因</el-checkbox></el-col>
        </el-row>
        <el-row>
          <el-col :span="1"><span style="color:#08d374;font-weight:600;font-size:15px">付款：</span></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.totalPower" label="订单电量">订单电量</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.totalPrice" label="订单原价金额">订单原价金额</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.electricityPrice" label="基础电费">基础电费</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.servicePrice" label="服务费">服务费</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.actualPrice" label="订单支付金额">订单支付金额</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.realityPayMoney" label="订单实付金额">订单实付金额</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.payStatus" label="支付状态">支付状态</el-checkbox></el-col>
          <el-col :span="2"><el-checkbox v-model="formThead.payType" label="支付方式">支付方式</el-checkbox></el-col>
        </el-row>
      </div>

      <el-table
        id="tableBox"
        :key="tableKey"
        v-loading="listLoading"
        :data="list"
        element-loading-text="拼命加载中......"
        fit
        :max-height="tableMaxHeight"
        style="width: 100%;"
        class="order-layout-table"
      >
        <el-table-column label="订单信息" min-width="260">
          <template slot-scope="scope">
            <div class="order-layout-col order-layout-col--order">
              <div v-if="formThead.orderType" class="order-layout-item"><span>类型：</span><span v-overflow-title class="order-layout-value">{{ orderTypeText(scope.row.orderType) }}</span></div>
              <div v-if="formThead.orderCode" class="order-layout-item"><span>业务单号：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.orderCode) }}</span></div>
              <div v-if="formThead.payCode" class="order-layout-item"><span>支付单号：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.payCode) }}</span></div>
              <div v-if="formThead.channel" class="order-layout-item"><span>渠道：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.userLabel) }}</span></div>
              <div v-if="formThead.createTime" class="order-layout-item"><span>订单创建：</span><span v-overflow-title class="order-layout-value">{{ scope.row.createTime | formatDate }}</span></div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="电站信息" min-width="230">
          <template slot-scope="scope">
            <div class="order-layout-col order-layout-col--station">
              <div v-if="formThead.networkName" class="order-layout-item"><span>电站名称：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.networkName) }}</span></div>
              <div v-if="formThead.deviceCode" class="order-layout-item"><span>桩编号：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.deviceCode) }}</span></div>
              <div v-if="formThead.devicePort" class="order-layout-item"><span>端口/枪号：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.devicePort) }}</span></div>
              <div v-if="formThead.electricOut" class="order-layout-item"><span>设备类型：</span><span v-overflow-title class="order-layout-value">{{ electricOutText(scope.row.electricOut) }}</span></div>
              <div v-if="formThead.networkAddress" class="order-layout-item"><span>设备地址：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.networkAddress) }}</span></div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="用户信息" min-width="260">
          <template slot-scope="scope">
            <div class="order-layout-col order-layout-col--user">
              <div v-if="formThead.userCode" class="order-layout-item"><span>用户编号：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.userCode) }}</span></div>
              <div v-if="formThead.userName" class="order-layout-item"><span>用户帐号：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.userAccount) }}</span></div>
              <div v-if="formThead.companyName" class="order-layout-item"><span>企业名称：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.companyName) }}</span></div>
              <div v-if="formThead.plateNumber" class="order-layout-item"><span>车牌号：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.plateNumber) }}</span></div>
              <div v-if="formThead.phoneNumber" class="order-layout-item"><span>手机号：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.phoneNumber) }}</span></div>
              <div v-if="formThead.vinCode" class="order-layout-item"><span>VIN码：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.vinCode) }}</span></div>
              <div v-if="formThead.startType" class="order-layout-item"><span>启动方式：</span><span v-overflow-title class="order-layout-value">{{ startTypeText(scope.row.startType) }}</span></div>
              <div v-if="formThead.startCash" class="order-layout-item"><span>开始前余额：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.userStartCash) }}</span></div>
              <div v-if="formThead.endCash" class="order-layout-item"><span>扣费后余额：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.userEndCash) }}</span></div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="充电信息" min-width="260">
          <template slot-scope="scope">
            <div class="order-layout-col order-layout-col--charge">
              <div v-if="formThead.orderStatus" class="order-layout-item"><span>充电状态：</span><span v-overflow-title class="order-layout-value">{{ orderStatusText(scope.row.orderStatus) }}</span></div>
              <div v-if="formThead.startTime" class="order-layout-item"><span>充电开始时间：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.startTimeAll) }}</span></div>
              <div v-if="formThead.endTime" class="order-layout-item"><span>充电结束时间：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.endTimeAll) }}</span></div>
              <div v-if="formThead.actualDuration" class="order-layout-item"><span>实际充电时长：</span><span v-overflow-title class="order-layout-value">{{ durationWithMinute(scope.row.actualDuration) }}</span></div>
              <div v-if="formThead.hours" class="order-layout-item"><span>工作时长/电量：</span><span v-overflow-title class="order-layout-value">{{ hoursWithUnit(scope.row.hours, scope.row.chargeMod) }}</span></div>
              <div v-if="formThead.priceType" class="order-layout-item"><span>计费类型：</span><span v-overflow-title class="order-layout-value">{{ priceTypeText(scope.row.priceType) }}</span></div>
              <div v-if="formThead.stopReason" class="order-layout-item"><span>停止原因：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.stopReason) }}</span></div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="付款详情" min-width="280">
          <template slot-scope="scope">
            <div class="order-layout-col order-layout-col--pay">
              <div v-if="formThead.totalPower" class="order-layout-item"><span>订单电量：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.totalPower) }}</span></div>
              <div v-if="formThead.totalPrice" class="order-layout-item"><span>订单原价金额：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.totalPrice) }}</span></div>
              <div v-if="formThead.electricityPrice" class="order-layout-item"><span>基础电费：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.electricityPrice) }}</span></div>
              <div v-if="formThead.servicePrice" class="order-layout-item"><span>服务费：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.servicePrice) }}</span></div>
              <div v-if="formThead.actualPrice" class="order-layout-item"><span>订单支付金额：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.actualPrice) }}</span></div>
              <div v-if="formThead.realityPayMoney" class="order-layout-item"><span>订单实付金额：</span><span v-overflow-title class="order-layout-value">{{ disp(scope.row.realityPayMoney) }}</span></div>
              <div v-if="formThead.payStatus" class="order-layout-item"><span>支付状态：</span><span v-overflow-title class="order-layout-value">{{ payStatusText(scope.row.payStatus) }}</span></div>
              <div v-if="formThead.payType" class="order-layout-item"><span>支付方式：</span><span v-overflow-title class="order-layout-value">{{ payTypeText(scope.row.payType) }}</span></div>
              <div v-if="scope.row.abnormalStatus" class="order-layout-item"><span>异常：</span><span class="order-layout-value"><el-tag size="mini" :type="abnormalTagType(scope.row.abnormalStatus)">{{ abnormalStatusText(scope.row.abnormalStatus) }}</el-tag></span></div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="190" fixed="right" align="center">
          <template slot-scope="scope">
            <div class="order-layout-actions">
              <el-button
                v-if="btnAuthen.permsVerifAuthention(orderDetailPerm)"
                size="mini"
                type="primary"
                icon="el-icon-view"
                @click="goOrderDetail(scope.row)"
              >详情</el-button>
              <el-dropdown v-if="advancedActions" size="mini" trigger="click" @command="(command) => handleCommand(command, scope.row)">
                <el-button size="mini" type="primary" icon="el-icon-d-arrow-right" style="margin-top: 8px;">更多</el-button>
                <el-dropdown-menu slot="dropdown">
                  <el-dropdown-item
                    v-if="btnAuthen.permsVerifAuthention(rulePerm(':sys:orderInfo:closeOrder')) && scope.row.orderStatus == 1"
                    command="handleCloseOrder"
                    icon="el-icon-caret-right"
                  >结束订单</el-dropdown-item>
                  <el-dropdown-item
                    v-if="btnAuthen.permsVerifAuthention(rulePerm(':sys:orderInfo:abnormalOrderSettlement')) && scope.row.orderStatus == 1"
                    command="handleAbnormalOrderSettlement"
                    icon="el-icon-warning-outline"
                  >异常结算</el-dropdown-item>
                  <el-dropdown-item
                    v-if="btnAuthen.permsVerifAuthention(':sys:orderInfo:abnormal') && scope.row.abnormalStatus == 1"
                    command="handleAbnormalOrder"
                    icon="el-icon-warning"
                  >异常处理</el-dropdown-item>
                  <el-dropdown-item
                    v-if="btnAuthen.permsVerifAuthention(rulePerm(':sys:orderInfo:orderRefund')) && showReturn(scope.row.orderStatus,scope.row.payStatus)"
                    command="handleOrderRefund"
                    icon="el-icon-money"
                  >订单退款</el-dropdown-item>
                  <el-dropdown-item command="handleOrderSplitRecord" icon="el-icon-s-operation">分账明细</el-dropdown-item>
                  <el-dropdown-item
                    v-if="btnAuthen.permsVerifAuthention(rulePerm(':order:scanOrderList:delete'))"
                    command="handleDeleteOrder"
                    icon="el-icon-delete"
                    divided
                  >删除</el-dropdown-item>
                </el-dropdown-menu>
              </el-dropdown>
            </div>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-container">
        <el-pagination
          :current-page="listQuery.page"
          :page-sizes="[10,20,30, 50]"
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
import {
  getList,
  deleteOrder,
  closeOrder,
  orderRefund,
  abnormalOrderSettlement
} from '@/api/order/scanOrderList.js'
import {
  getChargingStationList
} from '@/api/netWorkDot/netWorkDotList.js'
import {
  parseTime
} from '@/utils/index'
import { getRuleIdTabs, getDefaultRuleIdTabName, getDefaultRuleIdNumber } from '@/utils/ruleIdTabs'
import OrderSearchPanel from './components/OrderSearchPanel.vue'
import { createDefaultListQuery, sanitizeOrderListQuery } from './utils/orderListQuery.js'
import { resolveOrderDetailPermission } from '@/utils/rulePermission'

const DEFAULT_THEAD = {
  orderCode: true,
  payCode: true,
  deviceCode: true,
  userName: false,
  totalPrice: false,
  orderType: false,
  devicePort: true,
  electricityPrice: true,
  servicePrice: true,
  networkName: true,
  networkAddress: false,
  electricOut: true,
  payStatus: true,
  orderStatus: true,
  stopReason: true,
  hours: true,
  priceType: true,
  actualDuration: true,
  startTime: true,
  endTime: true,
  createTime: false,
  actualPrice: true,
  realityPayMoney: true,
  totalPower: true,
  userCode: true,
  phoneNumber: true,
  companyName: true,
  plateNumber: true,
  vinCode: true,
  startType: true,
  payType: true,
  channel: true,
  startCash: true,
  endCash: true
}

import { formatDictLabel, normalizeOrderPayMethodCode } from '@/utils/dictionary'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'scanOrderList',
  components: {
    OrderSearchPanel
  },
  filters: {
    formatDate: function(time) {
      if (!time) {
        return ''
      }
      return parseTime(time)
    }
  },
  props: {
    // 订单类型：1 扫码（默认）/ 4 互联互通
    orderType: {
      type: Number,
      default: 1
    },
    // 是否展示资金/状态机类操作（结束订单、异常结算、退款、分账明细、删除）
    advancedActions: {
      type: Boolean,
      default: true
    },
    // 列显示预设，仅作用于无本地缓存时的首次渲染
    defaultThead: {
      type: Object,
      default: null
    },
    // 固定 ruleId（如互联互通订单只有新能源汽车 rule_id=2）：设值后不展示汽车/单车 tab
    fixedRuleId: {
      type: Number,
      default: null
    }
  },
  data() {
    return {
      activeName: this.fixedRuleId != null ? String(this.fixedRuleId) : getDefaultRuleIdTabName(),
      listLoading: true,
      page: 1,
      limit: 10,
      list: [],
      total: 10,
      tableKey: 0,
      tableMaxHeight: 620,
      chargingStationList: [],
      listQuery: createDefaultListQuery(this.orderType, this.fixedRuleId != null ? this.fixedRuleId : getDefaultRuleIdNumber()),
      cacheKey: `scanOrderList:${this.orderType}`,
      formThead: { ...DEFAULT_THEAD, ...(this.defaultThead || {}) },
      payTags: [],
      tags: [],
      time: ''
    }
  },
  computed: {
    ruleIdList() {
      return getRuleIdTabs()
    },
    exportKeys() {
      return Object.keys(this.formThead).filter((k) => this.formThead[k] === true)
    },
    orderDetailPerm() {
      // 车队订单页按钮使用 :sys:fleet:orderInfo:*（与菜单迁移一致），其余订单页按当前业态取 bike/car
      return resolveOrderDetailPermission(this, this.orderType)
    }
  },
  watch: {
    formThead: {
      handler(newVal) {
        // 这里做持久化或别的业务
        window.localStorage.setItem(this.cacheKey, JSON.stringify(newVal))
      },
      deep: true // 监听内部任意属性变化
    }
  },
  mounted() {
    this.$dict.getSelector('order_type')
    this.$dict.getSelector('electric_out_type')
    this.$dict.getSelector('order_pay_method')
    this.$dict.getSelector('order_start_type')
    this.$dict.getSelector('price_type')
    this.getChargingStationList(this.activeName)
  },
  created() {
    // 进入页面时读缓存
    this.$dict.getSelectorOptions('order_status', { numeric: true }).then(list => {
      this.tags = (list || []).map(item => ({ id: item.value, title: item.label }))
    })
    this.$dict.getSelectorOptions('order_pay_status', { numeric: true }).then(list => {
      this.payTags = (list || []).map(item => ({ id: item.value, title: item.label }))
    })
    const raw = localStorage.getItem(this.cacheKey) ||
        (this.orderType === 1 ? localStorage.getItem('scanOrderList') : null)
    if (raw) {
      try {
        this.formThead = JSON.parse(raw)
      } catch (e) {
        console.warn('parse cache error', e)
      }
    }
    // 路由跳转读参数
    const orderCode = this.$route.query.orderCode
    if (orderCode !== undefined && orderCode !== '') {
      this.listQuery.orderCode = orderCode
      this.getLists()
    } else {
      this.getLists()
    }
  },
  methods: {
    disp(v) {
      if (v === null || v === undefined || v === '') {
        return '-'
      }
      return v
    },
    orderTypeText(type) {
      const label = formatDictLabel('order_type', type)
      return label === String(type) ? this.disp(type) : label
    },
    electricOutText(type) {
      const label = formatDictLabel('electric_out_type', type)
      return label === String(type) ? this.disp(type) : label
    },
    hoursWithUnit(hours, chargeMod) {
      const value = this.disp(hours)
      if (value === '-') return value
      if (chargeMod === 0 || String(chargeMod) === '0') return `${value} 分钟`
      if (chargeMod === 1 || String(chargeMod) === '1') return `${value} kw/h`
      if (chargeMod === 2 || String(chargeMod) === '2') return `${value} 元`
      return value
    },
    durationWithMinute(duration) {
      const value = this.disp(duration)
      if (value === '-') return value
      return `${value} 分钟`
    },
    startTypeText(startType) {
      const label = formatDictLabel('order_start_type', startType)
      return label === String(startType) ? this.disp(startType) : label
    },
    priceTypeText(type) {
      const label = formatDictLabel('price_type', type)
      return label === String(type) ? this.disp(type) : label
    },
    orderStatusText(status) {
      const label = this.$dict.getOrderStatus(status)
      return label === String(status) ? this.disp(status) : label
    },
    payStatusText(status) {
      return this.formatOrderPayStatus(status)
    },
    formatOrderPayStatus(status) {
      const label = formatDictLabel('order_pay_status', status)
      return label === String(status) ? this.disp(status) : label
    },
    payTypeText(payType) {
      if (!payType) return '-'
      const code = normalizeOrderPayMethodCode(payType)
      const label = formatDictLabel('order_pay_method', code)
      return label === code ? this.disp(payType) : label
    },
    goOrderDetail(row) {
      if (!row || row.id == null) {
        this.$message.warning('缺少订单 ID')
        return
      }
      this.$router.push({ path: '/order/orderDetail', query: { orderId: row.id, ruleId: String(this.listQuery.ruleId), from: this.$route.path }})
    },
    getChargingStationList(ruleId) {
      const data = {
        ruleId: ruleId
      }
      getChargingStationList(data).then(res => {
        if (res.code === 200) {
          this.chargingStationList = res.data
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    // 更多操作触发
    handleCommand(command, row) {
      switch (command) {
        case 'handleCloseOrder':
          this.closeOrder(row.id)
          break
        case 'handleAbnormalOrderSettlement':
          this.abnormalOrderSettlement(row.orderCode)
          break
        case 'handleAbnormalOrder':
          this.toAbnormalOrder(row.orderCode)
          break
        case 'handleOrderRefund':
          this.orderRefund(row.orderCode)
          break
        case 'handleOrderSplitRecord':
          this.toOrderSplitRecord(row.orderCode)
          break
        case 'handleDeleteOrder':
          this.deleteOrder(row.orderCode)
          break
        default:
          break
      }
    },
    toAbnormalOrder(orderCode) {
      this.$router.push({ path: '/order/abnormalOrderList', query: { orderCode }})
    },
    abnormalStatusText(status) {
      return { 1: '待处理', 2: '已结算', 3: '已结算', 4: '已作废', 5: '已放行' }[status] || ''
    },
    abnormalTagType(status) {
      return { 1: 'warning', 2: 'success', 3: 'success', 4: 'info', 5: 'info' }[status] || ''
    },
    // 资金流水
    toOrderSplitRecord(orderCode) {
      this.$router.push({
        name: 'orderSplitRecord',
        query: {
          bizOrderCode: orderCode
        }
      })
    },
    // 切换导航
    handleClick(tab, event) {
      this.getChargingStationList(tab.name)
      this.listQuery.ruleId = tab.name
      this.listQuery.page = 1
      this.listQuery.limit = 10
      this.getLists()
    },
    // 显示退款按钮
    showReturn(orderStatus, payStatus) {
      let flag = false
      if ((orderStatus === 2 || orderStatus === 3) && payStatus === 1) {
        flag = true
      }
      return flag
    },
    dateChange(e) {
      console.log(e)
      if (e) {
        this.listQuery.createTimeStart = e[0]
        this.listQuery.createTimeEnd = e[1]
      } else {
        this.listQuery.createTimeStart = ''
        this.listQuery.createTimeEnd = ''
      }
      this.handleFilter()
    },
    handleFilter(e) {
      this.listQuery.page = 1
      this.getLists()
    },
    resetSearch() {
      const ruleId = this.listQuery.ruleId
      this.listQuery = createDefaultListQuery(this.orderType, ruleId)
      this.time = ''
      this.listQuery.page = 1
      this.getLists()
    },
    getLists() {
      this.listLoading = true
      const listQuery = sanitizeOrderListQuery(this.listQuery)
      getList(listQuery).then(res => {
        if (res.code === 200) {
          console.log(res)
          const list = res.data || []

          this.list = list
          this.total = res.count
          this.listLoading = false
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    // 删除订单
    deleteOrder(orderCode) {
      this.$confirm('这一操作将永久删除该记录。你想继续吗?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        const data = {
          orderCode
        }
        console.log(data)
        deleteOrder(data).then(res => {
          if (res.code === 200) {
            this.$message({
              type: 'success',
              message: res.msg
            })
            this.getLists()
          } else {
            this.$message.error(res.msg)
          }
        })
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
    // 结束订单
    closeOrder(id) {
      this.$confirm('是否结束订单?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        const data = {
          id: id
        }
        closeOrder(data).then(res => {
          if (res.code === 200) {
            this.$message.success(res.msg)
            this.getLists()
          } else {
            this.$message.error(res.msg)
          }
        })
      })
    },
    abnormalOrderSettlement(orderCode) {
      this.$confirm('是否要异常结束订单?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        const data = {
          orderCode: orderCode
        }
        abnormalOrderSettlement(data).then(res => {
          if (res.code === 200) {
            this.$message.success(res.msg)
            this.getLists()
          } else {
            this.$message.error(res.msg)
          }
        })
      })
    },
    orderRefundClick(item) {
      this.$common.throttle(this.orderRefund(item.orderCode), 2000)
    },
    // 退款
    orderRefund(orderCode) {
      this.$confirm('是否确认退款?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        const data = {
          orderCode: orderCode
        }
        orderRefund(data).then(res => {
          if (res.code === 200) {
            this.$message.success(res.msg)
            this.getLists()
          } else {
            this.$message.error(res.msg)
          }
        })
      })
    },
    // 获取当前时间
    getTime() {
      var date = new Date()
      var y = date.getFullYear()
      var m = (date.getMonth() + 1 < 10 ? '0' + (date.getMonth() + 1) : date.getMonth() + 1)
      var d = (date.getDate() < 10 ? '0' + (date.getDate()) : date.getDate())
      var hh = (date.getHours() < 10 ? '0' + (date.getHours()) : date.getHours())
      var mm = (date.getMinutes() < 10 ? '0' + (date.getMinutes()) : date.getMinutes())
      var ss = (date.getSeconds() < 10 ? '0' + (date.getSeconds()) : date.getSeconds())
      return y + '-' + m + '-' + d + ' ' + hh + ':' + mm + ':' + ss
    }
  }
}

</script>

<style>
  .order-list-toolbar {
    margin-bottom: 12px;
  }

  .order-layout-table .el-table__cell {
    padding: 0 !important;
  }

  .order-layout-table .el-table__header-wrapper th .cell {
    text-align: center;
  }

  .order-layout-table .el-table__body tr:hover > td.el-table__cell {
    background-color: #fff !important;
  }

  .order-layout-table.el-table--enable-row-hover .el-table__body tr:hover > td,
  .order-layout-table .el-table__body tr.hover-row > td,
  .order-layout-table .el-table__body tr.current-row > td,
  .order-layout-table .el-table__body tr.current-row:hover > td {
    background-color: #fff !important;
  }

  .order-layout-col {
    padding: 10px 0;
    background: #fff;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }

  .order-layout-title {
    font-size: 14px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 10px;
  }

  .order-layout-item {
    font-size: 14px;
    color: #000;
    line-height: 20px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    width: 100%;
    text-align: left;
    display: flex;
    align-items: center;
  }

  .order-layout-item > span:first-child {
    color: #909399;
    width: auto;
    flex-shrink: 0;
    margin-right: 6px;
    text-align: left;
  }

  /* 同一分组内标签按最长字段对齐，分组间独立宽度（仅标签） */
  .order-layout-col--order .order-layout-item > span:first-child { width: 70px; }
  .order-layout-col--station .order-layout-item > span:first-child { width: 70px; }
  .order-layout-col--user .order-layout-item > span:first-child { width: 84px; }
  .order-layout-col--charge .order-layout-item > span:first-child { width: 98px; }
  .order-layout-col--pay .order-layout-item > span:first-child { width: 98px; }

  .order-layout-value {
    color: #000 !important;
    flex: 1;
    text-align: left;
    display: block;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .order-layout-actions {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

</style>
