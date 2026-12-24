<template>
  <div v-if="1" class="app-container">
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

      <el-table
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
        <el-table-column prop="feeName" label="方案名称" min-width="180" show-overflow-tooltip />
        <el-table-column label="方案详情" min-width="380">
          <template slot-scope="scope">
            <div v-for="(item, index) in scope.row.detailList" :key="index" class="cell-meta">
              <span class="cell-meta__item"><em>时段</em>{{ item.stTime }}~{{ item.enTime }}</span>
              <span class="cell-meta__item"><em>电费</em>￥{{ item.powerPrice }}</span>
              <span class="cell-meta__item"><em>服务费</em>￥{{ item.serviceFee }}</span>
            </div>
          </template>
        </el-table-column>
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
                v-if="btnAuthen.permsVerifAuthention(':netWorkDot:charge:carCharge:delete')"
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
  getList,
  deleteDevicePrice
} from '@/api/netWorkDot/charge/chargeList.js'
import {
  parseTime
} from '@/utils/index'
import addPage from './components/carCharge/addPage.vue'
import editPage from './components/carCharge/editPage.vue'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'carCharge',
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
      tableKey: 0,
      listLoading: true,
      page: 1,
      limit: 10,
      list: [],
      total: 10,
      listQuery: {
        page: 1,
        limit: 10,
        feeName: '',
        ruleId: 2
      }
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
          this.list = list
          list.forEach((item, index) => {
            if (item.bill) {
              const bill = JSON.parse(item.bill)
              item.detailList = []
              item.priceContents.forEach((item1, index1) => {
                const stTime = item1.beginTime.substring(0, 2) + ':' + item1.beginTime.substring(2, 4)
                const enTime = item1.endTime.substring(0, 2) + ':' + item1.endTime.substring(2, 4)

                const obj = {
                  stTime: stTime,
                  enTime: enTime,
                  powerPrice: '',
                  serviceFee: '',
                  totalPrice: ''
                }

                if (Number(item1.flag) === 0) {
                  obj.powerPrice = bill.jian
                  obj.serviceFee = bill.jianEx
                  obj.totalPrice = Number(bill.jianEx) + Number(bill.jian)
                } else if (Number(item1.flag) === 1) {
                  obj.powerPrice = bill.feng
                  obj.serviceFee = bill.fengEx
                  obj.totalPrice = Number(bill.fengEx) + Number(bill.feng)
                } else if (Number(item1.flag) === 2) {
                  obj.powerPrice = bill.ping
                  obj.serviceFee = bill.pingEx
                  obj.totalPrice = Number(bill.pingEx) + Number(bill.ping)
                } else if (Number(item1.flag) === 3) {
                  obj.powerPrice = bill.gu
                  obj.serviceFee = bill.guEx
                  obj.totalPrice = Number(bill.guEx) + Number(bill.gu)
                }
                item.detailList.push(obj)
              })
            }
          })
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
    },
    resetForm(formName) {
      this.$refs[formName].resetFields()
    }
  }
}
</script>

<style scoped="scoped" lang="scss">
  .flex {
    display: flex;
  }

  .left {
    margin-right: 20px;
  }

  .inputBoxx2 {
    margin-top: 10px !important;
    width: 100%;
  }

  .inputBoxx2 .inputCom {
    width: 35%;
    margin-right: 30px;
  }

  .inputBoxx1 {
    width: 100%;
  }

  .inputBoxx1 .inputCom {
    width: 35%;
    margin-right: 30px;
  }

  .inputBtnn {
    margin-top: 10px !important;
  }

  .formItem {
    margin-bottom: 25px;
  }

  .price-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;

    .price-input {
      margin-left: 10px;
    }
  }

  .price-period-item {
    display: flex;
    justify-content: flex-start;
    align-items: center;
  }

  .select-priod-type {
    margin-left: 20px;
    min-width: 250px;
  }

  .scheme-dialog {
    min-width: 550px;
  }

  .reduce-svg {
    width: 24px;
    height: 24px;
    margin-right: 5px;
    flex-grow: 0;
    flex-shrink: 0;
  }

  .add-svg {
    width: 28px;
    height: 28px;
    margin-right: 10px;
  }

  .add-period-item {
    padding-bottom: 15px;
    padding-top: 15px;
  }
</style>
