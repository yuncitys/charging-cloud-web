<template>
  <div class="app-container">
    <div class="filter-container">
      <el-input
        v-model="searchForm.name"
        style="width: 150px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请输入渠道名称"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter()"
      />
      <el-input
        v-model="searchForm.code"
        style="width: 150px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请输入渠道编号"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter()"
      />
      <el-button
        type="primary"
        style="margin-right: 20px ;"
        class="filter-item"
        icon="el-icon-search"
        @click="handleFilter"
      >
        查询
      </el-button>

      <el-button
        v-if="btnAuthen.permsVerifAuthention(':payment:method:add')"
        type="primary"
        style="margin-right: 20px ;"
        class="filter-item"
        icon="el-icon-plus"
        @click="add"
      >
        新增
      </el-button>

      <el-table id="tableBox" :key="tableKey" v-loading="listLoading" :data="list" element-loading-text="拼命加载中......" fithighlight-current-row style="width: 100%;" align="center">
        <el-table-column type="index" width="50" label="序号" />
        <el-table-column prop="channelName" label="支付渠道" />
        <el-table-column prop="serviceProviderId" label="渠道服务商">
          <template slot-scope="scope">
            <span>{{ formatServiceProvider(scope.row.serviceProviderId) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="methodName" label="支付方式" />
        <el-table-column prop="methodCode" label="支付代码" />
        <!-- <el-table-column prop="enabledmark" label="状态" align="center">
            <template v-slot="scope">
                <el-switch v-model="scope.row.enabledmark"
                    active-value="1"
                    inactive-value="0"
                    @change="updateStatus(scope.row)">
                </el-switch>
            </template>
        </el-table-column> -->
        <el-table-column prop="createTime" label="创建时间" />
        <el-table-column label="操作" width="150" align="center">
          <template #default="{row}">
            <el-tooltip v-if="btnAuthen.permsVerifAuthention(':payment:method:edit')" class="item" effect="dark" content="修改" placement="top">
              <el-button type="primary" size="mini" icon="el-icon-edit" @click="edit(row)" />
            </el-tooltip>
            <el-tooltip v-if="btnAuthen.permsVerifAuthention(':payment:method:delete')" class="item" effect="dark" content="删除本条数据" placement="top">
              <el-button icon="el-icon-delete" size="mini" type="danger" @click="del(row)" />
            </el-tooltip>
          </template>
        </el-table-column>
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

      <!-- 修改 -->
      <edit v-if="param.visible" :visible.sync="param.visible" :param="param" @search="search" />
    </div>
  </div>
</template>

<script>
import edit from './components/edit'
import { getList, del, update } from '@/api/channelPaymentInfo'
import { formatServiceProvider, loadServiceProviderDict } from '@/utils/payChannel'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'paymentInfo',
  components: { edit },
  data() {
    return {
      serviceProviderList: [],
      param: {
        visible: false,
        title: '新增',
        id: ''
      },
      queryTypeOptions: [
        { key: 'methodname', display_name: '支付方式' },
        { key: 'methodcode', display_name: '支付代码' }
      ],
      searchForm: {
        page: 1,
        limit: 10,
        name: '',
        code: '',
        serviceProviderId: ''
      },
      page: 1,
      limit: 10,
      total: 10,
      tableKey: 0,
      listLoading: false,
      list: []
    }
  },
  created() {
    this.search()
    this.serviceList()
  },
  methods: {
    formatServiceProvider,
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
    async serviceList() {
      this.serviceProviderList = await loadServiceProviderDict()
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
    },
    updateStatus(row) {
      debugger
      update(row.id, row).then(res => {
        this.$message.success(res.msg)
      })
    }
  }
}
</script>
