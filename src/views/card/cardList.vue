<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="卡号">
          <el-input v-model.trim="listQuery.cardNo" style="width: 170px" placeholder="请输入卡号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="卡状态">
          <el-select v-model="listQuery.cardStatus" style="width: 140px" placeholder="全部" clearable @change="handleFilter">
            <el-option v-for="item in tags" :key="item.id" :label="item.title" :value="item.id" />
          </el-select>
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
          <addPage @getLists="getLists" />
          <el-button
            type="primary"
            :loading="downloadLoading"
            icon="el-icon-download"
            @click="handleDownload1"
          >模板下载</el-button>
          <uploadExcel @getLists="getLists" />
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
        <el-table-column label="卡号 / 用户" min-width="190">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.cardNo || '-' }}</div>
            <div class="cell-sub">{{ scope.row.userName || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="金额信息" min-width="260">
          <template slot-scope="scope">
            <div class="cell-meta">
              <span class="cell-meta__item"><em>余额</em>{{ displayValue(scope.row.cardCash) }}</span>
              <span class="cell-meta__item"><em>支付</em>{{ displayValue(scope.row.realityPayMoney) }}</span>
              <span class="cell-meta__item"><em>赠送</em>{{ displayValue(scope.row.giveMoney) }}</span>
              <span class="cell-meta__item"><em>单次</em>{{ displayValue(scope.row.perPayMoney) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="卡状态" width="110" align="center">
          <template slot-scope="scope">
            <span :class="['cell-normal', scope.row.cardStatus == 1 ? 'text-danger' : '']">
              {{ $dict.formatChargeCardStatus(scope.row.cardStatus) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="创建 / 更新" width="250" prop="createTime" sortable>
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.createTime | formatDate }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>创建人</em>{{ scope.row.createUser || '-' }}</span>
              <span class="cell-meta__item"><em>更新人</em>{{ scope.row.updateUser || '-' }}</span>
              <span class="cell-meta__item"><em>更新时间</em>{{ scope.row.updateTime | formatDate }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="300" align="right" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <editPage :row_data="scope.row" @getLists="getLists" />
              <addMoney :row_data="scope.row" @getLists="getLists" />
              <el-button
                v-if="scope.row.cardStatus == 0 && btnAuthen.permsVerifAuthention(':card:cardList:loss')"
                type="warning"
                size="mini"
                @click="onlossCard(scope.row.cardNo, 1)"
              >挂失</el-button>
              <el-button
                v-if="scope.row.cardStatus == 1 && btnAuthen.permsVerifAuthention(':card:cardList:loss')"
                type="primary"
                size="mini"
                @click="onlossCard(scope.row.cardNo, 0)"
              >恢复</el-button>
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':card:cardList:delete')"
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
            <p>暂无电卡用户</p>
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
  getList,
  deleteCard,
  lossCard
} from '@/api/card/cardList.js'
import {
  parseTime
} from '@/utils/index'
import addPage from './components/addPage.vue'
import editPage from './components/editPage.vue'
import addMoney from './components/addMoney.vue'
import uploadExcel from './components/uploadExcel.vue'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'cardList',
  components: {
    addPage,
    editPage,
    uploadExcel,
    addMoney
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
      fullscreenLoading: false,
      showExcel: false,
      downloadLoading: false,
      listLoading: true,
      page: 1,
      limit: 10,
      list: [],
      total: 10,
      listQuery: {
        page: 1,
        limit: 10,
        cardNo: '',
        cardStatus: '',
        createTimeStart: '',
        createTimeEnd: ''
      },
      tags: [],
      tableKey: 0,
      showAddMoney: false,
      addMoney: {
        cardNo: '',
        realityPayMoney: '',
        giveMoney: ''
      },
      time: ''
    }
  },
  created() {
    this.$dict.getChargeCardStatusOptions().then(list => {
      this.tags = (list || []).map(i => ({ id: i.value, title: i.label }))
    })
    this.getLists()
  },
  methods: {
    displayValue(val) {
      return val === null || val === undefined || val === '' ? '-' : val
    },
    // 模板下载
    handleDownload1() {
      import('@/vendor/Export2Excel').then(excel => {
        const tHeader = ['卡号', '用户名', '卡余额', '实际支付金额', '赠送金额']
        const data = []
        excel.export_json_to_excel({
          header: tHeader,
          data,
          filename: '充电卡导入模板'
        })
        this.downloadLoading = false
      })
    },
    formatJson(filterVal, jsonData) {
      return jsonData.map(v => filterVal.map(j => v[j]))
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
          this.list = res.data
          this.total = res.count
          this.listLoading = false
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    onlossCard(cardNo, status) {
      this.$confirm(status === 1 ? '是否挂失充电卡?' : '是否恢复该电卡?恢复后可正常使用', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        const data = {
          cardNo,
          status
        }
        console.log(data)
        lossCard(data).then(res => {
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
        deleteCard(data).then(res => {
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
      this.listQuery.cardNo = ''
      this.listQuery.cardStatus = ''
      this.listQuery.createTimeStart = ''
      this.listQuery.createTimeEnd = ''
      this.time = ''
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
  .avatar-uploader-icon {
    border: 1px dashed #d9d9d9 !important;
    border-radius: 6px;
    cursor: pointer;
    position: relative;
    overflow: hidden;
  }

  .avatar-uploader-icon {
    font-size: 28px;
    color: #8c939d;
    width: 178px;
    height: 178px;
    line-height: 178px;
    text-align: center;
  }

  .avatar {
    width: 178px;
    height: 178px;
    display: block;
  }
</style>
