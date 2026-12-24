<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="手机号">
          <el-input v-model.trim="listQuery.phone" style="width: 170px" placeholder="请输入手机号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="time"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            format="yyyy-MM-dd HH:mm:ss"
            value-format="yyyy-MM-dd HH:mm:ss"
            :default-time="['00:00:00', '23:59:59']"
            style="width: 340px"
            @change="dateChange"
          />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table id="tableBox" :key="tableKey" v-loading="listLoading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%;">
      <el-table-column label="运营商户 / 姓名" min-width="210">
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.operatorName || '-' }}</div>
          <div class="cell-sub">{{ scope.row.userName || '-' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="手机号 / 地址" min-width="200">
        <template slot-scope="scope">
          <div class="cell-normal">{{ scope.row.phoneNumber || '-' }}</div>
          <div class="cell-sub">{{ scope.row.city || '-' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="时间" width="180">
        <template slot-scope="scope">
          <span class="cell-sub">{{ scope.row.createTime | formatDate }}</span>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-document" />
          <p>暂无加盟合作数据</p>
        </div>
      </template>
    </el-table>
    <div class="pagination-container">
      <el-pagination
        :current-page="listQuery.page"
        :page-sizes="[10, 100, 500, 1000]"
        :page-size="listQuery.limit"
        :total="total"
        background
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>
  </div>
</template>

<script>
import {
  getList
} from '@/api/join/joinList.js'
import {
  parseTime
} from '@/utils/index'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'joinList',
  components: {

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
        phone: '',
        createTimeStart: '',
        createTimeEnd: ''
      },
      tableKey: 0,
      time: ''
    }
  },
  mounted() {

  },
  created() {
    this.getLists()

    this.isPc = !this.$common.isMobile()
  },
  methods: {
    handleFilter() {
      this.listQuery.page = 1
      this.getLists()
    },
    resetFilter() {
      this.listQuery.phone = ''
      this.listQuery.createTimeStart = ''
      this.listQuery.createTimeEnd = ''
      this.time = ''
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
    dateChange(e) {
      console.log(e)
      if (e) {
        this.listQuery.createTimeStart = e[0]
        this.listQuery.createTimeEnd = e[1]
      } else {
        this.listQuery.createTimeStart = ''
        this.listQuery.createTimeEnd = ''
      }
      this.handleFilter()
    }
  }
}
</script>

<style>

</style>
