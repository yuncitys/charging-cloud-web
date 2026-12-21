<template>
  <div class="order-detail-page app-container">
    <div class="toolbar">
      <el-button icon="el-icon-back" size="small" type="primary" @click="goBack">返回</el-button>
    </div>

    <div v-loading="detailLoading" class="detail-body">
      <template v-if="orderInfo && orderInfo.id != null">
        <!-- 订单信息 -->
        <el-card class="block-card" shadow="never">
          <div class="block-title">订单信息</div>
          <el-row :gutter="16" class="kv-grid">
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">类型</span>
              <span class="kv-value">{{ orderTypeText(orderInfo.orderType) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">业务单号</span>
              <span class="kv-value">{{ disp(orderInfo.orderCode) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">支付单号</span>
              <span class="kv-value">{{ disp(orderInfo.payCode) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">渠道</span>
              <span class="kv-value">{{ disp(orderInfo.userLabel) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">订单创建</span>
              <span class="kv-value">{{ formatDt(orderInfo.createTime) }}</span>
            </el-col>
          </el-row>
        </el-card>

        <!-- 电站 / 设备 -->
        <el-card class="block-card" shadow="never">
          <div class="block-title">电站信息</div>
          <el-row :gutter="16" class="kv-grid">
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">电站名称</span>
              <span class="kv-value">{{ disp(orderInfo.networkName) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">桩编号</span>
              <span class="kv-value">{{ disp(orderInfo.deviceCode) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">端口/枪号</span>
              <span class="kv-value">{{ disp(orderInfo.devicePort) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">设备地址</span>
              <span class="kv-value">{{ disp(orderInfo.networkAddress) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">设备类型</span>
              <span class="kv-value">{{ electricOutText(orderInfo.electricOut) }}</span>
            </el-col>
          </el-row>
        </el-card>

        <!-- 用户 -->
        <el-card class="block-card" shadow="never">
          <div class="block-title">用户信息</div>
          <el-row :gutter="16" class="kv-grid">
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">用户编号</span>
              <span class="kv-value">{{ disp(orderInfo.userCode) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">用户帐号</span>
              <span class="kv-value">{{ disp(orderInfo.userAccount) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">企业名称</span>
              <span class="kv-value">{{ disp(orderInfo.companyName) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">车牌号</span>
              <span class="kv-value">{{ disp(orderInfo.plateNumber) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">手机号</span>
              <span class="kv-value">{{ disp(orderInfo.phoneNumber) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">VIN码</span>
              <span class="kv-value">{{ disp(orderInfo.vinCode) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">启动方式</span>
              <span class="kv-value">{{ startTypeText(orderInfo.startType) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">开始前余额</span>
              <span class="kv-value">{{ moneyText(orderInfo.userStartCash) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">扣费后余额</span>
              <span class="kv-value">{{ moneyText(orderInfo.userEndCash) }}</span>
            </el-col>
          </el-row>
        </el-card>

        <!-- 充电信息 -->
        <el-card class="block-card" shadow="never">
          <div class="block-title">充电信息</div>
          <el-row :gutter="16" class="kv-grid">
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">充电状态</span>
              <span class="kv-value">{{ orderStatusText(orderInfo.orderStatus) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">充电开始时间</span>
              <span class="kv-value">{{ formatDt(orderInfo.startTimeAll || orderInfo.startTime) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">充电结束时间</span>
              <span class="kv-value">{{ formatDt(orderInfo.endTimeAll || orderInfo.endTime) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">实际充电时长</span>
              <span class="kv-value">{{ durationText(orderInfo.actualDuration) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">工作时长/电量</span>
              <span class="kv-value">{{ hoursWithUnit(orderInfo.hours, orderInfo.chargeMod) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">停止原因</span>
              <span class="kv-value">{{ disp(orderInfo.stopReason) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">计费类型</span>
              <span class="kv-value">{{ priceTypeText(orderInfo.priceType) }}</span>
            </el-col>
          </el-row>
        </el-card>

        <!-- 付款详情 -->
        <el-card class="block-card" shadow="never">
          <div class="block-title">付款详情</div>
          <el-row :gutter="16" class="kv-grid">
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">订单电量</span>
              <span class="kv-value">{{ powerText(orderInfo.totalPower) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">订单原价金额</span>
              <span class="kv-value">{{ moneyText(orderInfo.totalPrice) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">基础电费</span>
              <span class="kv-value">{{ moneyText(orderInfo.electricityPrice) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">基础服务费</span>
              <span class="kv-value">{{ moneyText(orderInfo.servicePrice) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">订单支付金额</span>
              <span class="kv-value">{{ moneyText(orderInfo.actualPrice) }}</span>
            </el-col>
            <el-col v-if="settlementInfo" :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">优惠合计</span>
              <span class="kv-value discount-amount">-{{ moneyText(settlementInfo.totalDiscountAmount) }}</span>
            </el-col>
            <el-col v-if="settlementInfo" :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">折后应付</span>
              <span class="kv-value">{{ moneyText(settlementInfo.payableAmount) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">订单实付金额</span>
              <span class="kv-value">{{ moneyText(orderInfo.realityPayMoney) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">支付状态</span>
              <span class="kv-value">{{ payStatusText(orderInfo.payStatus) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">支付方式</span>
              <span class="kv-value">{{ payTypeText(orderInfo.payType) }}</span>
            </el-col>
          </el-row>
        </el-card>

        <!-- 优惠明细 -->
        <el-card v-if="hasMarketingDiscount" class="block-card" shadow="never">
          <div class="block-title">优惠明细</div>
          <el-row :gutter="16" class="kv-grid discount-summary">
            <el-col :xs="24" :sm="12" :md="6" class="kv-item">
              <span class="kv-label">生效方式</span>
              <span class="kv-value">{{ settlementInfo.effectiveTypeLabel || '—' }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="6" class="kv-item">
              <span class="kv-label">活动优惠</span>
              <span class="kv-value">-{{ moneyText(settlementInfo.totalActivityDiscountAmount) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="6" class="kv-item">
              <span class="kv-label">卡券优惠</span>
              <span class="kv-value">-{{ moneyText(settlementInfo.totalCouponDiscountAmount) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="6" class="kv-item">
              <span class="kv-label">优惠合计</span>
              <span class="kv-value discount-amount">-{{ moneyText(settlementInfo.totalDiscountAmount) }}</span>
            </el-col>
          </el-row>
          <el-table :data="discountList" size="small" border class="discount-table">
            <el-table-column type="index" width="50" label="序号" align="center" />
            <el-table-column prop="discountTypeLabel" label="优惠类型" align="center" width="100" />
            <el-table-column prop="discountName" label="名称" align="center" min-width="140" show-overflow-tooltip />
            <el-table-column label="卡券类型" align="center" width="100">
              <template slot-scope="scope">
                <span v-if="scope.row.discountType === 'COUPON'">{{ scope.row.couponTypeLabel || '—' }}</span>
                <span v-else-if="scope.row.discountType === 'DISCOUNT'">{{ scope.row.activityTypeLabel || '—' }}</span>
                <span v-else>—</span>
              </template>
            </el-table-column>
            <el-table-column prop="chargedDiscountAmount" label="电费优惠(元)" align="center" width="110" />
            <el-table-column prop="serviceDiscountAmount" label="服务费优惠(元)" align="center" width="120" />
            <el-table-column prop="totalDiscountAmount" label="合计(元)" align="center" width="90" />
            <el-table-column prop="discountDetail" label="说明" align="center" min-width="160" show-overflow-tooltip />
          </el-table>
        </el-card>

        <!-- 异常信息 -->
        <el-card v-if="abnormalInfo" class="block-card" shadow="never">
          <div class="block-title">异常信息</div>
          <el-row :gutter="16" class="kv-grid">
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">异常状态</span>
              <span class="kv-value">
                <el-tag size="mini" :type="abnormalInfo.status === 1 ? 'warning' : 'success'">{{ abnormalStatusText(abnormalInfo.status) }}</el-tag>
              </span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">异常类型</span>
              <span class="kv-value">{{ abnormalInfo.abnormalType || '—' }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">检测来源/时间</span>
              <span class="kv-value">{{ abnormalInfo.detectSource || '—' }} / {{ formatDt(abnormalInfo.detectTime) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">上报电量</span>
              <span class="kv-value">{{ abnormalInfo.reportedPower == null ? '—' : abnormalInfo.reportedPower + ' 度' }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">上报金额</span>
              <span class="kv-value">{{ moneyText(abnormalInfo.reportedAmount) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">容量/来源</span>
              <span class="kv-value">{{ abnormalInfo.deviceCapacityW || '—' }}W / {{ abnormalInfo.capacitySource || '—' }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">电表起止</span>
              <span class="kv-value">{{ abnormalInfo.meterStart == null ? '—' : abnormalInfo.meterStart }} → {{ abnormalInfo.meterEnd == null ? '—' : abnormalInfo.meterEnd }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">计算/结算金额</span>
              <span class="kv-value">{{ moneyText(abnormalInfo.calcAmount) }} / {{ moneyText(abnormalInfo.settleAmount) }}</span>
            </el-col>
            <el-col :xs="24" :sm="12" :md="8" class="kv-item">
              <span class="kv-label">结算阶段/重试</span>
              <span class="kv-value">{{ abnormalInfo.settleStage || '—' }} / {{ abnormalInfo.settleRetryCount || 0 }} 次</span>
            </el-col>
            <el-col :xs="24" :sm="24" :md="24" class="kv-item">
              <span class="kv-label">异常原因</span>
              <span class="kv-value">{{ abnormalInfo.abnormalReason || '—' }}</span>
            </el-col>
            <el-col v-if="abnormalInfo.lastError" :xs="24" :sm="24" :md="24" class="kv-item">
              <span class="kv-label">最近失败</span>
              <span class="kv-value">{{ abnormalInfo.lastError }}</span>
            </el-col>
          </el-row>
          <el-table v-if="abnormalLogs && abnormalLogs.length" :data="abnormalLogs" size="mini" border style="margin-top: 12px;">
            <el-table-column prop="action" label="动作" width="130" />
            <el-table-column prop="reason" label="原因" min-width="200" show-overflow-tooltip />
            <el-table-column prop="operatorName" label="操作人" width="120" />
            <el-table-column label="时间" width="170">
              <template slot-scope="scope">{{ formatDt(scope.row.createTime) }}</template>
            </el-table-column>
          </el-table>
          <div v-if="abnormalInfo.status === 1" style="margin-top: 10px;">
            <el-button size="mini" type="warning" @click="goAbnormalHandle">去处理</el-button>
          </div>
        </el-card>

        <!-- 充电明细 -->
        <el-card class="block-card charge-details" shadow="never">
          <div class="block-title">充电明细（分段计费）</div>
          <el-table :data="chargeDetails" style="width: 100%" size="small" border>
            <el-table-column prop="timeFrame" label="充电时段" align="center">
              <template slot-scope="scope">
                <span v-if="scope.row.timeFrame == '0'">尖</span>
                <span v-else-if="scope.row.timeFrame == '1'">峰</span>
                <span v-else-if="scope.row.timeFrame == '2'">平</span>
                <span v-else-if="scope.row.timeFrame == '3'">谷</span>
                <span v-else>{{ scope.row.timeFrame }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="timeInterval" label="计费区间" align="center" />
            <el-table-column prop="electricityPrice" label="电费单价(元/度)" align="center" />
            <el-table-column prop="servicePrice" label="服务费单价(元/度)" align="center" />
            <el-table-column prop="electric" label="充电度数(度)" align="center" />
            <el-table-column prop="electricityCharge" label="电费(元)" align="center" />
            <el-table-column prop="serviceCharge" label="服务费(元)" align="center" />
          </el-table>
        </el-card>

        <!-- 过程曲线 -->
        <div v-if="canViewCharts" class="charts-block">
          <div class="block-title charts-block-title">过程曲线</div>
          <div v-loading="chartsLoading">
            <order-trend-chart
              title="功率折线图"
              unit="瓦"
              :hint="isCarOrder ? '说明：车端功率为实时电压×车端电流估算，桩端上报可能存在误差，仅供排查参考。' : ''"
              :times="chartTimes"
              :series-list="seriesPower"
            />
            <template v-if="isCarOrder">
              <el-row :gutter="16">
                <el-col :xs="24" :lg="12">
                  <order-trend-chart
                    title="电压折线图"
                    unit="伏"
                    :times="chartTimes"
                    :series-list="seriesVoltage"
                  />
                </el-col>
                <el-col :xs="24" :lg="12">
                  <order-trend-chart
                    title="电流折线图"
                    unit="安培"
                    :times="chartTimes"
                    :series-list="seriesCurrent"
                  />
                </el-col>
              </el-row>
              <order-trend-chart
                title="SOC 折线图"
                unit="%"
                :times="chartTimes"
                :series-list="seriesSoc"
              />
              <order-trend-chart
                title="温度折线图"
                unit="度"
                :times="chartTimes"
                :series-list="seriesTemperature"
              />
            </template>
          </div>
        </div>
      </template>
      <div v-else-if="!detailLoading" class="detail-empty">未找到订单或缺少 orderId / orderCode 参数</div>
    </div>
  </div>
</template>

<script>
import { findOrderInfoById, findOrderInfoByOrderCode, findDevicePowerDetails } from '@/api/order/scanOrderList.js'
import { getOrderExpenseInfo } from '@/api/orderExpenseInfo/orderExpenseInfo.js'
import { getAbnormalDetail, markAbnormal } from '@/api/order/abnormalOrder.js'
import { parseTime } from '@/utils/index'
import { formatDictLabel, normalizeOrderPayMethodCode } from '@/utils/dictionary'
import OrderTrendChart from './OrderTrendChart.vue'

const RULE_CAR = 2

function axisTime(t) {
  if (t == null || t === '') return ''
  const s = typeof t === 'string' ? t : parseTime(t, '{y}-{m}-{d} {h}:{i}:{s}')
  if (s && s.length >= 19) return s.slice(11, 19)
  return s || ''
}

function toNum(v) {
  if (v == null || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

function pickNum(row, keys) {
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i]
    if (row[k] != null && row[k] !== '') return toNum(row[k])
  }
  return null
}

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'orderDetail',
  components: { OrderTrendChart },
  data() {
    return {
      detailLoading: false,
      chartsLoading: false,
      orderInfo: {},
      chargeDetails: [],
      abnormalInfo: null,
      abnormalLogs: [],
      chartTimes: [],
      chartRawList: []
    }
  },
  computed: {
    canMarkAbnormal() {
      return this.orderInfo && this.orderInfo.orderStatus === 3 && !this.abnormalInfo &&
        this.btnAuthen.permsVerifAuthention(':sys:orderInfo:abnormal')
    },
    orderId() {
      const q = this.$route.query || {}
      const id = q.orderId != null && q.orderId !== '' ? q.orderId : q.id
      return id != null && id !== '' ? Number(id) : NaN
    },
    orderCode() {
      const q = this.$route.query || {}
      const code = q.orderCode
      return code != null && String(code).trim() !== '' ? String(code).trim() : ''
    },
    isCarOrder() {
      return this.orderInfo.ruleId === RULE_CAR
    },
    canViewCharts() {
      return this.btnAuthen && this.btnAuthen.permsVerifAuthention(this.rulePerm(':sys:orderInfo:findDevicePowerDetails'))
    },
    settlementInfo() {
      return this.orderInfo && this.orderInfo.settlementInfo ? this.orderInfo.settlementInfo : null
    },
    discountList() {
      return (this.orderInfo && this.orderInfo.discountList) ? this.orderInfo.discountList : []
    },
    hasMarketingDiscount() {
      if (!this.settlementInfo) return false
      if (this.discountList.length > 0) return true
      const total = Number(this.settlementInfo.totalDiscountAmount)
      return Number.isFinite(total) && total > 0
    },
    seriesPower() {
      return [{
        name: '功率',
        data: this.chartRawList.map(i => toNum(i.power)),
        color: '#70C6E8'
      }]
    },
    seriesVoltage() {
      return [{
        name: '电压',
        data: this.chartRawList.map(i => toNum(i.voltage)),
        color: '#70C6E8'
      }]
    },
    seriesCurrent() {
      return [{
        name: '电流',
        data: this.chartRawList.map(i => toNum(i.electricity)),
        color: '#70C6E8'
      }]
    },
    seriesSoc() {
      return [{
        name: 'SOC',
        data: this.chartRawList.map(i => pickNum(i, ['soc', 'SOC', 'carSoc'])),
        color: '#70C6E8'
      }]
    },
    seriesTemperature() {
      const list = this.chartRawList
      const env = list.map(r => pickNum(r, ['envTemperature', 'envTemp']))
      const port = list.map(r => pickNum(r, ['portTemperature', 'portTemp']))
      return [
        { name: '环境温度', data: env, color: '#94a3b8' },
        { name: '枪线温度', data: port, color: '#52c41a' }
      ]
    }
  },
  watch: {
    '$route.query.orderId'() {
      this.bootstrap()
    },
    '$route.query.id'() {
      this.bootstrap()
    },
    '$route.query.orderCode'() {
      this.bootstrap()
    }
  },
  created() {
    this.$dict.getSelector('order_type')
    this.$dict.getSelector('electric_out_type')
    this.$dict.getSelector('order_status')
    this.$dict.getSelector('order_pay_status')
    this.$dict.getSelector('order_pay_method')
    this.$dict.getSelector('order_start_type')
    this.$dict.getSelector('price_type')
    this.$dict.getSelector('device_rule')
    this.bootstrap()
  },
  methods: {
    disp(v) {
      if (v == null || v === '') return '—'
      return v
    },
    formatDt(t) {
      if (t == null || t === '') return '—'
      return parseTime(t, '{y}-{m}-{d} {h}:{i}:{s}') || '—'
    },
    ruleLabel(ruleId) {
      const label = formatDictLabel('device_rule', ruleId)
      return label === String(ruleId) ? this.disp(ruleId) : label
    },
    orderTypeText(t) {
      const label = formatDictLabel('order_type', t)
      return label === String(t) ? this.disp(t) : label
    },
    payStatusText(s) {
      const label = formatDictLabel('order_pay_status', s)
      return label === String(s) ? this.disp(s) : label
    },
    orderStatusText(status) {
      const label = this.$dict.getOrderStatus(status)
      return label === String(status) ? this.disp(status) : label
    },
    payTypeText(payType) {
      if (!payType) return '—'
      const code = normalizeOrderPayMethodCode(payType)
      const label = formatDictLabel('order_pay_method', code)
      return label === code ? this.disp(payType) : label
    },
    startTypeText(startType) {
      const label = formatDictLabel('order_start_type', startType)
      return label === String(startType) ? this.disp(startType) : label
    },
    priceTypeText(p) {
      const label = formatDictLabel('price_type', p)
      return label === String(p) ? this.disp(p) : label
    },
    electricOutText(type) {
      const label = formatDictLabel('electric_out_type', type)
      return label === String(type) ? this.disp(type) : label
    },
    durationText(v) {
      if (v == null || v === '') return '—'
      return `${v} 分钟`
    },
    powerText(v) {
      if (v == null || v === '') return '—'
      return `${v} 度`
    },
    moneyText(v) {
      if (v == null || v === '') return '—'
      return `${v} 元`
    },
    hoursWithUnit(hours, chargeMod) {
      if (hours == null || hours === '') return '—'
      if (chargeMod === 0 || String(chargeMod) === '0') return `${hours} 分钟`
      if (chargeMod === 1 || String(chargeMod) === '1') return `${hours} kw/h`
      if (chargeMod === 2 || String(chargeMod) === '2') return `${hours} 元`
      return String(hours)
    },
    goBack() {
      if (window.history.length > 1) {
        this.$router.go(-1)
      } else {
        const ruleId = Number(this.$route && this.$route.query && this.$route.query.ruleId)
        this.$router.push(ruleId === 2 ? '/order/carScanOrderList' : '/order/bikeScanOrderList')
      }
    },
    bootstrap() {
      if (this.orderCode) {
        this.loadDetailByOrderCode()
        return
      }
      if (!Number.isFinite(this.orderId)) {
        this.orderInfo = {}
        this.chargeDetails = []
        this.chartRawList = []
        this.chartTimes = []
        return
      }
      this.loadDetail()
    },
    loadDetailByOrderCode() {
      this.detailLoading = true
      findOrderInfoByOrderCode({ orderCode: this.orderCode }).then(res => {
        this.detailLoading = false
        if (res.code === 200 && res.data) {
          this.orderInfo = res.data
          const code = this.orderInfo.orderCode || this.orderCode
          if (code) {
            this.loadExpense(code)
            this.loadAbnormal(code)
            if (this.canViewCharts) {
              this.loadCharts(code)
            }
          }
        } else {
          this.orderInfo = {}
          this.$message.error(res.msg || '加载订单详情失败')
        }
      }).catch(() => {
        this.detailLoading = false
        this.orderInfo = {}
      })
    },
    loadDetail() {
      this.detailLoading = true
      findOrderInfoById({ orderId: this.orderId }).then(res => {
        this.detailLoading = false
        if (res.code === 200 && res.data) {
          this.orderInfo = res.data
          const code = this.orderInfo.orderCode
          if (code) {
            this.loadExpense(code)
            this.loadAbnormal(code)
            if (this.canViewCharts) {
              this.loadCharts(code)
            }
          }
        } else {
          this.orderInfo = {}
          this.$message.error(res.msg || '加载订单详情失败')
        }
      }).catch(() => {
        this.detailLoading = false
        this.orderInfo = {}
      })
    },
    loadAbnormal(orderCode) {
      getAbnormalDetail({ orderCode }).then(res => {
        if (res.code === 200 && res.data && res.data.record) {
          this.abnormalInfo = res.data.record
          this.abnormalLogs = res.data.logs || []
        } else {
          this.abnormalInfo = null
          this.abnormalLogs = []
        }
      }).catch(() => {
        this.abnormalInfo = null
        this.abnormalLogs = []
      })
    },
    handleMarkAbnormal() {
      this.$prompt('请输入标记异常的原因', '标记异常订单', {
        inputValidator: (v) => !!(v && v.trim()),
        inputPlaceholder: '如：人工发现电量异常，待确认结算'
      }).then(({ value }) => {
        return markAbnormal({ orderCode: this.orderInfo.orderCode, reason: value })
      }).then((res) => {
        if (res && res.code === 200) {
          this.$message.success('已登记异常订单')
          this.loadAbnormal(this.orderInfo.orderCode)
        } else if (res) {
          this.$message.error(res.msg || '标记失败')
        }
      }).catch(() => {})
    },
    goAbnormalHandle() {
      this.$router.push({ path: '/order/abnormalOrderList', query: { orderCode: this.orderInfo.orderCode }})
    },
    abnormalStatusText(status) {
      return { 1: '待处理', 2: '修正后已结算', 3: '按上报值已结算', 4: '已作废', 5: '已放行' }[status] || '—'
    },
    loadExpense(orderCode) {
      getOrderExpenseInfo(orderCode).then(res => {
        if (res.code === 200) {
          this.chargeDetails = res.data || []
        } else {
          this.chargeDetails = []
        }
      }).catch(() => {
        this.chargeDetails = []
      })
    },
    loadCharts(orderCode) {
      this.chartsLoading = true
      findDevicePowerDetails({ orderCode }).then(res => {
        this.chartsLoading = false
        if (res.code === 200) {
          const list = res.data || []
          this.chartRawList = list
          this.chartTimes = list.map(i => axisTime(i.createTime))
        } else {
          this.chartRawList = []
          this.chartTimes = []
          if (res.msg) this.$message.warning(res.msg)
        }
      }).catch(() => {
        this.chartsLoading = false
        this.chartRawList = []
        this.chartTimes = []
      })
    }
  }
}
</script>

<style scoped>
.toolbar {
  margin-bottom: 16px;
}
.detail-body {
  min-height: 240px;
  background: transparent;
  border: 0;
  padding: 0;
}
.block-card {
  margin-bottom: 10px;
  border: 0;
  border-radius: 0;
  box-shadow: none !important;
}
.block-title {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 10px;
  color: #303133;
  line-height: 1;
}
.charts-block-title {
  margin-top: 8px;
  margin-bottom: 12px;
}
.kv-grid .kv-item {
  margin-bottom: 8px;
  display: flex;
  align-items: flex-start;
  line-height: 20px;
  font-size: 14px;
}
.kv-label {
  color: #909399;
  min-width: 90px;
  flex-shrink: 0;
  font-size: 14px;
}
.kv-value {
  color: #000;
  font-size: 14px;
  word-break: break-word;
}
.discount-summary {
  margin-bottom: 12px;
}
.discount-amount {
  color: #e6a23c;
}
.discount-table {
  margin-top: 4px;
}

.order-detail-page .el-card__body {
  padding: 10px 12px 4px;
}

.order-detail-page .block-card + .block-card {
  border-top: 1px solid #ebeef5;
  padding-top: 2px;
}
.charge-details {
  margin-top: 8px;
}
.charts-block {
  margin-top: 8px;
}
.detail-empty {
  padding: 48px 16px;
  text-align: center;
  color: #909399;
  font-size: 14px;
}
</style>
