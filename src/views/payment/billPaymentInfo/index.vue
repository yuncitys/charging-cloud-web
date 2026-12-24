<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="支付状态">
          <el-select v-model="searchForm.paymentStatus" placeholder="全部" clearable style="width: 150px">
            <el-option v-for="item in payStatus" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="支付流水号">
          <el-input v-model.trim="searchForm.paymentSn" placeholder="请输入支付流水号" clearable style="width: 200px" @keyup.enter.native="search" />
        </el-form-item>
        <el-form-item label="渠道商">
          <el-select v-model="searchForm.serviceProviderId" clearable filterable placeholder="全部" style="width: 180px" @change="search">
            <el-option v-for="item in serviceProviderList" :key="item.enCode" :label="item.fullName" :value="item.enCode" />
          </el-select>
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="startTimeAndEndTime"
            type="datetimerange"
            range-separator="至"
            value-format="yyyy-MM-dd HH:mm:ss"
            format="yyyy-MM-dd HH:mm:ss"
            :default-time="['00:00:00', '23:59:59']"
            style="width: 340px"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            @change="aeTimer"
          />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="search">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table id="tableBox" :key="tableKey" v-loading="listLoading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%;">
        <el-table-column label="支付流水 / 渠道" min-width="240">
          <template slot-scope="scope">
            <div class="cell-main">
              <router-link :to="{ name: 'rechargeRecord', query: { payCode: scope.row.paymentSn } }" style="color: inherit;">
                {{ scope.row.paymentSn || '-' }}
              </router-link>
            </div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>渠道</em>{{ formatServiceProvider(scope.row.serviceProviderId) }}</span>
              <span class="cell-meta__item"><em>支付方式</em>{{ scope.row.paymentMethodCode || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="渠道流水 / 付款账号" min-width="230">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.paymentChannelSn || '-' }}</div>
            <div class="cell-sub">{{ scope.row.paymentAccount || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="金额 / 状态" width="150">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.paymentAmount | amount }} 元</div>
            <div class="cell-sub">{{ formatPaymentStatus(scope.row.paymentStatus) }}</div>
          </template>
        </el-table-column>
        <el-table-column label="时间" width="190">
          <template slot-scope="scope">
            <div class="cell-normal">创建 {{ scope.row.createTime || '-' }}</div>
            <div class="cell-sub">支付 {{ scope.row.paymentTime || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column v-if="searchForm.paymentstatus == 13" label="支付机构返回">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.returnInfo || '-' }}</div>
            <div class="cell-sub">{{ scope.row.returnCode || '-' }}</div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无支付流水</p>
          </div>
        </template>
      </el-table>

      <div class="pagination-container">
        <el-pagination
          :current-page="searchForm.page"
          :page-sizes="[10,20,30, 50]"
          :page-size="searchForm.limit"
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
import { getList, del } from '@/api/billPaymentInfo'
import { formatServiceProvider, loadServiceProviderDict } from '@/utils/payChannel'
import { formatDictLabel, getSelectorOptions } from '@/utils/dictionary'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'billPaymentInfo',
  filters: {
    amount(number) {
      return isNaN(number) ? 0.00 : parseFloat((number / 100).toFixed(2))
    }
  }, // "支付流水信息"
  data() {
    return {
      page: 1,
      limit: 10,
      total: 10,
      tableKey: 0,
      listLoading: false,
      list: [],
      searchForm: {
        page: 1,
        limit: 10,
        paymentStatus: 11,
        paymentSn: '',
        createTimeStart: '',
        createTimeEnd: '',
        serviceProviderId: '',
        paymentMethodCode: ''
      },
      payStatus: [],
      param: {
        visible: false,
        title: '新增',
        id: ''
      },
      serviceProviderList: [],
      startTimeAndEndTime: []
    }
  },
  created() {
    loadServiceProviderDict().then(list => {
      this.serviceProviderList = list
    })
    getSelectorOptions('pay_payment_status', { numeric: true }).then(list => {
      this.payStatus = list
    })
    this.getLists()
  },
  methods: {
    formatServiceProvider,
    formatPaymentStatus(code) {
      return formatDictLabel('pay_payment_status', code)
    },
    handleSizeChange(val) {
      this.searchForm.limit = val
      this.getLists()
    },
    handleCurrentChange(val) {
      this.searchForm.page = val
      this.getLists()
    },
    handleFilter() {
      this.searchForm.page = 1
      this.getLists()
    },
    resetFilter() {
      this.searchForm.paymentStatus = 11
      this.searchForm.paymentSn = ''
      this.searchForm.serviceProviderId = ''
      this.searchForm.createTimeStart = ''
      this.searchForm.createTimeEnd = ''
      this.startTimeAndEndTime = []
      this.searchForm.page = 1
      this.getLists()
    },
    search() {
      this.getLists()
    },
    aeTimer(e) {
      if (e) {
        this.searchForm.createTimeStart = e[0]
        this.searchForm.createTimeEnd = e[1]
      } else {
        this.searchForm.createTimeStart = ''
        this.searchForm.createTimeEnd = ''
      }
    },
    add() {
      this.param.title = '新增'
      this.param.id = undefined
      this.param.visible = true
    },
    edit(row) {
      this.param.title = '编辑'
      this.param.id = row.id
      this.param.visible = true
    },
    del(row) {
      this.$confirm('这一操作将永久删除该记录。你想继续吗?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        del(row.id).then(res => {
          this.$message.success(res.msg)
          this.search()
        })
      })
    },
    getLists() {
      this.listLoading = true
      const listQuery = JSON.parse(JSON.stringify(this.searchForm))
      getList(listQuery).then(res => {
        if (res.code === 200) {
          console.log(res)
          this.list = res.data
          this.total = res.count
          this.listLoading = false
        } else {
          this.$message.error(res.msg)
        }
      })
    }
  }
}
</script>
