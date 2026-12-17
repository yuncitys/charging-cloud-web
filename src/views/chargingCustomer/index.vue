<template>
  <div class="app-container charging-customer-page">
    <el-alert
      class="page-alert"
      type="info"
      :closable="false"
      show-icon
      title="充电客户"
      description="管理充电客户机构及其站点范围、车队、车辆与司机；可选开通客户自助后台账号，只读查看本机构车队、账单与对账数据。"
    />

    <div class="filter-container tenant-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="客户名称">
          <el-input v-model="query.organizationName" placeholder="请输入" clearable style="width: 180px" @keyup.enter.native="search" />
        </el-form-item>
        <el-form-item label="公司名称">
          <el-input v-model="query.companyName" placeholder="请输入" clearable style="width: 180px" @keyup.enter.native="search" />
        </el-form-item>
        <el-form-item label="管理员">
          <el-input v-model="query.administratorName" placeholder="请输入" clearable style="width: 150px" @keyup.enter.native="search" />
        </el-form-item>
        <el-form-item label="联系方式">
          <el-input v-model="query.administratorPhone" placeholder="手机号/邮箱" clearable style="width: 170px" @keyup.enter.native="search" />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="search">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetSearch">重置</el-button>
          <el-button v-if="hasPerm(':charging:customer:add')" type="primary" icon="el-icon-plus" @click="openDrawer('create')">新增客户</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table v-loading="loading" :data="list" row-key="id" element-loading-text="加载中..." style="width: 100%">
      <el-table-column label="客户" min-width="230">
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.name || '-' }}</div>
          <div class="cell-sub">{{ scope.row.socialCreditCode || '-' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="公司名称" prop="companyName" min-width="200" show-overflow-tooltip>
        <template slot-scope="scope">
          <span class="cell-normal">{{ scope.row.companyName || '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="管理员" min-width="170">
        <template slot-scope="scope">
          <div class="cell-normal">{{ scope.row.manageName || '-' }}</div>
          <div class="cell-sub">{{ scope.row.contactInfo || '-' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="创建时间" prop="createTime" width="170">
        <template slot-scope="scope">
          <span class="cell-sub">{{ scope.row.createTime | formatDate }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="220" align="right" fixed="right">
        <template slot-scope="scope">
          <div class="op-actions">
            <el-button v-if="hasPerm(':charging:customer:detail')" size="mini" type="primary" @click="openDrawer('detail', scope.row)">详情</el-button>
            <el-button v-if="hasPerm(':charging:customer:edit')" size="mini" type="primary" @click="openDrawer('edit', scope.row)">编辑</el-button>
            <el-button v-if="hasPerm(':charging:customer:finance')" size="mini" type="primary" @click="openFinance(scope.row)">财务</el-button>
          </div>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-office-building" />
          <p>暂无充电客户</p>
          <el-button v-if="hasPerm(':charging:customer:add')" type="primary" size="small" @click="openDrawer('create')">新增第一个客户</el-button>
        </div>
      </template>
    </el-table>

    <div class="pagination-container">
      <el-pagination
        :current-page="query.page"
        :page-size="query.limit"
        :page-sizes="[10, 20, 30, 50]"
        :total="total"
        background
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="onSizeChange"
        @current-change="onCurrentChange"
      />
    </div>

    <el-drawer
      :title="drawerTitle"
      :visible.sync="drawerVisible"
      size="820px"
      direction="rtl"
      :wrapper-closable="false"
      append-to-body
    >
      <div class="drawer-body">
        <el-steps v-if="drawerMode === 'create'" :active="createStep" finish-status="success" simple class="customer-create-steps">
          <el-step title="客户" description="基本信息与站点" />
          <el-step title="车队" description="组织分组" />
          <el-step title="车辆与司机" description="先车后人，司机可绑定车辆" />
        </el-steps>

        <el-form v-show="drawerMode !== 'create' || createStep === 0" ref="formRef" :model="form" :rules="rules" label-width="120px">
          <div class="create-section">
            <div class="create-section__title"><i class="el-icon-office-building" /> 基本信息</div>
            <el-row :gutter="16">
              <el-col :span="12">
                <el-form-item label="客户名称" prop="name">
                  <el-input v-model="form.name" :disabled="isDetail" placeholder="请输入客户名称" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="公司名称" prop="companyName">
                  <el-input v-model="form.companyName" :disabled="isDetail" placeholder="请输入公司名称" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="社会信用代码" prop="socialCreditCode">
                  <el-input
                    v-model="form.socialCreditCode"
                    :disabled="isDetail || drawerMode === 'edit'"
                    placeholder="请输入统一社会信用代码"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="管理员" prop="manageName">
                  <el-input v-model="form.manageName" :disabled="isDetail" placeholder="请输入管理员姓名" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="联系方式" prop="contactInfo">
                  <el-input v-model="form.contactInfo" :disabled="isDetail" placeholder="请输入联系方式" />
                </el-form-item>
              </el-col>
            </el-row>
          </div>

          <div v-if="drawerMode === 'create'" class="create-section">
            <div class="create-section__title">
              <i class="el-icon-user" /> 自助后台账号
              <span class="create-section__desc">可选：开通后客户可登录后台，只读查看本机构车队、车辆、司机、报表、账单与对账</span>
            </div>
            <el-row :gutter="16">
              <el-col :span="12">
                <el-form-item label="登录账号" prop="adminAccount">
                  <el-input v-model="adminAccountForm.account" maxlength="20" placeholder="留空则不开通，至少 4 位" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="初始密码" prop="adminPassword">
                  <el-input v-model="adminAccountForm.password" maxlength="20" show-password placeholder="至少 6 位" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="账号姓名">
                  <el-input v-model="adminAccountForm.fullname" maxlength="20" placeholder="默认取客户名称" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="手机号">
                  <el-input v-model="adminAccountForm.phone" maxlength="11" placeholder="选填" />
                </el-form-item>
              </el-col>
            </el-row>
          </div>

          <div class="create-section">
            <div class="create-section__title">
              <i class="el-icon-location-outline" /> 站点配置
              <span class="create-section__desc">客户司机仅能在勾选的站点使用企业钱包充电</span>
            </div>
            <el-form-item label="站点配置" prop="dataId">
              <el-input v-model="searchKey" placeholder="输入关键字过滤站点" clearable class="station-search" :disabled="isDetail" />
              <div :class="['station-tree-wrap', { 'is-disabled': isDetail }]">
                <el-tree
                  ref="stationTree"
                  :data="stationTreeData"
                  node-key="id"
                  show-checkbox
                  :props="treeProps"
                  :filter-node-method="filterTreeNode"
                  @check-change="onTreeCheck"
                />
              </div>
            </el-form-item>
          </div>
        </el-form>

        <fleet-init-steps
          v-if="drawerMode === 'create' && createStep > 0"
          ref="fleetSteps"
          :customer="createdCustomer"
          :step="createStep - 1"
        />
      </div>
      <div class="drawer-footer">
        <span v-if="drawerMode === 'create'" class="drawer-step-hint">第 {{ createStep + 1 }} 步 / 共 3 步</span>
        <el-button @click="drawerVisible = false">取消</el-button>
        <template v-if="drawerMode === 'create'">
          <el-button v-if="createStep > 0" @click="createStep -= 1">上一步</el-button>
          <el-button v-if="createStep < 2" type="primary" :loading="saving" @click="handleCreateNext">下一步</el-button>
          <el-button v-else type="primary" @click="handleCreateFinish">完成</el-button>
        </template>
        <el-button v-else-if="!isDetail && canSaveCustomer" type="primary" @click="submit">保存</el-button>
      </div>
    </el-drawer>

    <el-drawer
      title="财务"
      :visible.sync="financeDrawerVisible"
      size="86%"
      direction="rtl"
      :wrapper-closable="false"
      append-to-body
    >
      <div class="finance-drawer-body">
        <div class="finance-cards">
          <div class="finance-card finance-card-org">
            <img :src="organizationImg" class="finance-card-icon" alt="">
            <div class="finance-card-content">
              <div class="finance-card-title">{{ financeCustomer.name || '-' }}</div>
              <div class="finance-card-sub">公司名称：{{ financeCustomer.companyName || '-' }}</div>
              <div class="finance-card-sub">管理员：{{ financeCustomer.manageName || '-' }}</div>
            </div>
          </div>
          <div class="finance-card finance-card-wallet">
            <div class="finance-card-wallet-body">
              <img :src="walletImg" class="finance-card-icon" alt="">
              <div class="finance-card-content">
                <div class="finance-card-sub">钱包余额（元）</div>
                <div class="finance-card-money">¥ {{ walletBalance }}</div>
              </div>
            </div>
            <div v-if="hasPerm(':charging:customer:finance:walletAdjust') || hasPerm(':charging:customer:finance:allocationAdjust')" class="finance-card-actions-side">
              <el-button v-if="hasPerm(':charging:customer:finance:walletAdjust')" size="small" type="primary" @click="openWalletAdjust">钱包充扣</el-button>
              <el-button v-if="hasPerm(':charging:customer:finance:allocationAdjust')" size="small" type="warning" @click="openAllocationAdjust">分配扣回</el-button>
            </div>
          </div>
        </div>

        <div class="finance-section">
          <div class="finance-section-title">
            <span>资金流水</span>
            <el-button v-if="hasPerm(':charging:customer:finance:export')" size="mini" type="primary" icon="el-icon-download" :loading="exportLoading" @click="exportFlow">导出</el-button>
          </div>

          <div class="finance-filter">
            <el-date-picker
              v-model="flowQuery.dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              value-format="yyyy-MM-dd"
              class="filter-item"
              style="width: 260px;"
              clearable
            />
            <el-input v-model="flowQuery.flowNo" class="filter-item" style="width: 190px;" placeholder="请输入流水号" clearable />
            <el-select v-model="flowQuery.flowType" class="filter-item" style="width: 190px;" placeholder="请选择流水类型" clearable>
              <el-option v-for="opt in flowTypeOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
            </el-select>
            <el-input v-model="flowQuery.flowObject" class="filter-item" style="width: 190px;" placeholder="请输入流水对象" clearable />
            <el-button class="filter-item" type="primary" icon="el-icon-search" @click="searchFlow">确认</el-button>
            <el-button class="filter-item" plain @click="resetFlow">清空</el-button>
          </div>

          <el-table v-loading="flowLoading" :data="flowList" fit highlight-current-row>
            <el-table-column prop="flowNo" label="流水号" min-width="180" align="center" />
            <el-table-column prop="flowType" label="流水类型" min-width="120" align="center">
              <template slot-scope="scope">{{ formatOrgFlowType(scope.row.flowType) }}</template>
            </el-table-column>
            <el-table-column prop="flowObject" label="流水对象" min-width="140" align="center" />
            <el-table-column prop="flowTime" label="时间" min-width="160" align="center">
              <template slot-scope="scope">{{ scope.row.flowTime | formatDate }}</template>
            </el-table-column>
            <el-table-column prop="flowAmount" label="流水金额" min-width="120" align="center">
              <template slot-scope="scope">
                <span :class="Number(scope.row.flowAmount) < 0 ? 'money-out' : 'money-in'">{{ scope.row.flowAmount }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="operatorAccount" label="操作账号" min-width="120" align="center" />
          </el-table>

          <div class="pagination-container">
            <el-pagination
              :current-page="flowQuery.page"
              :page-size="flowQuery.limit"
              :page-sizes="[10, 20, 30, 50]"
              :total="flowTotal"
              background
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="onFlowSizeChange"
              @current-change="onFlowCurrentChange"
            />
          </div>
        </div>
      </div>
      <div class="finance-drawer-footer">
        <el-button @click="financeDrawerVisible = false">关闭</el-button>
      </div>
    </el-drawer>

    <el-drawer
      :title="walletAdjustTitle"
      :visible.sync="walletAdjustDrawerVisible"
      size="420px"
      direction="rtl"
      :wrapper-closable="false"
      append-to-body
    >
      <div class="adjust-drawer-body">
        <el-form ref="walletAdjustRef" :model="walletAdjustForm" label-width="90px">
          <el-form-item label="操作">
            <el-radio-group v-model="walletAdjustForm.action">
              <el-radio v-for="item in walletAdjustActionOptions" :key="'waa'+item.value" :label="item.value">{{ item.label }}</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="金额">
            <el-input v-model="walletAdjustForm.amount" placeholder="请输入金额" />
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model="walletAdjustForm.remark" type="textarea" :rows="3" placeholder="可选" />
          </el-form-item>
        </el-form>
      </div>
      <div class="adjust-drawer-footer">
        <el-button @click="walletAdjustDrawerVisible = false">取消</el-button>
        <el-button type="primary" :loading="walletAdjustLoading" @click="submitWalletAdjust">确定</el-button>
      </div>
    </el-drawer>

    <el-drawer
      :title="allocationAdjustTitle"
      :visible.sync="allocationAdjustDrawerVisible"
      size="640px"
      direction="rtl"
      :wrapper-closable="false"
      append-to-body
    >
      <div class="adjust-drawer-body">
        <el-form ref="allocationAdjustRef" :model="allocationAdjustForm" label-width="110px">
          <el-form-item label="客户名称">
            <span>{{ financeCustomer.name || '-' }}</span>
          </el-form-item>
          <el-form-item label="可分配金额">
            <div class="allocation-wallet">{{ walletBalance }} 元</div>
          </el-form-item>
          <el-form-item label="操作模式">
            <div class="allocation-mode-wrap">
              <el-radio-group v-model="allocationAdjustForm.operationMode">
                <el-radio v-for="item in allocationModeOptions" :key="'amo'+item.value" :label="item.value">{{ item.label }}</el-radio>
              </el-radio-group>
              <div v-if="allocationAdjustForm.operationMode === 'EQUAL'" class="allocation-mode-tip">
                <p class="allocation-mode-tip-title">等额：每位选中用户变动相同金额</p>
                <ul class="allocation-mode-tip-list">
                  <li><strong>正数</strong>为分配：每人增加相同金额，请确认上方「可分配金额」充足。</li>
                  <li><strong>负数</strong>为扣回：每人按相同额度扣回；若某人余额不足，将<strong>扣尽其有效余额</strong>，其余人仍按规则扣款，不会因单人不足而整单失败。</li>
                </ul>
              </div>
              <div v-else class="allocation-mode-tip">
                <p class="allocation-mode-tip-title">补齐：按「目标余额」拉齐每人账户</p>
                <ul class="allocation-mode-tip-list">
                  <li>金额的<strong>绝对值</strong>表示目标余额；<strong>正负号</strong>表示方向（正数分配、负数扣回）。</li>
                  <li><strong>正数</strong>：余额低于目标的用户会加到目标，已达或超过的不变。</li>
                  <li><strong>负数</strong>：余额高于目标的会扣到目标，已在目标及以下不变。</li>
                  <li>与等额不同，此处不是「每人固定加减同一数额」，而是统一到同一条余额线。</li>
                </ul>
              </div>
            </div>
          </el-form-item>
          <el-form-item label="设置金额">
            <el-input v-model="allocationAdjustForm.amount" :placeholder="allocationAmountPlaceholder">
              <template slot="append">元</template>
            </el-input>
          </el-form-item>
          <el-form-item label="选择对象">
            <div class="allocation-user-panel">
              <div class="allocation-user-toolbar">
                <el-button size="mini" @click="checkAllAllocationTree(true)">全选</el-button>
                <el-button size="mini" @click="checkAllAllocationTree(false)">清空</el-button>
                <el-input v-model="allocationUserKeyword" placeholder="请输入账号/车队进行过滤" clearable class="allocation-user-search" />
              </div>
              <el-tree
                ref="allocationTree"
                :data="allocationTree"
                show-checkbox
                node-key="key"
                default-expand-all
                :filter-node-method="filterAllocationNode"
                :props="{ label: 'label', children: 'children' }"
                class="allocation-fleet-tree"
                @check="syncAllocationSelection"
              />
            </div>
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model="allocationAdjustForm.remark" type="textarea" :rows="3" placeholder="可选" />
          </el-form-item>
        </el-form>
      </div>
      <div class="adjust-drawer-footer">
        <el-button @click="allocationAdjustDrawerVisible = false">取消</el-button>
        <el-button type="primary" :loading="allocationAdjustLoading" @click="submitAllocationAdjust">确定</el-button>
      </div>
    </el-drawer>
    <downloadProgress ref="downloadProgress" />

  </div>
</template>

<script>
import { parseTime } from '@/utils/index'
import { getChargeStationTreeByMerchant } from '@/api/netWorkDot/netWorkDotList'
import { createCustomerAdminAccount } from '@/api/enterpriseFleet/customerAccount'
import {
  addChargingCustomer,
  adjustChargingCustomerAllocation,
  adjustChargingCustomerWallet,
  downloadChargingCustomerFinanceFlow,
  getChargingCustomerAllocationUsers,
  getChargingCustomerFinanceFlowPage,
  getChargingCustomerFinanceWallet,
  getChargingCustomerDetail,
  getChargingCustomerPage,
  updateChargingCustomer
} from '@/api/chargingCustomer/index'
import downloadProgress from '@/components/Common/downloadProgress.vue'
import FleetInitSteps from './components/FleetInitSteps.vue'
import organizationImg from '@/assets/charging-customer/organization.png'
import walletImg from '@/assets/charging-customer/wallet.png'

export default {
  name: 'ChargingCustomer',
  components: {
    downloadProgress,
    FleetInitSteps
  },
  filters: {
    formatDate(v) {
      return v ? parseTime(v) : ''
    }
  },
  data() {
    return {
      adminAccountForm: { account: '', password: '', fullname: '', phone: '' },
      loading: false,
      total: 0,
      list: [],
      query: {
        page: 1,
        limit: 10,
        organizationName: '',
        companyName: '',
        administratorName: '',
        administratorPhone: ''
      },
      drawerVisible: false,
      drawerMode: 'create',
      createStep: 0,
      createdCustomer: null,
      saving: false,
      form: {
        id: null,
        name: '',
        companyName: '',
        socialCreditCode: '',
        manageName: '',
        contactInfo: '',
        orgType: 1,
        stationScopeType: 2,
        dataId: []
      },
      rules: {
        name: [{ required: true, message: '请输入客户名称', trigger: 'blur' }],
        companyName: [{ required: true, message: '请输入公司名称', trigger: 'blur' }],
        socialCreditCode: [{ required: true, message: '请输入统一社会信用代码', trigger: 'blur' }],
        manageName: [{ required: true, message: '请输入管理员', trigger: 'blur' }],
        contactInfo: [{ required: true, message: '请输入联系方式', trigger: 'blur' }],
        dataId: [{ required: true, message: '请选择站点', trigger: 'change' }],
        // 自助后台账号：留空不开通；填了账号则必须填 6 位以上密码
        adminAccount: [{
          validator: (rule, value, callback) => {
            const f = this.adminAccountForm || {}
            if (f.account && String(f.account).trim().length < 4) {
              callback(new Error('登录账号至少 4 位'))
              return
            }
            if (f.account && (!f.password || String(f.password).length < 6)) {
              callback(new Error('请填写初始密码（至少 6 位）'))
              return
            }
            callback()
          },
          trigger: 'blur'
        }]
      },
      stationTreeData: [],
      treeProps: { children: 'children', label: 'label' },
      searchKey: '',
      financeDrawerVisible: false,
      financeCustomer: {},
      walletBalance: '0.00',
      flowLoading: false,
      exportLoading: false,
      flowList: [],
      flowTotal: 0,
      flowQuery: {
        page: 1,
        limit: 10,
        dateRange: [],
        flowNo: '',
        flowType: '',
        flowObject: ''
      },
      walletAdjustActionOptions: [],
      allocationModeOptions: [],
      walletAdjustDrawerVisible: false,
      walletAdjustLoading: false,
      walletAdjustForm: {
        action: 'RECHARGE',
        amount: '',
        remark: ''
      },
      allocationAdjustDrawerVisible: false,
      allocationAdjustLoading: false,
      allocationAdjustForm: {
        operationObject: 'CHARGING_USER',
        operationMode: 'EQUAL',
        amount: '',
        targetIds: [],
        remark: ''
      },
      allocationUsers: [],
      allocationGroups: [],
      allocationTree: [],
      allocationUserKeyword: '',
      flowTypeOptions: [],
      organizationImg,
      walletImg
    }
  },
  computed: {
    isDetail() {
      return this.drawerMode === 'detail'
    },
    drawerTitle() {
      if (this.drawerMode === 'edit') return '编辑充电客户'
      if (this.drawerMode === 'detail') return '充电客户详情'
      return '新增充电客户'
    },
    walletAdjustTitle() {
      return '钱包充扣'
    },
    allocationAdjustTitle() {
      return '分配扣回'
    },
    allocationAmountPlaceholder() {
      return this.allocationAdjustForm.operationMode === 'EQUAL'
        ? '正数：每人增加；负数：每人扣回（不足则扣至0）'
        : '绝对值为目标余额；正数分配补齐，负数扣回补齐'
    },
    canSaveCustomer() {
      if (this.drawerMode === 'edit') return this.hasPerm(':charging:customer:edit')
      if (this.drawerMode === 'create') return this.hasPerm(':charging:customer:add')
      return false
    }
  },
  watch: {
    allocationUserKeyword(val) {
      this.$nextTick(() => {
        const tree = this.$refs.allocationTree
        if (tree) tree.filter(String(val || '').trim())
      })
    },
    searchKey(val) {
      if (this.$refs.stationTree) this.$refs.stationTree.filter(val)
    }
  },
  created() {
    this.$dict.getSelectorOptions('customer_wallet_adjust_action').then(list => { this.walletAdjustActionOptions = list || [] })
    this.$dict.getSelectorOptions('customer_allocation_mode').then(list => { this.allocationModeOptions = list || [] })
    this.$dict.getFinanceOrgFlowTypeOptions().then(list => { this.flowTypeOptions = list || [] })
    this.loadList()
    this.loadStationTree()
  },
  methods: {
    hasPerm(permission) {
      return !!(this.btnAuthen && this.btnAuthen.permsVerifAuthention(permission))
    },
    filterTreeNode(value, data) {
      if (!value) return true
      return String(data.label || '').indexOf(value) > -1
    },
    formatOrgFlowType(code) {
      return this.$dict.formatDictLabel('finance_org_flow_type', code)
    },
    onTreeCheck() {
      if (this.isDetail) return
      if (!this.$refs.stationTree) return
      const keys = this.$refs.stationTree.getCheckedKeys()
      this.form.dataId = keys.filter(k => typeof k === 'number' || /^\d+$/.test(String(k))).map(v => Number(v))
    },
    // 客户创建完成后按需开通自助后台账号（失败不影响主流程）
    createAdminAccountIfNeeded(orgId) {
      const form = this.adminAccountForm || {}
      if (!form.account) return Promise.resolve()
      return createCustomerAdminAccount(orgId, {
        account: form.account.trim(),
        password: form.password,
        fullname: form.fullname,
        phone: form.phone
      }).then(res => {
        if (res.code === 200) {
          this.$message.success('自助后台账号已开通')
        } else {
          this.$message.warning(`客户已创建，但账号开通失败：${res.msg || '请重试'}`)
        }
      }).catch(() => {
        this.$message.warning('客户已创建，但账号开通失败，请稍后重试')
      })
    },
    loadStationTree() {
      getChargeStationTreeByMerchant({}).then(res => {
        if (res.code !== 200) return
        this.stationTreeData = (res.data || []).map(merchant => ({
          id: `merchant-${merchant.id}`,
          label: merchant.name,
          children: (merchant.chargingStationInfoVoList || []).map(station => ({
            id: Number(station.id),
            label: station.networkName
          }))
        }))
      })
    },
    loadList() {
      this.loading = true
      const req = Object.assign({}, this.query, {
        orgMold: 1,
        orgType: '1,2'
      })
      getChargingCustomerPage(req).then(res => {
        this.loading = false
        if (res.code === 200) {
          this.list = res.data || []
          this.total = res.count || 0
        } else {
          this.$message.error(res.msg || '查询失败')
        }
      }).catch(() => {
        this.loading = false
      })
    },
    search() {
      this.query.page = 1
      this.loadList()
    },
    resetSearch() {
      this.query = {
        page: 1,
        limit: this.query.limit,
        organizationName: '',
        companyName: '',
        administratorName: '',
        administratorPhone: ''
      }
      this.loadList()
    },
    onSizeChange(val) {
      this.query.limit = val
      this.loadList()
    },
    onCurrentChange(val) {
      this.query.page = val
      this.loadList()
    },
    resetForm() {
      this.form = {
        id: null,
        name: '',
        companyName: '',
        socialCreditCode: '',
        manageName: '',
        contactInfo: '',
        orgType: 1,
        stationScopeType: 2,
        dataId: []
      }
      this.searchKey = ''
      this.$nextTick(() => {
        if (this.$refs.formRef) this.$refs.formRef.clearValidate()
        if (this.$refs.stationTree) this.$refs.stationTree.setCheckedKeys([])
      })
    },
    openDrawer(mode, row) {
      if (mode === 'create' && !this.hasPerm(':charging:customer:add')) return
      if (mode === 'edit' && !this.hasPerm(':charging:customer:edit')) return
      if (mode === 'detail' && !this.hasPerm(':charging:customer:detail')) return
      this.drawerMode = mode
      this.drawerVisible = true
      this.createStep = 0
      this.createdCustomer = null
      this.adminAccountForm = { account: '', password: '', fullname: '', phone: '' }
      this.resetForm()
      if (!row) return
      getChargingCustomerDetail(row.id).then(res => {
        if (res.code !== 200) {
          this.$message.error(res.msg || '详情加载失败')
          return
        }
        this.form = Object.assign({}, this.form, res.data || {})
        this.form.stationScopeType = 2
        this.$nextTick(() => {
          if (this.$refs.stationTree) this.$refs.stationTree.setCheckedKeys(this.form.dataId || [])
        })
      })
    },
    submit() {
      this.$refs.formRef.validate(valid => {
        if (!valid) return
        const req = Object.assign({}, this.form, { stationScopeType: 2 })
        const action = this.drawerMode === 'edit' ? updateChargingCustomer : addChargingCustomer
        action(req).then(res => {
          if (res.code === 200) {
            this.$message.success(res.msg || '保存成功')
            this.drawerVisible = false
            this.loadList()
          } else {
            this.$message.error(res.msg || '保存失败')
          }
        })
      })
    },
    // 新增客户向导：第 1 步校验并保存客户，之后进入车队/司机/车辆
    handleCreateNext() {
      if (this.createStep > 0) {
        this.createStep += 1
        return
      }
      if (this.createdCustomer && this.createdCustomer.id) {
        this.createStep = 1
        return
      }
      this.$refs.formRef.validate(valid => {
        if (!valid) return
        const req = Object.assign({}, this.form, { stationScopeType: 2 })
        this.saving = true
        addChargingCustomer(req).then(res => {
          this.saving = false
          if (res.code === 200) {
            this.$message.success('客户已保存，请继续配置车队/司机/车辆')
            const created = res.data || {}
            this.createdCustomer = { id: created.id, name: created.name || this.form.name }
            this.createAdminAccountIfNeeded(created.id)
            this.createStep = 1
            this.loadList()
          } else {
            this.$message.error(res.msg || '保存失败')
          }
        }).catch(() => { this.saving = false })
      })
    },
    handleCreateFinish() {
      const steps = this.$refs.fleetSteps
      const close = () => {
        this.drawerVisible = false
        this.createStep = 0
        this.createdCustomer = null
        this.loadList()
      }
      if (steps && typeof steps.hasUnsaved === 'function' && steps.hasUnsaved()) {
        this.$confirm('还有未保存的司机/车辆输入，完成后将丢失，确认完成？', '提示', {
          type: 'warning',
          confirmButtonText: '仍要完成',
          cancelButtonText: '继续录入'
        }).then(close).catch(() => {})
        return
      }
      close()
    },
    openFinance(row) {
      if (!this.hasPerm(':charging:customer:finance')) return
      this.financeCustomer = Object.assign({}, row || {})
      this.financeDrawerVisible = true
      this.flowQuery.page = 1
      this.loadWallet()
      this.loadFlow()
    },
    loadWallet() {
      if (!this.financeCustomer || !this.financeCustomer.id) return
      getChargingCustomerFinanceWallet(this.financeCustomer.id).then(res => {
        if (res.code === 200) {
          const v = res.data && res.data.walletBalance != null ? res.data.walletBalance : 0
          this.walletBalance = Number(v).toFixed(2)
        } else {
          this.$message.error(res.msg || '查询钱包失败')
        }
      })
    },
    buildFlowReq() {
      const range = this.flowQuery.dateRange || []
      const startTime = range && range.length === 2 ? `${range[0]} 00:00:00` : ''
      const endTime = range && range.length === 2 ? `${range[1]} 23:59:59` : ''
      return {
        organizationId: this.financeCustomer.id,
        page: this.flowQuery.page,
        limit: this.flowQuery.limit,
        startTime,
        endTime,
        flowNo: this.flowQuery.flowNo,
        flowType: this.flowQuery.flowType,
        flowObject: this.flowQuery.flowObject
      }
    },
    loadFlow() {
      if (!this.financeCustomer || !this.financeCustomer.id) return
      this.flowLoading = true
      getChargingCustomerFinanceFlowPage(this.buildFlowReq()).then(res => {
        this.flowLoading = false
        if (res.code === 200) {
          this.flowList = res.data || []
          this.flowTotal = res.count || 0
        } else {
          this.$message.error(res.msg || '查询资金流水失败')
        }
      }).catch(() => {
        this.flowLoading = false
      })
    },
    searchFlow() {
      this.flowQuery.page = 1
      this.loadFlow()
    },
    resetFlow() {
      this.flowQuery = Object.assign({}, this.flowQuery, {
        page: 1,
        limit: 10,
        dateRange: [],
        flowNo: '',
        flowType: '',
        flowObject: ''
      })
      this.loadFlow()
    },
    onFlowSizeChange(val) {
      this.flowQuery.limit = val
      this.flowQuery.page = 1
      this.loadFlow()
    },
    onFlowCurrentChange(val) {
      this.flowQuery.page = val
      this.loadFlow()
    },
    openWalletAdjust() {
      if (!this.hasPerm(':charging:customer:finance:walletAdjust')) return
      this.walletAdjustForm = { action: 'RECHARGE', amount: '', remark: '' }
      this.walletAdjustDrawerVisible = true
    },
    submitWalletAdjust() {
      const amount = Number(this.walletAdjustForm.amount)
      if (!amount || amount <= 0) {
        this.$message.error('请输入正确的金额')
        return
      }
      this.walletAdjustLoading = true
      adjustChargingCustomerWallet({
        organizationId: this.financeCustomer.id,
        action: this.walletAdjustForm.action,
        amount,
        remark: this.walletAdjustForm.remark
      }).then(res => {
        this.walletAdjustLoading = false
        if (res.code === 200) {
          this.$message.success(res.msg || '操作成功')
          this.walletAdjustDrawerVisible = false
          this.loadWallet()
          this.loadFlow()
        } else {
          this.$message.error(res.msg || '操作失败')
        }
      }).catch(() => {
        this.walletAdjustLoading = false
      })
    },
    openAllocationAdjust() {
      if (!this.hasPerm(':charging:customer:finance:allocationAdjust')) return
      this.allocationAdjustForm = { operationObject: 'CHARGING_USER', operationMode: 'EQUAL', amount: '', targetIds: [], remark: '' }
      this.allocationUserKeyword = ''
      this.allocationUsers = []
      this.allocationTree = []
      this.allocationGroups = []
      this.loadAllocationUsers()
      this.allocationAdjustDrawerVisible = true
    },
    loadAllocationUsers() {
      if (!this.financeCustomer || !this.financeCustomer.id) return
      this.allocationTree = []
      this.allocationGroups = []
      this.allocationUsers = []
      getChargingCustomerAllocationUsers(this.financeCustomer.id).then(res => {
        if (res.code !== 200) {
          this.$message.error(res.msg || '查询充电用户失败')
          return
        }
        const data = res.data || {}
        // 兼容：后端返回 { groups, users } 或历史平铺数组
        const groups = Array.isArray(data) ? [{ fleetName: '未编队', status: 1, users: data }] : (data.groups || [])
        const flat = Array.isArray(data) ? data : (data.users || [])
        this.allocationGroups = groups
        this.allocationUsers = flat
        this.allocationTree = groups.map(group => {
          const fleetId = group.fleetId
          const users = group.users || []
          return {
            key: 'fleet-' + (fleetId == null ? 'unassigned' : fleetId),
            label: `${group.fleetName || '未编队'}（${users.length}人）${group.status === 0 ? ' [已停用]' : ''}`,
            disabled: group.status === 0,
            children: users.map(user => ({
              key: 'user-' + user.id,
              label: `${user.userAccount || ''}（余额 ${user.cash == null ? 0 : user.cash} 元）`,
              driverId: user.id
            }))
          }
        })
        this.$nextTick(() => {
          this.checkAllAllocationTree(false)
        })
      })
    },
    filterAllocationNode(value, data) {
      if (!value) return true
      return String(data.label || '').toLowerCase().indexOf(String(value).toLowerCase()) > -1
    },
    checkAllAllocationTree(checked) {
      const tree = this.$refs.allocationTree
      if (!tree) return
      tree.setCheckedKeys(checked ? this.allocationTree.filter(node => !node.disabled).map(node => node.key) : [])
      this.syncAllocationSelection()
    },
    syncAllocationSelection() {
      const tree = this.$refs.allocationTree
      if (!tree) return
      const ids = tree.getCheckedNodes()
        .filter(node => node.driverId != null)
        .map(node => node.driverId)
      this.allocationAdjustForm.targetIds = ids
    },
    submitAllocationAdjust() {
      const raw = this.allocationAdjustForm.amount
      if (raw === '' || raw === null || raw === undefined) {
        this.$message.error('请输入金额（正数分配，负数扣回）')
        return
      }
      const amount = Number(raw)
      if (!Number.isFinite(amount) || amount === 0) {
        this.$message.error('请输入非0金额（正数分配，负数扣回）')
        return
      }
      if (!this.allocationAdjustForm.targetIds || !this.allocationAdjustForm.targetIds.length) {
        this.$message.error('请选择操作对象')
        return
      }
      this.allocationAdjustLoading = true
      adjustChargingCustomerAllocation({
        organizationId: this.financeCustomer.id,
        amount,
        operationObject: this.allocationAdjustForm.operationObject,
        operationMode: this.allocationAdjustForm.operationMode,
        targetIds: this.allocationAdjustForm.targetIds,
        remark: this.allocationAdjustForm.remark
      }).then(res => {
        this.allocationAdjustLoading = false
        if (res.code === 200) {
          this.$message.success(res.msg || '操作成功')
          this.allocationAdjustDrawerVisible = false
          this.loadWallet()
          this.loadFlow()
        } else {
          this.$message.error(res.msg || '操作失败')
        }
      }).catch(() => {
        this.allocationAdjustLoading = false
      })
    },
    exportFlow() {
      if (!this.hasPerm(':charging:customer:finance:export')) return
      if (!this.financeCustomer || !this.financeCustomer.id) {
        this.$message.error('客户信息缺失，无法导出')
        return
      }
      this.exportLoading = true
      const req = Object.assign({}, this.buildFlowReq(), { page: 1, limit: 5000 })
      downloadChargingCustomerFinanceFlow(req).then(res => {
        this.exportLoading = false
        if (res.code === 200 && res.data && res.data.id) {
          this.$refs.downloadProgress.open(res.data.id)
        } else {
          this.$message.error(res.msg || '导出失败')
        }
      }).catch(() => {
        this.exportLoading = false
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.charging-customer-page {
  .page-alert {
    margin-bottom: 12px;

    ::v-deep .el-alert__title {
      font-size: 14px;
      font-weight: 600;
    }

    ::v-deep .el-alert__description {
      font-size: 13px;
      line-height: 1.6;
      margin: 4px 0 0;
    }
  }

  .tenant-filter {
    padding-bottom: 0;

    .filter-form {
      ::v-deep .el-form-item {
        margin-bottom: 12px;
      }

      ::v-deep .el-form-item__label {
        color: #606266;
        font-weight: 400;
      }

      .filter-actions {
        margin-left: auto;
      }
    }
  }

  .cell-main {
    font-size: 14px;
    color: #1f2d3d;
    font-weight: 500;
    line-height: 1.5;
  }

  .cell-normal {
    color: #303133;
  }

  .cell-sub {
    font-size: 12px;
    color: #909399;
    line-height: 1.6;
  }

  .empty-block {
    padding: 32px 0;
    color: #909399;

    i {
      font-size: 32px;
      color: #c0c4cc;
    }

    p {
      margin: 8px 0 16px;
    }
  }
}

.op-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;

  .el-button {
    margin-left: 0 !important;
  }
}

.station-search {
  margin-bottom: 10px;
}
.station-tree-wrap.is-disabled {
  pointer-events: none;
  opacity: 0.75;
}
.drawer-body {
  padding: 0 20px 70px;
  overflow-y: auto;
  height: calc(100vh - 120px);
}
.drawer-footer {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 12px 20px;
  text-align: right;
  border-top: 1px solid #ebeef5;
  background: #fff;
}

.finance-drawer-body {
  padding: 16px 20px 76px;
  overflow-y: auto;
  height: calc(100vh - 120px);
}
.finance-drawer-footer {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 12px 20px;
  text-align: right;
  border-top: 1px solid #ebeef5;
  background: #fff;
}
.finance-cards {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 16px;
  width: 100%;
  margin-bottom: 16px;
}
.finance-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 18px;
  border-radius: 12px;
  background: #fff;
  border: 1px solid #ebeef5;
  min-height: 100px;
  box-sizing: border-box;
}
@media (max-width: 768px) {
  .finance-cards {
    grid-template-columns: 1fr;
  }
}
.finance-card-wallet {
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.finance-card-wallet-body {
  display: flex;
  align-items: center;
  gap: 14px;
  flex: 1;
  min-width: 0;
}
.finance-card-icon {
  width: 52px;
  height: 52px;
  flex-shrink: 0;
}
.finance-card-content {
  flex: 1;
  min-width: 0;
}
.finance-card-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}
.finance-card-sub {
  font-size: 13px;
  color: #606266;
  line-height: 18px;
}
.finance-card-money {
  margin-top: 4px;
  font-size: 22px;
  font-weight: 700;
  color: #303133;
  line-height: 1.2;
}
.finance-card-actions-side {
  display: flex;
  flex-direction: column;
  flex-wrap: nowrap;
  align-items: stretch;
  justify-content: flex-end;
  gap: 8px;
  flex-shrink: 0;
  margin: 0;
  min-width: 92px;
}
.finance-card-actions-side .el-button {
  margin: 0;
}
.finance-section {
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 12px;
  padding: 14px 14px 6px;
}
.finance-section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 4px 10px;
  font-weight: 600;
  color: #303133;
}
.finance-filter {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin: 0 0 10px;
  padding: 0 4px;
}
.adjust-drawer-body {
  padding: 16px 20px 70px;
  overflow-y: auto;
  height: calc(100vh - 120px);
}
.adjust-drawer-footer {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 12px 20px;
  text-align: right;
  border-top: 1px solid #ebeef5;
  background: #fff;
}
.money-in {
  color: #67c23a;
}
.money-out {
  color: #f56c6c;
}
.allocation-wallet {
  height: 36px;
  line-height: 36px;
  padding: 0 12px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background: #fff;
  color: #303133;
}
.allocation-mode-wrap {
  width: 100%;
}
.allocation-mode-tip {
  margin-top: 10px;
  padding: 8px 10px;
  font-size: 12px;
  line-height: 1.55;
  color: #606266;
  background: #f5f7fa;
  border-radius: 4px;
  border-left: 3px solid #409eff;
}
.allocation-mode-tip-title {
  margin: 0 0 6px;
  font-weight: 600;
  color: #303133;
}
.allocation-mode-tip-list {
  margin: 0;
  padding-left: 18px;
}
.allocation-mode-tip-list li {
  margin-bottom: 4px;
}
.allocation-mode-tip-list li:last-child {
  margin-bottom: 0;
}
.allocation-user-panel {
  border: 1px solid #ebeef5;
  border-radius: 4px;
}
.allocation-user-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 10px;
  border-bottom: 1px solid #ebeef5;
}
.allocation-user-search {
  flex: 1;
}
.allocation-user-list {
  max-height: 220px;
  overflow-y: auto;
  padding: 6px 8px;
  display: flex;
  flex-direction: column;
  gap: 0;
}
.allocation-user-item {
  margin: 0 0 2px;
  margin-right: 0 !important;
  height: auto;
  line-height: 1.35;
}
.allocation-user-item ::v-deep .el-checkbox__label {
  line-height: 1.35;
  padding-left: 6px;
}

.allocation-fleet-tree {
  max-height: 320px;
  overflow: auto;
  width: 100%;
}

.customer-create-steps {
  margin-bottom: 16px;
}

.create-section {
  margin-bottom: 8px;
}
.create-section + .create-section {
  border-top: 1px dashed #ebeef5;
  padding-top: 12px;
}
.create-section__title {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
}
.create-section__title i {
  color: #409eff;
  margin-right: 4px;
}
.create-section__desc {
  margin-left: 8px;
  font-weight: 400;
  color: #909399;
  font-size: 12px;
}
.drawer-step-hint {
  margin-right: auto;
  color: #909399;
  font-size: 12px;
}
.drawer-footer {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
