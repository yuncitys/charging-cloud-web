<template>
  <div class="app-container">
    <div class="filter-container">
      <el-form ref="form" class="form left" :model="searchForm" :inline="true" label-width="auto">
        <el-form-item label="">
          <el-input v-model="searchForm.serialNumber" placeholder="请输入流水号" clearable />
        </el-form-item>
        <el-form-item label="">
          <el-select v-model="searchForm.paymentStatus" placeholder="支付状态" clearable>
            <el-option
              v-for="(item,index) in payStatusList"
              :key="index"
              :value="item.value"
              :label="item.label"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="">
          <el-select v-model="searchForm.serviceProviderId" clearable placeholder="渠道商" class="filter-item" style="width: 180px" @change="search">
            <el-option v-for="item in serviceProviderList" :key="item.enCode" :label="item.fullName" :value="item.enCode" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="el-icon-search" @click="search">搜索</el-button>
        </el-form-item>
      </el-form>

      <el-table id="tableBox" :key="tableKey" v-loading="listLoading" :data="list" element-loading-text="拼命加载中......" fithighlight-current-row style="width: 100%;" align="center">
        <el-table-column prop="serviceProviderId" label="渠道服务商">
          <template slot-scope="scope">
            <span>{{ formatServiceProvider(scope.row.serviceProviderId) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="paymentMethodCode" label="支付方式" />
        <el-table-column prop="serialNumber" label="流水号" min-width="140px" />
        <el-table-column prop="paymentAmount" label="支付金额">
          <template #default="{row}">
            <span>{{ row.paymentAmount | amount }}元</span>
          </template>
        </el-table-column>
        <el-table-column prop="paymentStatus" label="支付状态">
          <template #default="scope">
            <span>{{ formatPaymentStatus(scope.row.paymentStatus) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="request" label="请求第三方数据">
          <template #default="scope">
            <el-button
              v-if="scope.row.request || scope.row.response"
              type="text"
              @click="showReqAndRes(scope.row.request, scope.row.response, scope.row.serialNumber)"
            >查看
            </el-button>
          </template>
        </el-table-column>
        <el-table-column prop="channelSn" label="第三方流水号" show-overflow-tooltip />
        <el-table-column prop="returnCode" label="支付机构返回代码" />
        <el-table-column prop="returnInfo" label="支付机构返回信息" />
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
