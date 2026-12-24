<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="用户邮箱">
          <el-input v-model.trim="searchForm.email" style="width: 180px" placeholder="请输入用户邮箱" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="用户手机号">
          <el-input v-model.trim="searchForm.phone" style="width: 180px" placeholder="请输入用户手机号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table id="tableBox" :key="tableKey" v-loading="listLoading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%;">
        <el-table-column label="用户 / 联系方式" min-width="190">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.userCode || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>手机</em>{{ scope.row.phone || '-' }}</span>
              <span v-if="scope.row.email" class="cell-meta__item"><em>邮箱</em>{{ scope.row.email }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="发票抬头 / 税号" min-width="230">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.taxName || '-' }}</div>
            <div class="cell-sub">{{ scope.row.taxNum || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="开户行 / 账号" min-width="200">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.bank || '-' }}</div>
            <div class="cell-sub">{{ scope.row.bankNum || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="发票性质" width="120" align="center">
          <template #default="scope">
            <span class="cell-normal">{{ formatInvoiceTitleType(scope.row.property) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="默认" width="90" align="center">
          <template #default="scope">
            <el-switch
              v-model="scope.row.isDefault"
              :active-value="1"
              :inactive-value="0"
              disabled
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" align="right" fixed="right">
          <template #default="{row}">
            <div class="op-actions">
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':invoiceCustomer:addOrUpdate')"
                type="primary"
                size="mini"
                @click="edit(row)"
              >修改</el-button>
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':invoiceCustomer:delete')"
                type="danger"
                size="mini"
                @click="del(row)"
              >删除</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无发票抬头</p>
          </div>
        </template>
      </el-table>

      <div class="pagination-container">
        <el-pagination
          :current-page="searchForm.page"
          :page-sizes="[10, 20, 30, 50]"
          :page-size="searchForm.limit"
          :total="total"
          background
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>

      <!-- 修改 -->
      <edit v-if="param.visible" :visible.sync="param.visible" :param="param" @search="search" />
    </div>
  </div>
</template>

<script>
import edit from './components/edit'
import { page as getList, del } from '@/api/customerInvoice/invoice'
import { formatDictLabel } from '@/utils/dictionary'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'customerInvoice',
  components: { edit },
  data() {
    return {
      page: 1,
      limit: 10,
      total: 10,
      tableKey: 0,
      listLoading: false,
      list: [],
      param: {
        visible: false,
        title: '新增',
        id: ''
      },
      searchForm: {
        page: 1,
        limit: 10,
        email: '',
        phone: ''
      }
    }
  },
  created() {
    this.$dict.getSelector('invoice_title_type')
    this.search()
  },
  methods: {
    formatInvoiceTitleType(code) {
      return formatDictLabel('invoice_title_type', code)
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
      this.searchForm.email = ''
      this.searchForm.phone = ''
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
