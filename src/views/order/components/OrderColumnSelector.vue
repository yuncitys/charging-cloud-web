<template>
  <div class="order-column-panel">
    <el-popover
      placement="bottom-end"
      width="680"
      trigger="click"
      popper-class="order-column-popover"
    >
      <div class="order-column-popover__body">
        <div class="order-column-popover__head">
          <span>选择表格显示列</span>
          <span class="order-column-popover__count">已显示 {{ selectedCount }}/{{ totalCount }} 列</span>
        </div>
        <div
          v-for="group in columnGroups"
          :key="group.label"
          class="order-column-group"
        >
          <div class="order-column-group__label">{{ group.label }}</div>
          <div class="order-column-group__items">
            <el-checkbox
              v-for="item in group.items"
              :key="item.key"
              :value="!!formThead[item.key]"
              class="order-column-group__item"
              @input="val => updateColumn(item.key, val)"
            >{{ item.label }}</el-checkbox>
          </div>
        </div>
      </div>
      <el-button
        slot="reference"
        size="mini"
        type="primary"
        plain
        icon="el-icon-setting"
        class="order-column-trigger"
      >
        列设置<span class="order-column-trigger__count">{{ selectedCount }}/{{ totalCount }}</span>
      </el-button>
    </el-popover>
  </div>
</template>

<script>
const COLUMN_GROUPS = [
  {
    label: '订单',
    items: [
      { key: 'orderType', label: '订单类型' },
      { key: 'orderCode', label: '业务单号' },
      { key: 'payCode', label: '支付单号' },
      { key: 'channel', label: '渠道' },
      { key: 'createTime', label: '订单创建' }
    ]
  },
  {
    label: '电站',
    items: [
      { key: 'networkName', label: '电站名称' },
      { key: 'deviceCode', label: '桩编号' },
      { key: 'devicePort', label: '端口/枪号' },
      { key: 'electricOut', label: '设备类型' },
      { key: 'networkAddress', label: '设备地址' }
    ]
  },
  {
    label: '用户',
    items: [
      { key: 'userCode', label: '用户编号' },
      { key: 'userName', label: '用户帐号' },
      { key: 'companyName', label: '企业名称' },
      { key: 'plateNumber', label: '车牌号' },
      { key: 'phoneNumber', label: '手机号' },
      { key: 'vinCode', label: 'VIN码' },
      { key: 'startType', label: '启动方式' },
      { key: 'startCash', label: '开始前余额' },
      { key: 'endCash', label: '扣费后余额' }
    ]
  },
  {
    label: '充电',
    items: [
      { key: 'orderStatus', label: '充电状态' },
      { key: 'startTime', label: '充电开始时间' },
      { key: 'endTime', label: '充电结束时间' },
      { key: 'actualDuration', label: '实际充电时长' },
      { key: 'hours', label: '工作时长/电量' },
      { key: 'priceType', label: '计费类型' },
      { key: 'stopReason', label: '停止原因' }
    ]
  },
  {
    label: '付款',
    items: [
      { key: 'totalPower', label: '订单电量' },
      { key: 'totalPrice', label: '订单原价金额' },
      { key: 'electricityPrice', label: '基础电费' },
      { key: 'servicePrice', label: '服务费' },
      { key: 'actualPrice', label: '订单支付金额' },
      { key: 'realityPayMoney', label: '订单实付金额' },
      { key: 'payStatus', label: '支付状态' },
      { key: 'payType', label: '支付方式' }
    ]
  }
]

export default {
  name: 'OrderColumnSelector',
  props: {
    formThead: {
      type: Object,
      required: true
    }
  },
  data() {
    return {
      columnGroups: COLUMN_GROUPS
    }
  },
  computed: {
    totalCount() {
      return this.columnGroups.reduce((sum, group) => sum + group.items.length, 0)
    },
    selectedCount() {
      return this.columnGroups.reduce((sum, group) => {
        return sum + group.items.filter(item => !!this.formThead[item.key]).length
      }, 0)
    }
  },
  methods: {
    updateColumn(key, value) {
      if (!!this.formThead[key] === !!value) return
      this.$emit('input', { ...this.formThead, [key]: value })
    }
  }
}
</script>

<style lang="scss" scoped>
.order-column-panel {
  flex-shrink: 0;
  margin-left: auto;
}

.order-column-trigger__count {
  margin-left: 6px;
  font-size: 12px;
  opacity: 0.85;
}
</style>

<style lang="scss">
/* 弹层挂在 body，工具栏 head 由订单页父模板使用，需全局命名空间样式 */
.order-list-toolbar__head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.order-list-toolbar__head > .el-tabs {
  flex: 1;
  min-width: 0;
}

.order-list-toolbar__head > .el-tabs > .el-tabs__header {
  margin-bottom: 0;
}

.order-column-popover {
  padding: 12px 14px;
}

.order-column-popover__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 8px;
  margin-bottom: 6px;
  border-bottom: 1px solid #ebeef5;
  color: #303133;
  font-size: 13px;
  font-weight: 600;
}

.order-column-popover__count {
  color: #909399;
  font-size: 12px;
  font-weight: 400;
}

.order-column-group {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 4px 0;
}

.order-column-group__label {
  flex: 0 0 44px;
  width: 44px;
  padding-top: 2px;
  color: #07b161;
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
}

.order-column-group__items {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 4px 12px;
  min-width: 0;
}

.order-column-group__item.el-checkbox {
  margin-right: 0;
}

.order-column-group__item .el-checkbox__label {
  padding-left: 6px;
  color: #303133;
  font-size: 13px;
  font-weight: 400;
}
</style>
