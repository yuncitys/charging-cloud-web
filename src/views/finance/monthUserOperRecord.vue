<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="月卡编号">
          <el-input v-model.trim="listQuery.monthCardCode" style="width: 150px" placeholder="请输入月卡编号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="支付单号">
          <el-input v-model.trim="listQuery.payCode" style="width: 160px" placeholder="请输入支付单号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="用户昵称">
          <el-input v-model.trim="listQuery.userName" style="width: 140px" placeholder="请输入用户昵称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model.trim="listQuery.phoneNumber" style="width: 140px" placeholder="请输入手机号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="用户ID">
          <el-input v-model.trim="listQuery.userCode" style="width: 140px" placeholder="请输入用户ID" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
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
        <el-table-column label="月卡 / 支付单" min-width="220">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.monthCardCode || '-' }}</div>
            <div class="cell-sub">支付单号：{{ scope.row.payCode || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="购买用户" min-width="190">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.userName || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>ID</em>{{ scope.row.userCode || '-' }}</span>
              <span v-if="scope.row.phoneNumber" class="cell-meta__item"><em>手机号</em>{{ scope.row.phoneNumber }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="续费信息" min-width="220">
          <template slot-scope="scope">
            <div class="cell-meta">
              <span class="cell-meta__item"><em>购买</em>{{ scope.row.months || 0 }} 月</span>
              <span class="cell-meta__item"><em>金额</em>{{ displayValue(scope.row.money) }}</span>
            </div>
            <div class="cell-meta">
              <span class="cell-meta__item">
                <em>续费规则</em>{{ scope.row.renewType == 1 ? '从过期时间开始续费' : '常规续费' }}
              </span>
              <span class="cell-meta__item">
                <em>操作路径</em>{{ scope.row.operationWay == 1 ? '管理平台' : '用户自助' }}
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="有效期" min-width="200">
          <template slot-scope="scope">
            <div class="cell-normal">续费后：{{ scope.row.renewAfterTime || '-' }}</div>
            <div class="cell-sub">续费前：{{ scope.row.renewBeforeTime || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="备注" prop="remark" min-width="150" show-overflow-tooltip>
          <template slot-scope="scope">
            <span class="cell-sub">{{ scope.row.remark || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="时间" width="190" prop="startTime" sortable>
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.createTime | formatDate }}</div>
            <div class="cell-sub">更新：{{ scope.row.updateTime | formatDate }}</div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无月卡操作记录</p>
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
  </div>
</template>

<script>
import {
  getList
} from '@/api/monthCard/monthCardOperationLogList.js'
import {
  parseTime
} from '@/utils/index'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'monthUserOperRecord',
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
      tableKey: 0,
      page: 1,
      limit: 10,
      total: 10,
      list: [],
      listQuery: {
        userCode: '',
        userName: '',
        phoneNumber: '',
        payCode: '',
        monthCardCode: '',
        createTimeStart: '',
        createTimeEnd: '',
        page: 1,
        limit: 10
      },
      time: ''
    }
  },
  created() {
    const userId = this.$route.query.userId
    this.isPc = !this.$common.isMobile()
    if (userId !== undefined && userId !== '') {
      this.listQuery.userCode = userId
      this.getLists()
    } else {
      this.getLists()
    }
  },
  methods: {
    displayValue(val) {
      return val === null || val === undefined || val === '' ? '-' : val
    },
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.getLists()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.getLists()
    },
    dateChange(e) {
      if (e) {
        this.listQuery.createTimeStart = e[0]
        this.listQuery.createTimeEnd = e[1]
      } else {
        this.listQuery.createTimeStart = ''
        this.listQuery.createTimeEnd = ''
      }
      this.handleFilter()
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getLists()
    },
    resetFilter() {
      this.listQuery.monthCardCode = ''
      this.listQuery.payCode = ''
      this.listQuery.userName = ''
      this.listQuery.phoneNumber = ''
      this.listQuery.userCode = ''
      this.listQuery.createTimeStart = ''
      this.listQuery.createTimeEnd = ''
      this.time = ''
      this.listQuery.page = 1
      this.getLists()
    },
    getLists() {
      this.listLoading = true
      const listQuery = JSON.parse(JSON.stringify(this.listQuery))
      if (listQuery.createTimeStart == null) {
        listQuery.createTimeStart = ''
      }
      if (listQuery.createTimeEnd == null) {
        listQuery.createTimeEnd = ''
      }
      getList(listQuery).then(res => {
        if (res.code === 200) {
          console.log(res)
          const list = res.data || []
          this.list = list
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

<style scoped="scoped">

</style>
