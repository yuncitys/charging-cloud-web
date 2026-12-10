<template>
  <div class="app-container">
    <div class="filter-container">
      <el-input
        v-model="listQuery.organizationName"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请输入商户名称"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter()"
      />
      <el-input
        v-model="listQuery.administratorName"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请输入商户管理员"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter()"
      />
      <el-input
        v-model="listQuery.administratorPhone"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请输入联系方式"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter()"
      />
      <el-input
        v-model="listQuery.companyName"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请输入公司名称"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter()"
      />
      <el-input
        v-model="listQuery.socialCreditCode"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请输入社会统一信用代码"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter()"
      />
      <el-button type="primary" style="margin-right: 20px ;" class="filter-item" icon="el-icon-search" @click="handleFilter">
        查询
      </el-button>
      <!-- 新增互联商户 -->
      <div style="margin: 15px 0;">
        <el-button v-if="btnAuthen.permsVerifAuthention(':interconnection:merchant:add')" type="primary" @click="addOrUpdateHandle()">添加</el-button>
      </div>
      <el-table
        id="tableBox"
        :key="tableKey"
        v-loading="listLoading"
        :data="list"
        element-loading-text="拼命加载中......"
        fit
        highlight-current-row
        style="width: 100%;"
        align="center"
      >
        <el-table-column type="index" width="55" label="序号" align="center">
          <template slot-scope="scope"><span>{{ scope.$index+(page - 1) * limit + 1 }} </span></template>
        </el-table-column>
        <el-table-column prop="name" label="商户名称" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="companyName" label="公司名称" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="socialCreditCode" label="社会信用代码" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="manageName" label="机构管理员" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="contactInfo" label="联系方式" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column label="合作模式" align="center" width="110">
          <template slot-scope="scope">{{ partnerTypeText(scope.row.partnerType) }}</template>
        </el-table-column>
        <el-table-column label="开票档案" align="center" width="120">
          <template slot-scope="scope">
            <el-tag v-if="scope.row.invoiceProfileStatus === null || scope.row.invoiceProfileStatus === undefined" size="mini" type="info">未建档</el-tag>
            <el-tag v-else :type="invoiceProfileTag(scope.row.invoiceProfileStatus)" size="mini">{{ invoiceProfileText(scope.row.invoiceProfileStatus) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="updateTime" label="更新时间" align="center" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <span>{{ scope.row.updateTime | formatDate }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="180">
          <template slot-scope="scope">
            <div style="display: flex; justify-content: center; align-items: center;">
              <el-button type="primary" size="mini" @click="toMerchantDetail(scope.row)">详情</el-button>
              <el-dropdown size="mini" trigger="click" style="margin-left: 10px;" @command="cmd => handleMoreCommand(cmd, scope.row)">
                <el-button type="primary" size="mini">更多<i class="el-icon-arrow-down el-icon--right" /></el-button>
                <el-dropdown-menu slot="dropdown">
                  <el-dropdown-item
                    v-if="btnAuthen.permsVerifAuthention(':interconnection:merchant:edit')"
                    command="edit"
                  >编辑商户</el-dropdown-item>
                  <el-dropdown-item
                    v-if="btnAuthen.permsVerifAuthention(':payment:tradeMerchant:add')"
                    command="tradeEntry"
                  >进件</el-dropdown-item>
                  <el-dropdown-item
                    v-if="btnAuthen.permsVerifAuthention(':merchantInvoiceProfile:view')"
                    command="invoice"
                  >开票设置</el-dropdown-item>
                  <el-dropdown-item
                    v-if="btnAuthen.permsVerifAuthention(':interconnection:merchant:delete')"
                    command="delete"
                    divided
                  >删除商户</el-dropdown-item>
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
    <merchantDialog ref="merchantForm" @getMerchantList="getMerchantList" />
  </div>
</template>

<script>
import {
  getMerchantList,
  deleteMerchant
} from '@/api/interconnection/merchant.js'
import { getMerchantDetail } from '@/api/interconnection/merchantInfo'
import {
  parseTime
} from '@/utils/index'
import merchantDialog from './components/merchantDialog.vue'
export default {
  name: 'InterconnectionMerchantList',
  components: {
    merchantDialog
  },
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
      listLoading: true,
      formVisible: false,
      page: 1,
      limit: 10,
      list: [],
      total: 10,
      listQuery: {
        page: 1,
        limit: 10,
        operatorType: 2,
        organizationName: '',
        companyName: '',
        administratorName: '',
        administratorPhone: '',
        socialCreditCode: ''
      },
      tableKey: 0
    }
  },
  created() {
    this.getMerchantList()
  },
  methods: {
    partnerTypeText(type) {
      return { 1: '直营', 2: '代理', 3: '渠道商' }[Number(type)] || '-'
    },
    invoiceProfileText(status) {
      return { 0: '待补全', 1: '待审核', 2: '已生效', 3: '已停用' }[Number(status)] || '未建档'
    },
    invoiceProfileTag(status) {
      return { 0: 'info', 1: 'warning', 2: 'success', 3: 'danger' }[Number(status)] || 'info'
    },
    /** 详情：与平台商户共用同一个详情页（平台商户信息 / 经营与财务 / 开票信息 / 进件信息） */
    toMerchantDetail(row) {
      if (!row || !row.id) return
      // 只缓存详情页需要的展示字段，避免把互联密钥等明文写进 sessionStorage
      const brief = {
        id: row.id,
        name: row.name,
        companyName: row.companyName,
        socialCreditCode: row.socialCreditCode,
        manageName: row.manageName,
        contactInfo: row.contactInfo,
        type: 2
      }
      try {
        sessionStorage.setItem('merchantTradeEntryMerchantInfo', JSON.stringify(brief))
      } catch (e) {
        // ignore quota / private mode
      }
      this.$router.push({
        name: 'interconnectionMerchantDetail',
        query: { merchantId: row.id }
      })
    },
    /** 进件：复用支付进件页面 */
    toTradeEntryAdd(row) {
      if (!row || !row.id) return
      this.$router.push({
        path: '/tradeEntry/add',
        query: { merchantId: row.id }
      })
    },
    /** 编辑：列表不再返回密钥，先按 id 取完整详情再打开抽屉 */
    openEditDrawer(row, startStep) {
      getMerchantDetail(row.id).then(res => {
        const data = (res && res.data) || row
        this.$refs.merchantForm.openDialog(data, false, startStep || 1)
      }).catch(() => {
        this.$message.error('获取商户详情失败')
      })
    },
    handleMoreCommand(command, row) {
      if (command === 'tradeEntry') {
        this.toTradeEntryAdd(row)
        return
      }
      if (command === 'edit') {
        this.openEditDrawer(row)
        return
      }
      if (command === 'invoice') {
        this.openEditDrawer(row, 3)
        return
      }
      if (command === 'delete') {
        this.handleDelete(row.id)
      }
    },
    getMerchantList() {
      this.listLoading = true
      getMerchantList(this.listQuery).then(res => {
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
    handleDelete(id) {
      this.$confirm('这一操作将永久删除该记录。你想继续吗?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        deleteMerchant(id).then(res => {
          if (res.code === 200) {
            this.$message({
              type: 'success',
              message: res.msg
            })
            this.getMerchantList()
          } else {
            this.$message.error(res.msg)
          }
        })
      })
    },
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.getMerchantList()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.getMerchantList()
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getMerchantList()
    },
    addOrUpdateHandle(row, isDetail) {
      this.formVisible = true
      this.$nextTick(() => {
        this.$refs.merchantForm.openDialog(row, isDetail)
      })
    },
    refresh(isrRefresh) {
      this.formVisible = false
      if (isrRefresh) this.reset()
    },
    reset() {
      this.handleFilter()
    }
  }
}
</script>
