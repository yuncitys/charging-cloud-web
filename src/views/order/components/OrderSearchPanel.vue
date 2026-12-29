<template>
  <!-- eslint-disable vue/no-mutating-props -->
  <div class="order-search-panel">
    <el-form :model="listQuery" label-width="84px" class="order-search-form" size="small" @submit.native.prevent>
      <div class="order-search-primary">
        <el-form-item label="订单搜索">
          <el-input
            v-model="listQuery.orderCode"
            clearable
            :placeholder="listQuery.orderCodeType === 2 ? '请精确输入支付单号' : '请精确输入业务单号'"
            @keyup.enter.native="$emit('filter')"
            @clear="$emit('filter')"
          >
            <el-select slot="prepend" v-model="listQuery.orderCodeType" style="width: 96px;" @change="$emit('filter')">
              <el-option :value="1" label="业务单号" />
              <el-option :value="2" label="支付单号" />
            </el-select>
          </el-input>
        </el-form-item>
        <el-form-item label="充电站">
          <el-select
            v-model="listQuery.chargingStationIds"
            multiple
            filterable
            clearable
            collapse-tags
            placeholder="请选择充电站"
            style="width: 100%;"
            @change="$emit('filter')"
          >
            <el-option
              v-for="item in chargingStationList"
              :key="item.id"
              :label="item.networkName"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="订单状态">
          <el-select v-model="listQuery.orderStatus" clearable placeholder="请选择订单状态" style="width: 100%;" @change="$emit('filter')">
            <el-option v-for="item in tags" :key="item.id" :label="item.title" :value="item.id" />
          </el-select>
        </el-form-item>
      </div>

      <div class="order-search-time-row">
        <el-form-item label="时间范围" class="order-search-time-item">
          <div class="order-search-time-controls">
            <el-select v-model="listQuery.timeQueryType" placeholder="时间类型" style="width: 104px;" @change="$emit('filter')">
              <el-option :value="1" label="订单创建" />
              <el-option :value="2" label="订单开始" />
              <el-option :value="3" label="订单结束" />
            </el-select>
            <el-date-picker
              :value="time"
              type="datetimerange"
              range-separator="至"
              start-placeholder="开始时间"
              end-placeholder="结束时间"
              format="yyyy-MM-dd HH:mm:ss"
              value-format="yyyy-MM-dd HH:mm:ss"
              :default-time="['00:00:00', '23:59:59']"
              style="flex: 1; min-width: 0; width: auto;"
              @input="onTimeChange"
            />
          </div>
        </el-form-item>
        <div class="order-search-actions">
          <el-button type="primary" size="small" icon="el-icon-search" @click="$emit('filter')">查询</el-button>
          <el-button size="small" icon="el-icon-refresh-left" @click="$emit('reset')">重置</el-button>
          <downExcel :query-data="listQuery" :export-keys="exportKeys" size="small" class="order-search-export" />
          <el-button type="text" size="small" class="order-search-toggle" @click="searchExpanded = !searchExpanded">
            {{ toggleText }}
            <i :class="searchExpanded ? 'el-icon-arrow-up' : 'el-icon-arrow-down'" />
          </el-button>
        </div>
      </div>

      <div v-if="searchExpanded" class="order-search-more">
        <el-form-item label="设备号">
          <el-input v-model="listQuery.deviceCode" clearable placeholder="请精确输入设备号" @keyup.enter.native="$emit('filter')" @clear="$emit('filter')" />
        </el-form-item>
        <el-form-item label="设备类型">
          <el-select v-model="listQuery.electricOut" clearable placeholder="请选择设备类型" style="width: 100%;" @change="$emit('filter')">
            <el-option v-for="item in electricOutOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="支付状态">
          <el-select v-model="listQuery.payStatus" clearable placeholder="请选择支付状态" style="width: 100%;" @change="$emit('filter')">
            <el-option v-for="item in payTags" :key="item.id" :label="item.title" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="listQuery.orderType !== 4" label="异常状态">
          <el-select v-model="listQuery.abnormalStatus" clearable placeholder="全部" style="width: 100%;" @change="$emit('filter')">
            <el-option :value="1" label="待处理" />
            <el-option :value="2" label="已结算" />
            <el-option :value="5" label="已放行" />
            <el-option :value="0" label="无异常" />
          </el-select>
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="listQuery.phoneNumber" clearable placeholder="请输入手机号" @keyup.enter.native="$emit('filter')" @clear="$emit('filter')" />
        </el-form-item>
        <el-form-item label="车牌号">
          <el-input v-model="listQuery.plateNumber" clearable placeholder="请输入车牌号" @keyup.enter.native="$emit('filter')" @clear="$emit('filter')" />
        </el-form-item>
        <el-form-item label="用户ID">
          <el-input v-model="listQuery.userCode" clearable placeholder="请输入用户ID号" @keyup.enter.native="$emit('filter')" @clear="$emit('filter')" />
        </el-form-item>
        <el-form-item label="企业名称">
          <el-input v-model="listQuery.companyName" clearable placeholder="请输入企业名称" @keyup.enter.native="$emit('filter')" @clear="$emit('filter')" />
        </el-form-item>
        <el-form-item label="电卡编号">
          <el-input v-model="listQuery.cardNo" clearable placeholder="请输入电卡编号" @keyup.enter.native="$emit('filter')" @clear="$emit('filter')" />
        </el-form-item>
        <el-form-item label="VIN码">
          <el-input v-model="listQuery.vinCode" clearable placeholder="请输入VIN码" @keyup.enter.native="$emit('filter')" @clear="$emit('filter')" />
        </el-form-item>
      </div>
    </el-form>
  </div>
</template>

<script>
import downExcel from './downExcel.vue'
import { getElectricOutTypeOptions } from '@/utils/dictionary'

const ADVANCED_QUERY_KEYS = [
  'deviceCode',
  'electricOut',
  'payStatus',
  'abnormalStatus',
  'phoneNumber',
  'plateNumber',
  'userCode',
  'companyName',
  'cardNo',
  'vinCode'
]

export default {
  name: 'OrderSearchPanel',
  components: {
    downExcel
  },
  props: {
    listQuery: {
      type: Object,
      required: true
    },
    time: {
      type: [Array, String],
      default: ''
    },
    chargingStationList: {
      type: Array,
      default: () => []
    },
    tags: {
      type: Array,
      default: () => []
    },
    payTags: {
      type: Array,
      default: () => []
    },
    exportKeys: {
      type: Array,
      default: () => []
    }
  },
  data() {
    return {
      searchExpanded: false,
      electricOutOptions: []
    }
  },
  computed: {
    activeAdvancedCount() {
      return ADVANCED_QUERY_KEYS.reduce((count, key) => {
        const value = this.listQuery[key]
        return count + (value !== '' && value !== null && value !== undefined ? 1 : 0)
      }, 0)
    },
    toggleText() {
      if (this.searchExpanded) return '收起筛选'
      return this.activeAdvancedCount ? `更多筛选（${this.activeAdvancedCount}）` : '更多筛选'
    }
  },
  created() {
    getElectricOutTypeOptions().then(list => {
      this.electricOutOptions = list || []
    })
  },
  methods: {
    onTimeChange(value) {
      this.$emit('update:time', value)
      this.$emit('date-change', value)
    }
  }
}
</script>

<style>
  .order-search-panel {
    margin-bottom: 8px;
  }

  .order-search-form .el-form-item {
    margin-bottom: 10px;
  }

  .order-search-form .el-form-item__label {
    color: #606266;
    font-weight: 400;
    padding-right: 8px;
  }

  .order-search-primary {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 0 12px;
  }

  .order-search-time-row {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 4px 12px;
  }

  .order-search-time-item {
    flex: 1 1 480px;
    min-width: 0;
  }

  .order-search-time-item .el-form-item__content {
    min-width: 0;
  }

  .order-search-time-controls {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-width: 0;
  }

  .order-search-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
    margin-left: auto;
    height: 32px;
  }

  .order-search-actions .el-button + .el-button {
    margin-left: 0;
  }

  .order-search-actions .filter-item {
    margin: 0 !important;
  }

  .order-search-export {
    display: inline-block;
  }

  .order-search-toggle {
    color: #606266;
    padding: 0 2px;
  }

  .order-search-toggle:hover {
    color: #07b161;
  }

  .order-search-more {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
    gap: 0 12px;
    margin-top: 2px;
    padding-top: 10px;
    border-top: 1px dashed #ebeef5;
  }
</style>
