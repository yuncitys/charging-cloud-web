<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <div class="flex total">
        <div class="totalAmount">总收益金额:<span>{{ totalAmount }}</span></div>
        <div class="balanceAmount">余额:<span>{{ balanceAmount }}</span></div>
      </div>
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="流水号">
          <el-input v-model.trim="listQuery.withdrawCode" style="width: 170px" placeholder="请输入流水号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="提现状态">
          <el-select v-model="listQuery.status" style="width: 150px" placeholder="全部" clearable @change="handleFilter" @clear="handleFilter">
            <el-option v-for="item in tags" :key="item.id" :label="item.title" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button type="primary" icon="el-icon-plus" @click="showDialog = true">提现</el-button>
        </el-form-item>
      </el-form>

      <el-table
        id="tableBox"
        :key="tableKey"
        v-loading="listLoading"
        :data="list"
        element-loading-text="加载中..."
        fit
        highlight-current-row
        style="width: 100%;"
      >
        <el-table-column label="流水 / 运营商户" min-width="230">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.withdrawCode || '-' }}</div>
            <div class="cell-sub">{{ scope.row.operatorName || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="打款账号 / 用户" min-width="220">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.openId || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>申请用户</em>{{ scope.row.withdrawUser || '-' }}</span>
              <span class="cell-meta__item"><em>打款用户</em>{{ scope.row.payUser || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="金额信息" width="170">
          <template slot-scope="scope">
            <div class="cell-meta">
              <span class="cell-meta__item"><em>申请</em>{{ displayValue(scope.row.money) }}</span>
              <span class="cell-meta__item"><em>付款</em>{{ displayValue(scope.row.actualAmount) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态 / 打款方式" min-width="170">
          <template slot-scope="scope">
            <div class="cell-normal">{{ $dict.formatWithdrawCashStatus(scope.row.status) }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>方式</em>{{ $dict.formatWithdrawPayType(scope.row.payType) }}</span>
              <span
                v-if="scope.row.withdrawRate !== null && scope.row.withdrawRate !== undefined && scope.row.withdrawRate !== ''"
                class="cell-meta__item"
              ><em>费率</em>{{ scope.row.withdrawRate }}%</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="备注 / 驳回原因" min-width="180">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.remarks || '-' }}</div>
            <div :class="['cell-sub', scope.row.failReason ? 'text-danger' : '']">{{ scope.row.failReason || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="时间" width="210" prop="createTime" sortable>
          <template slot-scope="scope">
            <div class="cell-normal">申请 {{ scope.row.createTime | formatDate }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>打款</em>{{ scope.row.payTime | formatDate }}</span>
              <span class="cell-meta__item"><em>更新</em>{{ scope.row.updateTime | formatDate }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" align="right" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button
                v-if="scope.row.status === 'APPLYING' && btnAuthen.permsVerifAuthention(':finance:record:addMoney')"
                type="primary"
                size="mini"
                @click="openPayWindow(scope.row)"
              >打款</el-button>
              <el-button
                v-if="scope.row.status === 'APPLYING' && btnAuthen.permsVerifAuthention(':finance:record:reject')"
                type="primary"
                size="mini"
                @click="openRejectWindow(scope.row)"
              >驳回</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无提现记录</p>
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

      <el-dialog
        v-if="showDialog"
        :visible.sync="showDialog"
        title="提现"
        :append-to-body="true"
        @close="showDialog = false"
      >
        <el-form
          ref="withdrawData"
          :model="withdrawData"
          label-position="left"
          label-width="100px"
          style="width: 600px; margin-left:50px;"
          :rules="Rules"
        >
          <el-form-item :label="'金额'" prop="money">
            <el-input v-model="withdrawData.money" placeholder="请输入金额" clearable type="number" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="btnBClick('withdrawData')">确定</el-button>
            <el-button @click="showDialog = false">取消</el-button>
          </el-form-item>
        </el-form>
      </el-dialog>

      <el-dialog
        v-if="showDialog1"
        :visible.sync="showDialog1"
        title="驳回"
        :append-to-body="true"
        @close="showDialog1 = false"
      >
        <el-form
          ref="rejectData"
          :model="rejectData"
          label-position="left"
          label-width="100px"
          style="width: 600px; margin-left:50px;"
          :rules="rejectRules"
        >
          <el-form-item :label="'提现单号'" prop="withdrawCode">
            <el-input v-model="rejectData.withdrawCode" type="text" disabled />
          </el-form-item>
          <el-form-item :label="'驳回原因'" prop="failReason">
            <el-input v-model="rejectData.failReason" placeholder="请输入驳回原因" clearable type="textarea" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="rejectClick('rejectData')">确定</el-button>
            <el-button @click="showDialog1 = false">取消</el-button>
          </el-form-item>
        </el-form>
      </el-dialog>

      <el-dialog
        v-if="showDialog2"
        :visible.sync="showDialog2"
        title="打款"
        :append-to-body="true"
        @close="showDialog2 = false"
      >
        <el-form
          ref="payData"
          :model="payData"
          label-position="left"
          label-width="100px"
          style="width: 600px; margin-left:50px;"
          :rules="payRules"
        >
          <el-form-item :label="'提现单号'" prop="withdrawCode">
            <el-input v-model="payData.withdrawCode" type="text" disabled />
          </el-form-item>
          <el-form-item :label="'付款方式'" prop="payType">
            <el-radio-group v-model="payData.payType">
              <el-radio
                v-for="item in withdrawPayTypeOptions.filter(i => String(i.value) !== '0')"
                :key="'wpt-' + item.value"
                :label="item.value"
              >{{ item.label }}</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item :label="'付款备注'" prop="remarks">
            <el-input v-model="payData.remarks" placeholder="请输入打款备注" clearable type="textarea" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="payClick('payData')">确定</el-button>
            <el-button @click="showDialog2 = false">取消</el-button>
          </el-form-item>
        </el-form>
      </el-dialog>

    </div>
  </div>
</template>

<script>
import {
  getList,
  updateWithdrawCashStatus,
  updateAdminUserCash,
  gotoWithdrawCash
} from '@/api/finance/record.js'
import {
  parseTime
} from '@/utils/index'
import {
  getRouter
} from '@/api/user'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing, vue/multi-word-component-names -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'record',
  components: {},
  filters: {
    formatDate: function(time) {
      if (!time) {
        return ''
      }
      return parseTime(time)
    }
  },
  data() {
    return {
      withdrawData: {
        money: ''
      },
      rejectData: {
        withdrawCode: '',
        failReason: ''
      },
      payData: {
        withdrawCode: '',
        payType: 1,
        remarks: ''
      },
      showDialog: false,
      showDialog1: false,
      showDialog2: false,
      listLoading: true,
      page: 1,
      limit: 10,
      list: [],
      total: 10,
      listQuery: {
        page: 1,
        limit: 10,
        status: '',
        withdrawCode: ''
      },
      tableKey: 0,
      tags: [],
      withdrawPayTypeOptions: [],
      totalAmount: 0,
      balanceAmount: 0,
      Rules: {
        money: [{
          required: true,
          message: '请输入提现金额',
          trigger: 'change'
        }]
      },
      payRules: {
        payType: [{
          required: true,
          message: '请选择付款方式',
          trigger: 'change'
        }],
        withdrawCode: [{
          required: true,
          message: '请输入付款单号',
          trigger: 'change'
        }],
        remarks: [{
          required: true,
          message: '请输入付款备注',
          trigger: 'change'
        }]
      },
      rejectRules: {
        withdrawCode: [{
          required: true,
          message: '请输入付款单号',
          trigger: 'change'
        }],
        failReason: [{
          required: true,
          message: '请输入拒绝原因',
          trigger: 'change'
        }]
      }
    }
  },
  mounted() {

  },
  created() {
    this.$dict.getSelectorOptions('withdraw_cash_status').then(list => {
      this.tags = (list || []).map(item => ({ id: item.value, title: item.label }))
    })
    this.$dict.getSelectorOptions('withdraw_pay_type', { numeric: true }).then(list => {
      this.withdrawPayTypeOptions = list || []
    })
    this.getLists()
    this.getAdminInfo()
    this.isPc = !this.$common.isMobile()
  },
  methods: {
    displayValue(val) {
      return val === null || val === undefined || val === '' ? '-' : val
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getLists()
    },
    resetFilter() {
      this.listQuery.withdrawCode = ''
      this.listQuery.status = ''
      this.listQuery.page = 1
      this.getLists()
    },
    getLists() {
      this.listLoading = true
      getList(this.listQuery).then(res => {
        if (res.code === 200) {
          console.log(res)
          this.list = res.data
          this.total = res.count
          this.listLoading = false
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    payClick() {
      this.$common.throttle(this.WithdrawCash(), 2000)
    },
    openPayWindow(row) {
      this.showDialog2 = true
      this.payData.withdrawCode = row.withdrawCode
    },
    WithdrawCash(row) {
      this.$confirm('是否确认打款?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        console.log('付款请求参数：', this.payData)
        updateWithdrawCashStatus(this.payData).then(res => {
          if (res.code === 200) {
            this.$message({
              type: 'success',
              message: res.msg
            })
            this.showDialog2 = false
            this.getLists()
          } else {
            this.$message.error(res.msg)
          }
        })
      })
    },
    rejectClick() {
      this.$common.throttle(this.AdminUserCash(), 2000)
    },
    openRejectWindow(row) {
      this.showDialog1 = true
      this.rejectData.withdrawCode = row.withdrawCode
    },
    AdminUserCash() {
      this.$confirm('是否确认驳回?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        console.log('驳回操作请求参数：', this.rejectData)
        updateAdminUserCash(this.rejectData).then(res => {
          if (res.code === 200) {
            this.$message({
              type: 'success',
              message: res.msg
            })
            this.showDialog1 = false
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
    resetForm(formName) {
      this.$refs[formName].resetFields()
    },
    getAdminInfo() {
      getRouter().then(res => {
        if (res.code === 200) {
          const adminUser = res.data.adminUser
          this.balanceAmount = adminUser.balanceAmount
          this.totalAmount = adminUser.totalAmount
          this.$forceUpdate()
          console.log(this.balanceAmount, this.totalAmount)
        }
      })
    },
    btnBClick() {
      this.$common.throttle(this.onWithdraw, 2000)
    },
    onWithdraw() {
      this.$refs['withdrawData'].validate(valid => {
        if (valid) {
          console.log('提现请求数据：', this.withdrawData)
          const {
            balanceAmount
          } = this
          const money = this.withdrawData.money
          // if (money % 1 !== 0) {
          // 	this.$message.error('请输入整数')
          // 	return false
          // }
          if (money < 1) {
            this.$message.error('最低提现额度1元')
            return false
          }
          if (parseFloat(money) > parseFloat(balanceAmount)) {
            this.$message.error('余额不足')
            return false
          }
          this.withdrawData.money = parseInt(money * 100)
          gotoWithdrawCash(this.withdrawData).then(res => {
            if (res.code === 200) {
              this.showDialog = false
              this.resetForm('withdrawData')
              this.$message.success(res.msg)
              this.getLists()
            } else {
              this.$message.error(res.msg)
            }
          })
        } else {
          console.log('不通过')
          return false
        }
      })
    }
  }
}
</script>

<style>
  .flex {
    display: flex;
  }

  .total {
    margin-bottom: 30px;
  }

  .totalAmount,
  .balanceAmount {
    font-size: 30px;
    color: #333333;
  }

  .totalAmount span,
  .balanceAmount span {
    color: red;
  }

  .balanceAmount {
    margin-left: 60px;
  }
</style>
