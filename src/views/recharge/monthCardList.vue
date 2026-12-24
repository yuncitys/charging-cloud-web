<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="套餐名称">
          <el-input v-model.trim="listQuery.name" style="width: 190px" placeholder="请输入套餐名称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <addPage @getLists="getLists" />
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
        row-key="id"
        :tree-props="{children: 'children', hasChildren: 'hasChildren'}"
      >
        <el-table-column label="套餐 / 站点" min-width="240">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.name || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>运营商户</em>{{ scope.row.operatorName || '-' }}</span>
              <span class="cell-meta__item"><em>运营站点</em>{{ scope.row.networkName || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="规则" min-width="260">
          <template slot-scope="scope">
            <div class="cell-meta">
              <span class="cell-meta__item"><em>月卡类型</em>{{ monthCardTypeText(scope.row.monthCardType) }}</span>
              <span class="cell-meta__item"><em>购买权限</em>{{ buyLimitText(scope.row.buyLimit) }}</span>
              <span class="cell-meta__item"><em>续费规则</em>{{ renewTypeText(scope.row.renewType) }}</span>
              <span class="cell-meta__item"><em>虚拟卡</em>{{ virtualCardText(scope.row.virtualCardEnabled) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="包月限制" min-width="220">
          <template slot-scope="scope">
            <div class="cell-meta">
              <span class="cell-meta__item"><em>包月类型</em>{{ chargingMonthTypeText(scope.row.chargingMonthType) }}</span>
              <span class="cell-meta__item"><em>单月</em>{{ scope.row.monthTotalStr || '-' }}</span>
              <span class="cell-meta__item"><em>单日</em>{{ scope.row.dayTotalStr || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="创建 / 更新" width="240">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.createTime | formatDate }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>创建人</em>{{ scope.row.createUser || '-' }}</span>
              <span class="cell-meta__item"><em>编辑人</em>{{ scope.row.updateUser || '-' }}</span>
              <span class="cell-meta__item"><em>更新时间</em>{{ scope.row.updateTime | formatDate }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="right" width="170" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <editPage :row_data="scope.row" @getLists="getLists" />
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':sys:month:card:delete')"
                type="danger"
                size="mini"
                @click="del(scope.row.id)"
              >删除</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无月卡套餐</p>
          </div>
        </template>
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
  </div>
</template>

<script>
import {
  page,
  del
} from '@/api/monthCard/monthCardList.js'
import {
  parseTime
} from '@/utils/index'
import addPage from './components/monthCard/addPage.vue'
import editPage from './components/monthCard/editPage.vue'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'monthCardList',
  components: {
    addPage,
    editPage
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
        name: ''
      },
      tableKey: 0
    }
  },
  created() {
    this.getLists()
    this.isPc = !this.$common.isMobile()
  },
  methods: {
    monthCardTypeText(value) {
      if (value === null || value === undefined || value === '') return '-'
      return { 0: '仅充电', 1: '仅停车', 2: '停车+充电' }[Number(value)] || '-'
    },
    buyLimitText(value) {
      if (value === null || value === undefined || value === '') return '-'
      return { 0: '无限制', 1: '仅小区用户' }[Number(value)] || '-'
    },
    renewTypeText(value) {
      if (value === null || value === undefined || value === '') return '-'
      return { 0: '常规续费', 1: '从过期时间开始续费' }[Number(value)] || '-'
    },
    virtualCardText(value) {
      if (value === null || value === undefined || value === '') return '-'
      return Number(value) === 1 ? '是' : '否'
    },
    chargingMonthTypeText(value) {
      if (value === null || value === undefined || value === '') return '-'
      return { 1: '限次数包月', 2: '限总时长包月' }[Number(value)] || '-'
    },
    getLists() {
      this.listLoading = true
      page(this.listQuery).then(res => {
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
    },
    del(id) {
      this.$confirm('这一操作将永久删除该记录。你想继续吗?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        const data = {
          id: id
        }
        console.log(data)
        del(data).then(res => {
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
      this.listQuery.page = 1
      this.getLists()
    },
    resetForm(formName) {
      this.$refs[formName].resetFields()
    }
  }
}
</script>

<style scoped="scoped">
  .flex {
    display: flex;
  }
</style>
