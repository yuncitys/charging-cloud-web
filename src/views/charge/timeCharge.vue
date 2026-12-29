<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="方案名称">
          <el-input v-model.trim="listQuery.feeName" style="width: 170px" placeholder="请输入方案名称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <addPage @getLists="getLists" />
        </el-form-item>
      </el-form>
    </div>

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
      <el-table-column label="方案名称 / 计费周期" min-width="220">
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.feeName || '-' }}</div>
          <div class="cell-meta">
            <span class="cell-meta__item"><em>计费周期</em>{{ $dict.formatChargeBillingCycle(scope.row.realTimeCharging) }}</span>
            <span class="cell-meta__item"><em>充满自停</em>{{ scope.row.config && scope.row.config.AutostopConfig && scope.row.config.AutostopConfig.isAutostop != null ? (scope.row.config.AutostopConfig.isAutostop === 1 ? '是' : '否') : '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="remark" label="收费说明" min-width="180" show-overflow-tooltip />
      <el-table-column prop="detail" label="方案详情" min-width="220" show-overflow-tooltip />
      <el-table-column label="创建 / 更新" width="230">
        <template slot-scope="scope">
          <div class="cell-normal">{{ scope.row.createTime | formatDate }}</div>
          <div class="cell-meta">
            <span class="cell-meta__item"><em>创建人</em>{{ scope.row.createUser || '-' }}</span>
            <span class="cell-meta__item"><em>更新人</em>{{ scope.row.updateUser || '-' }}</span>
            <span class="cell-meta__item"><em>更新时间</em>{{ scope.row.updateTime | formatDate }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="right" width="160" fixed="right">
        <template slot-scope="scope">
          <div class="op-actions">
            <editPage :row_data="scope.row" @getLists="getLists" />
            <el-button
              v-if="btnAuthen.permsVerifAuthention(':netWorkDot:charge:timeCharge:delete')"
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
          <p>暂无收费方案</p>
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
</template>

<script>
import {
  getList,
  deleteDevicePrice
} from '@/api/netWorkDot/charge/chargeList.js'
import {
  parseTime
} from '@/utils/index'
import addPage from './components/timeCharge/addPage.vue'
import editPage from './components/timeCharge/editPage.vue'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'timeCharge',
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
        feeName: '',
        priceType: 0,
        ruleId: 1
      },
      tableKey: 0
    }
  },
  created() {
    this.getLists()
  },
  methods: {
    getLists() {
      this.listLoading = true
      getList(this.listQuery).then(res => {
        if (res.code === 200) {
          console.log(res)
          const list = res.data || []
          if (list.length !== 0) {
            list.forEach((item, index) => {
              if (item.priceContents.length !== 0) {
                const arr = []
                item.priceContents.forEach((item1, index1) => {
                  const detail = item1.duration + '小时' + '/' + item1.money + '元'
                  arr[index1] = detail
                  item.detail = arr.join(';')
                })
              } else {
                item.datail = ''
              }
              if (item.priceView !== '') {
                let priceViewDetail = {}
                if (typeof (item.priceView) === 'string') {
                  priceViewDetail = JSON.parse(item.priceView)
                } else {
                  priceViewDetail = item.priceView
                }
                item.priceView = priceViewDetail
              }
              if (item.config !== '') {
                let autostopConfigDetail = {}
                if (typeof (item.config) === 'string') {
                  autostopConfigDetail = JSON.parse(item.config)
                } else {
                  autostopConfigDetail = item.config
                }
                item.config = autostopConfigDetail
              }
            })
          }
          this.list = list
          console.log(list)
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
          id
        }
        console.log(data)
        deleteDevicePrice(data).then(res => {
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
      this.listQuery.feeName = ''
      this.listQuery.page = 1
      this.getLists()
    }
  }
}
</script>

<style scoped="scoped">
  .flex {
    display: flex;
  }

  .left {
    margin-right: 20px;
  }
</style>
