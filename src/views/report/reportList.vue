<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="预留手机号">
          <el-input v-model.trim="listQuery.reservedPhone" style="width: 170px" placeholder="请输入预留手机号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="处理状态">
          <el-select v-model="listQuery.status" style="width: 150px" placeholder="全部" clearable @change="handleFilter">
            <el-option v-for="item in tags" :key="item.id" :label="item.title" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="故障时间">
          <el-date-picker
            v-model="time"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            format="yyyy-MM-dd"
            value-format="yyyy-MM-dd"
            style="width: 280px"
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
      <el-table-column label="头像" width="70" align="center">
        <template slot-scope="scope">
          <imgView :img-src="scope.row.headImg" />
        </template>
      </el-table-column>
      <el-table-column label="用户 / 手机号" min-width="170">
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.userName || '-' }}</div>
          <div class="cell-sub">{{ scope.row.reservedPhone || '-' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="设备 / 端口" min-width="170" prop="deviceCode" sortable>
        <template slot-scope="scope">
          <div class="cell-normal">{{ scope.row.deviceCode || '-' }}</div>
          <div class="cell-sub">端口 {{ scope.row.port || '-' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="反馈内容" min-width="220" prop="feebackContent" show-overflow-tooltip>
        <template slot-scope="scope">
          <span class="cell-normal">{{ scope.row.feebackContent || '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="处理状态" width="130" align="center">
        <template slot-scope="scope">
          <el-tag :type="scope.row.status == 1 ? 'success' : 'danger'" size="mini">
            {{ formatFeedbackStatus(scope.row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="故障时间" width="170" prop="createTime" sortable>
        <template slot-scope="scope">
          <span class="cell-sub">{{ scope.row.createTime | formatDate }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="120" align="right" fixed="right">
        <template slot-scope="scope">
          <div class="op-actions">
            <el-button
              v-if="scope.row.status == 0 && btnAuthen.permsVerifAuthention(':report:reportList:confirm')"
              type="primary"
              size="mini"
              @click="update(scope.row.id)"
            >确认处理</el-button>
          </div>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-document" />
          <p>暂无故障申诉</p>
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
  updateDeviceFeeBackList
} from '@/api/report/reportList.js'
import { parseTime } from '@/utils/index'
import { formatDictLabel } from '@/utils/dictionary'
import imgView from '@/components/Common/imgView.vue'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'reportList',
  components: {
    imgView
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
        status: '',
        reservedPhone: '',
        createTimeStart: '',
        createTimeEnd: ''
      },
      tableKey: 0,
      tags: [],
      time: ''
    }
  },
  mounted() {
    this.$dict.getSelectorOptions('feedback_handle_status', { numeric: true }).then(list => {
      this.tags = (list || []).map(item => ({ id: item.value, title: item.label }))
    })
    this.getLists()
  },
  created() {
    this.isPc = !this.$common.isMobile()
  },
  methods: {
    formatFeedbackStatus(val) {
      return formatDictLabel('feedback_handle_status', val)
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
      this.listQuery.reservedPhone = ''
      this.listQuery.status = ''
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
          this.list = res.data
          this.total = res.count
          this.listLoading = false
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    update(id) {
      this.$confirm('是否确认处理?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        const data = {
          id: id
        }
        console.log(data)
        updateDeviceFeeBackList(data).then(res => {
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
    resetForm(formName) {
      this.$refs[formName].resetFields()
    }
  }
}
</script>

<style>

</style>
