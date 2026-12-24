<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="流水号">
          <el-input v-model.trim="searchForm.serialNumber" placeholder="请输入流水号" clearable style="width: 190px" @keyup.enter.native="search" />
        </el-form-item>
        <el-form-item label="支付状态">
          <el-select v-model="searchForm.paymentStatus" placeholder="全部" clearable style="width: 140px" @change="search">
            <el-option
              v-for="(item,index) in payStatusList"
              :key="index"
              :value="item.value"
              :label="item.label"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="渠道商">
          <el-select v-model="searchForm.serviceProviderId" clearable filterable placeholder="全部" style="width: 180px" @change="search">
            <el-option v-for="item in serviceProviderList" :key="item.enCode" :label="item.fullName" :value="item.enCode" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="search">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table id="tableBox" :key="tableKey" v-loading="listLoading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%;">
        <el-table-column label="流水号 / 支付方式" min-width="220">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.serialNumber || '-' }}</div>
            <div class="cell-sub">{{ scope.row.paymentMethodCode || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="渠道服务商 / 第三方流水" min-width="230">
          <template slot-scope="scope">
            <div class="cell-normal">{{ formatServiceProvider(scope.row.serviceProviderId) }}</div>
            <div class="cell-sub">{{ scope.row.channelSn || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="金额 / 状态" width="150">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.paymentAmount | amount }} 元</div>
            <div class="cell-sub">{{ formatPaymentStatus(scope.row.paymentStatus) }}</div>
          </template>
        </el-table-column>
        <el-table-column label="返回信息" min-width="200">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.returnInfo || '-' }}</div>
            <div class="cell-sub">{{ scope.row.returnCode || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="请求数据" width="100" align="right" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button
                v-if="scope.row.request || scope.row.response"
                type="primary"
                size="mini"
                @click="showReqAndRes(scope.row.request, scope.row.response, scope.row.serialNumber)"
              >查看</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无支付日志</p>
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

      <req-and-res v-show="reqAndResVisible" ref="ReqAndRes" />
    </div>
  </div>
</template>
<script>
import { getList, del } from '@/api/billPaymentLog'
import { formatServiceProvider, loadServiceProviderDict } from '@/utils/payChannel'
import { formatDictLabel, getSelectorOptions } from '@/utils/dictionary'
import ReqAndRes from './ReqAndRes'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'billPaymentLog',
  components: { ReqAndRes },
  filters: {
    amount(number) {
      return isNaN(number) ? 0.00 : parseFloat((number / 100).toFixed(2))
    }
  },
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
        paymentStatus: '',
        serialNumber: '',
        createTimeStart: '',
        createTimeEnd: '',
        serviceProviderId: '',
        paymentMethodCode: ''
      },
      reqAndResVisible: false,
      param: {
        visible: false,
        title: '新增',
        id: ''
      },
      serviceProviderList: [],
      payStatusList: []
    }
  },
  created() {
    loadServiceProviderDict().then(list => {
      this.serviceProviderList = list
    })
    getSelectorOptions('pay_payment_status', { numeric: true }).then(list => {
      this.payStatusList = list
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
      this.searchForm.serialNumber = ''
      this.searchForm.paymentStatus = ''
      this.searchForm.serviceProviderId = ''
      this.searchForm.page = 1
      this.getLists()
    },
    search() {
      this.getLists()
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
    showReqAndRes(req, res, serialnumber) {
      this.reqAndResVisible = true
      this.$refs.ReqAndRes.init(req, res, serialnumber)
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
