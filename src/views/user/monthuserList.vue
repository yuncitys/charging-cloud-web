<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="用户昵称">
          <el-input v-model.trim="listQuery.userName" style="width: 150px" placeholder="请输入用户昵称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model.trim="listQuery.phoneNumber" style="width: 150px" placeholder="请输入手机号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="用户ID">
          <el-input v-model.trim="listQuery.userCode" style="width: 150px" placeholder="请输入用户ID" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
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
        <el-table-column label="用户 / 月卡" min-width="220">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.userName || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>ID</em>{{ scope.row.userCode || '-' }}</span>
              <span class="cell-meta__item"><em>手机号</em>{{ scope.row.phoneNumber || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="月卡信息" min-width="210">
          <template slot-scope="scope">
            <div class="cell-meta">
              <span class="cell-meta__item"><em>编号</em>{{ scope.row.code || '-' }}</span>
              <span class="cell-meta__item"><em>购买</em>{{ scope.row.days || 0 }} 月</span>
              <span class="cell-meta__item"><em>金额</em>{{ displayValue(scope.row.money) }}</span>
              <span class="cell-meta__item"><em>类型</em>{{ monthCardTypeText(scope.row.monthCardType) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="规则 / 限制" min-width="220">
          <template slot-scope="scope">
            <div class="cell-meta">
              <span class="cell-meta__item"><em>包月规则</em>{{ chargingMonthTypeText(scope.row.chargingMonthType) }}</span>
              <span class="cell-meta__item"><em>续费</em>{{ scope.row.renewType == 1 ? '从过期时间开始续费' : '常规续费' }}</span>
              <span class="cell-meta__item"><em>单月</em>{{ scope.row.monthTotalStr || '-' }}</span>
              <span class="cell-meta__item"><em>单日</em>{{ scope.row.dayTotalStr || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="虚拟卡" width="80" align="center">
          <template slot-scope="scope">
            <span class="cell-sub">{{ scope.row.isVirtualCard == 1 ? '是' : '否' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="起至日期" width="190" prop="startTime" sortable>
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.startTime | formatDate }}</div>
            <div class="cell-sub">截至 {{ scope.row.endTime | formatDate }}</div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="300" align="right" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button type="primary" size="mini" @click="handleOperateHistory(scope.row)">月卡操作记录</el-button>
              <el-button type="primary" size="mini" @click="handleOperateHistory(scope.row)">月卡续费</el-button>
              <el-button type="danger" size="mini" @click="handleOperateHistory(scope.row)">月卡注销</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无月卡用户</p>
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
} from '@/api/user/monthCardUser.js'
import {
  parseTime
} from '@/utils/index'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'monthuserList',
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
        createTimeStart: '',
        createTimeEnd: '',
        page: 1,
        limit: 10
      },
      time: ''
    }
  },
  created() {
    this.getLists()
    this.isPc = !this.$common.isMobile()
  },
  methods: {
    displayValue(val) {
      return val === null || val === undefined || val === '' ? '-' : val
    },
    monthCardTypeText(v) {
      return { 0: '仅充电', 1: '仅停车', 2: '停车+充电' }[Number(v)] || '-'
    },
    chargingMonthTypeText(v) {
      return { 1: '限次数包月', 2: '限总时长包月' }[Number(v)] || '-'
    },
    handleOperateHistory(row) {
      const userCode = row.userCode || ''
      this.$router.push({
        name: 'monthUserOperRecord',
        query: {
          userId: userCode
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
          list.forEach((item, index) => {
            let unit = ''
            if (item.chargingMonthType === 1) {
              unit = '次'
            } else {
              unit = '分钟'
            }
            const monthTotalStr = item.monthTotal === undefined ? 0 + unit : item.monthTotal + unit
            const dayTotalStr = item.dayTotal === undefined ? 0 + unit : item.dayTotal + unit
            item.monthTotalStr = monthTotalStr
            item.dayTotalStr = dayTotalStr
          })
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
