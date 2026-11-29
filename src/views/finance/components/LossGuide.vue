<template>
  <div class="loss-guide">
    <div class="loss-guide__header" @click="collapsed = !collapsed">
      <span class="loss-guide__title">{{ title }}</span>
      <i :class="collapsed ? 'el-icon-arrow-down' : 'el-icon-arrow-up'" class="loss-guide__chevron" />
      <span class="loss-guide__spacer" />
      <el-link type="warning" :underline="false" @click.stop="glossaryVisible = true">
        <i class="el-icon-reading" /> {{ glossaryText }}
      </el-link>
    </div>

    <div v-show="!collapsed" class="loss-guide__body">
      <div v-for="(step, index) in steps" :key="'step' + index" class="loss-guide__card">
        <span class="loss-guide__index">{{ index + 1 }}</span>
        <div class="loss-guide__card-title">{{ step.title }}</div>
        <div v-for="(line, i) in (step.lines || [])" :key="'l' + i" class="loss-guide__line">{{ line }}</div>
        <div v-if="step.note" class="loss-guide__note">注：{{ step.note }}</div>
      </div>
    </div>

    <!-- 名词解释：扁平列表，比弹层按钮更好读 -->
    <el-drawer
      title="电损相关名词解释"
      :visible.sync="glossaryVisible"
      direction="rtl"
      size="520px"
      append-to-body
    >
      <div class="glossary-drawer">
        <div class="glossary-tip">
          下面这些词都是运营常问的，用大白话说清楚；页面上的问号图标点开也是同样的解释。
        </div>
        <div v-for="(item, index) in glossary" :key="'g' + index" class="glossary-item">
          <div class="glossary-item__term">{{ item.term }}</div>
          <div class="glossary-item__desc">{{ item.desc }}</div>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script>
export default {
  name: 'LossGuide',
  props: {
    title: {
      type: String,
      default: '电损流程引导'
    },
    glossaryText: {
      type: String,
      default: '名词解释'
    },
    steps: {
      type: Array,
      default: () => []
    }
  },
  data() {
    return {
      collapsed: false,
      glossaryVisible: false,
      glossary: [
        { term: '电损', desc: '从电网总表到充电枪之间损耗掉的电（变压器、线路、充电桩自身发热等）。你按总表交电费、按枪收钱，中间差的那段就是电损。' },
        { term: '抄见电量（M）', desc: '实际从电网买来的电 = 关口总表 − 便利店/照明等子表，是损耗率的分母。' },
        { term: '出账电量（B）', desc: '平台按充电枪计量、跟车主结算的电量；默认取财务日账单里的「出账电量」，和财务口径对得上。' },
        { term: '损耗电量', desc: '抄见电量 − 出账电量。为负数说明抄表或统计有问题，需要人工核对。' },
        { term: '损耗率（抄见 / 出账）', desc: '损耗电量 ÷ 抄见电量；括号里是损耗电量 ÷ 出账电量。合同按哪个口径写，就用哪个看，算的是同一笔钱。' },
        { term: '折算单价 / 单列科目', desc: '折算单价＝把电损摊进每度电价（电网价 ÷ (1−损耗率)）；单列科目＝电损单独列一行金额。两者算出来的钱完全一样，只是给商户看的方式不同。' },
        { term: '损耗率来源：固定 / 据实 / 取小', desc: '固定＝按合同比例估算（没抄表也能出数）；据实＝按抄表实算，没抄表不出金额；取小＝两者取小的，避免把损耗算多。' },
        { term: '告警上限', desc: '实际损耗率超过它就标异常，提醒人工核查（私接、电表故障、子表漏扣都能看出来），不会自动拦死。' },
        { term: '电价来源', desc: '电损金额按哪个电价折钱：站点配置＝手填电网成本价；订单加权平均＝当期电费÷电量；计费方案平段＝电价方案里的平段电费。' },
        { term: '承担方', desc: '这笔电损钱由谁承担（运营商 / 场地方 / 平台 / 按分成比例），决定结算单扣谁的钱。' },
        { term: '关口总表 / 子表', desc: '关口总表是电网接进站里的总电表（交电费看它）；子表是站内便利店、照明等非充电用电，必须从总表里扣掉，否则电损会虚高。' },
        { term: '倍率 / 走字', desc: '倍率是电表读数要乘的倍数（互感器变比），没有就填 1；走字＝期末读数 − 期初读数；抄见电量＝走字×倍率。' },
        { term: '空载损耗', desc: '没人充电时变压器待机也在耗电，这类单据会标「空载损耗」，需要人工确认。' },
        { term: '确认 / 锁定', desc: '确认＝商户认可这笔钱；锁定＝入账、金额不再改动。异常、负数、缺抄表的单据必须先处理才能确认，估算单不能锁定。' },
        { term: '红冲', desc: '把已确认/已锁定的单据冲掉：生成一张金额相反的调整单，原单不动。' },
        { term: '跨期调整', desc: '原账期已经分账结算，新发现的差额只能放到下个月的单子里调，避免动了已结算的账。' },
        { term: '加权损耗率', desc: 'Σ损耗电量 ÷ Σ抄见电量，站点多、电量差很大时比「逐单平均」更准。' },
        { term: '尾差', desc: '四舍五入留下的几分钱；拆分给多个承担方时由最后一行吸收，保证合计一分不差。' }
      ]
    }
  }
}
</script>

<style scoped>
.loss-guide {
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  margin-bottom: 12px;
}
.loss-guide__header {
  display: flex;
  align-items: center;
  padding: 10px 16px;
  cursor: pointer;
  user-select: none;
}
.loss-guide__title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.loss-guide__chevron {
  margin-left: 6px;
  color: #909399;
  font-size: 12px;
}
.loss-guide__spacer {
  flex: 1;
}
.loss-guide__body {
  display: flex;
  gap: 12px;
  padding: 0 16px 14px;
}
.loss-guide__card {
  position: relative;
  flex: 1;
  min-width: 0;
  padding: 18px 14px 12px;
  background: #fdfaf6;
  border: 1px solid #f0e6d8;
  border-top: 2px solid #e6a23c;
  border-radius: 2px;
  font-size: 13px;
  color: #606266;
  line-height: 20px;
}
.loss-guide__index {
  position: absolute;
  top: -12px;
  left: 12px;
  width: 22px;
  height: 22px;
  line-height: 20px;
  text-align: center;
  border: 1px solid #e6a23c;
  border-radius: 50%;
  background: #fff;
  color: #e6a23c;
  font-size: 12px;
}
.loss-guide__card-title {
  font-weight: 600;
  color: #303133;
  margin-bottom: 6px;
}
.loss-guide__line {
  margin-bottom: 2px;
}
.loss-guide__note {
  margin-top: 6px;
  color: #f56c6c;
  font-size: 12px;
  line-height: 18px;
}
.glossary-drawer {
  padding: 0 20px 40px;
}
.glossary-tip {
  color: #909399;
  font-size: 12px;
  line-height: 20px;
  margin-bottom: 12px;
}
.glossary-item {
  padding: 10px 0;
  border-bottom: 1px dashed #ebeef5;
}
.glossary-item__term {
  font-weight: 600;
  color: #303133;
  margin-bottom: 4px;
}
.glossary-item__desc {
  color: #606266;
  font-size: 13px;
  line-height: 21px;
}
</style>
