<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="商户名称">
          <el-input v-model.trim="listQuery.name" style="width: 170px" placeholder="请输入商户名称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="管理员">
          <el-input v-model.trim="listQuery.manageName" style="width: 150px" placeholder="请输入管理员名称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="联系方式">
          <el-input v-model.trim="listQuery.managePhone" style="width: 150px" placeholder="请输入联系方式" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="公司名称">
          <el-input v-model.trim="listQuery.companyName" style="width: 170px" placeholder="请输入公司名称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="信用代码">
          <el-input v-model.trim="listQuery.socialCreditCode" style="width: 190px" placeholder="请输入统一社会信用代码" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':operator:merchant:add')" type="primary" icon="el-icon-plus" @click="addOrUpdateHandle()">添加</el-button>
        </el-form-item>
      </el-form>

      <el-table
        :key="tableKey"
        v-loading="listLoading"
        :data="list"
        element-loading-text="加载中..."
        fit
        highlight-current-row
        style="width: 100%;"
      >
        <el-table-column label="商户 / 公司" min-width="230">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.name || '-' }}</div>
            <div class="cell-sub">{{ scope.row.companyName || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="信用代码 / 管理员" min-width="230">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.socialCreditCode || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>管理员</em>{{ scope.row.manageName || '-' }}</span>
              <span v-if="scope.row.contactInfo" class="cell-meta__item"><em>联系方式</em>{{ scope.row.contactInfo }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="合作模式 / 开票" min-width="190">
          <template slot-scope="scope">
            <div class="cell-meta">
              <span class="cell-meta__item"><em>合作模式</em>{{ partnerTypeText(scope.row.partnerType) }}</span>
              <span class="cell-meta__item"><em>开票种类</em>{{ $dict.formatMerchantInvoiceType(scope.row.invoiceType) }}</span>
            </div>
            <div class="cell-sub">
              <span v-if="scope.row.invoiceProfileStatus === null || scope.row.invoiceProfileStatus === undefined" class="cell-normal">未建档</span>
              <span v-else class="cell-normal">{{ invoiceProfileText(scope.row.invoiceProfileStatus) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="更新时间" width="170">
          <template slot-scope="scope">
            <span class="cell-sub">{{ scope.row.updateTime | formatDate }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="170" align="right" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button type="primary" size="mini" @click="toTradeEntryDetail(scope.row)">详情</el-button>
              <el-dropdown size="mini" trigger="click" @command="cmd => handleMoreCommand(cmd, scope.row)">
                <el-button type="primary" size="mini">更多<i class="el-icon-arrow-down el-icon--right" /></el-button>
                <el-dropdown-menu slot="dropdown">
                  <el-dropdown-item v-if="btnAuthen.permsVerifAuthention(':operator:merchant:edit')" command="edit">编辑商户</el-dropdown-item>
                  <el-dropdown-item v-if="btnAuthen.permsVerifAuthention(':payment:tradeMerchant:add')" command="tradeEntry">进件</el-dropdown-item>
                  <el-dropdown-item v-if="btnAuthen.permsVerifAuthention(':merchantInvoiceProfile:view')" command="invoice">开票设置</el-dropdown-item>
                  <el-dropdown-item v-if="btnAuthen.permsVerifAuthention(':operator:merchant:delete')" command="delete" divided>删除商户</el-dropdown-item>
                </el-dropdown-menu>
              </el-dropdown>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无商户</p>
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
    </div>
    <merchantDialog ref="merchantFrom" @getLists="getLists" />
    <InvoiceProfileDialog ref="invoiceProfileDialog" @saved="getLists" />
  </div>
</template>

<script>
import {
  getMerchantList,
  deleteMerchant
} from '@/api/merchant/merchant.js'
import {
  parseTime
} from '@/utils/index'
import merchantDialog from './components/merchantDialog.vue'
import InvoiceProfileDialog from './components/InvoiceProfileDialog.vue'
export default {
  name: 'AgentMerchantList',
  components: {
    merchantDialog,
    InvoiceProfileDialog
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
      page: 1,
      limit: 10,
      list: [],
      total: 10,
      listQuery: {
        page: 1,
        limit: 10,
        type: 1,
        name: '',
        manageName: '',
        managePhone: '',
        companyName: '',
        socialCreditCode: ''
      },
      tableKey: 0
    }
  },
  mounted() {

  },
  created() {
    this.$dict.getSelector('merchant_invoice_type')
    this.getLists()
    // this.stopF5Refresh()
  },
  methods: {
    addOrUpdateHandle(row, isDetail) {
      this.formVisible = true
      this.$nextTick(() => {
        this.$refs.merchantFrom.openDialog(row, isDetail)
      })
    },
    toTradeEntryAdd(row) {
      const merchantId = row && row.id ? row.id : ''
      if (!merchantId) return
      this.$router.push({
        path: '/tradeEntry/add',
        query: {
          merchantId
        }
      })
    },
    partnerTypeText(type) {
      return { 1: '直营', 2: '代理', 3: '渠道商' }[Number(type)] || '-'
    },
    invoiceProfileText(status) {
      return { 0: '待补全', 1: '待审核', 2: '已生效', 3: '已停用' }[Number(status)] || '未建档'
    },
    invoiceProfileTag(status) {
      return { 0: 'info', 1: 'warning', 2: 'success', 3: 'danger' }[Number(status)] || 'info'
    },
    handleMoreCommand(command, row) {
      if (command === 'edit') {
        this.addOrUpdateHandle(row, false)
        return
      }
      if (command === 'tradeEntry') {
        this.toTradeEntryAdd(row)
        return
      }
      if (command === 'invoice') {
        this.openInvoiceProfile(row)
        return
      }
      if (command === 'delete') {
        this.handleDelete(row.id)
      }
    },
    openInvoiceProfile(row) {
      if (!row || !row.id) return
      this.$refs.invoiceProfileDialog.open({ id: row.id, name: row.name })
    },
    toTradeEntryDetail(row) {
      const merchantId = row && row.id ? row.id : ''
      if (!merchantId) return
      // 只缓存详情页需要的展示字段，避免把互联密钥等写进 sessionStorage
      const brief = {
        id: row.id,
        name: row.name,
        companyName: row.companyName,
        socialCreditCode: row.socialCreditCode,
        manageName: row.manageName,
        contactInfo: row.contactInfo,
        type: row.type,
        partnerType: row.partnerType,
        settleMode: row.settleMode,
        displayName: row.displayName,
        businessLicenceExpire: row.businessLicenceExpire,
        financeContactName: row.financeContactName,
        financeContactPhone: row.financeContactPhone,
        financeContactEmail: row.financeContactEmail
      }
      try {
        sessionStorage.setItem('merchantTradeEntryMerchantInfo', JSON.stringify(brief))
      } catch (e) {
        // ignore quota / private mode
      }
      this.$router.push({
        name: 'merchantTradeEntryDetail',
        query: {
          merchantId
        }
      })
    },
    getLists() {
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
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.getLists()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.getLists()
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getLists()
    },
    resetFilter() {
      this.listQuery.name = ''
      this.listQuery.manageName = ''
      this.listQuery.managePhone = ''
      this.listQuery.companyName = ''
      this.listQuery.socialCreditCode = ''
      this.listQuery.page = 1
      this.getLists()
    },
    resetForm(formName) {
      this.$refs[formName].resetFields()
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
            this.getLists()
          } else {
            this.$message.error(res.msg)
          }
        })
      })
    },
    stopF5Refresh() {
      document.onkeydown = function(e) {
        var evt = window.event || e
        var code = evt.keyCode || evt.which
        // 屏蔽F1---F12
        if (code > 111 && code < 124) {
          if (evt.preventDefault) {
            evt.preventDefault()
          } else {
            evt.keyCode = 0
            evt.returnValue = false
          }
        }
      }
      // 禁止鼠标右键菜单
      document.oncontextmenu = function(e) {
        return false
      }
      // 阻止后退的所有动作，包括 键盘、鼠标手势等产生的后退动作。
      history.pushState(null, null, window.location.href)
      window.addEventListener('popstate', function() {
        history.pushState(null, null, window.location.href)
      })
    }
  }
}
</script>

<style>

</style>
