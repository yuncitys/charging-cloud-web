<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="物联卡号">
          <el-input v-model.trim="listQuery.content" style="width: 170px" placeholder="请输入物联卡号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="listQuery.status" style="width: 140px" placeholder="全部" clearable @change="handleFilter">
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
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':iot:card:save')"
            type="primary"
            icon="el-icon-plus"
            @click="onOpenWindows"
          >添加物联网卡</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':iot:card:upload')"
            type="primary"
            :loading="downloadLoading"
            icon="el-icon-download"
            @click="handleDownloadTemplate"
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
        <el-table-column label="卡号 / 标识" min-width="220">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.iccid || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>IMSI</em>{{ scope.row.imsi || '-' }}</span>
              <span class="cell-meta__item"><em>MSISDN</em>{{ scope.row.msisdn || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="运营商 / 流量" min-width="200">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.channelName || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>可用</em>{{ scope.row.packageCanUsage || 0 }}M</span>
              <span class="cell-meta__item"><em>已用</em>{{ scope.row.packageHasUsage || 0 }}M</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="110" align="center">
          <template slot-scope="scope">
            <span class="cell-normal">{{ $dict.formatIotCardStatus(scope.row.cardStatus) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" min-width="150" show-overflow-tooltip>
          <template slot-scope="scope">
            <span class="cell-sub">{{ scope.row.remark || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="时间" width="190" prop="createTime" sortable>
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.createTime | formatDate }}</div>
            <div class="cell-sub">更新 {{ scope.row.updateTime | formatDate }}</div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" align="right" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <editPage :row_data="scope.row" @getLists="getLists" />
              <card-info v-if="btnAuthen.permsVerifAuthention(':iot:card:info')" :row_data="scope.row" />
              <el-button
                v-if="btnAuthen.permsVerifAuthention(':iot:card:delete')"
                type="danger"
                size="mini"
                @click="remove(scope.row.id)"
              >删除</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-document" />
            <p>暂无流量卡</p>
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
      <addPage ref="addPage" @getLists="getLists" />
    </div>
  </div>
</template>

<script>
import {
  getList,
  remove
} from '@/api/iotCard/iotCard.js'
import {
  parseTime
} from '@/utils/index'
import addPage from './components/addPage.vue'
import editPage from './components/editPage.vue'
import uploadExcel from './components/uploadExcel.vue'
import cardInfo from './components/cardInfo.vue'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'iotCardList',
  components: {
    addPage,
    editPage,
    uploadExcel,
    cardInfo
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
      downloadLoading: false,
      page: 1,
      limit: 10,
      list: [],
      total: 10,
      listQuery: {
        page: 1,
        limit: 10,
        content: '',
        status: '',
        createTimeStart: '',
        createTimeEnd: ''
      },
      tableKey: 0,
      time: '',
      tags: []
    }
  },
  mounted() {

  },
  created() {
    this.$dict.getSelector('iot_card_status')
    this.$dict.getIotCardStatusOptions().then(list => {
      this.tags = (list || []).map(i => ({ id: i.value, title: i.label }))
    })
    this.getLists()
  },
  methods: {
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
      this.listQuery.content = ''
      this.listQuery.status = ''
      this.listQuery.createTimeStart = ''
      this.listQuery.createTimeEnd = ''
      this.time = ''
      this.listQuery.page = 1
      this.getLists()
    },
    resetForm(formName) {
      this.$refs[formName].resetFields()
    },
    // 模板下载
    handleDownloadTemplate() {
      this.downloadLoading = true
      import('@/vendor/Export2Excel').then(excel => {
        const tHeader = ['iccid', 'imsi', 'msisdn', '运营商', '可使用流量(M)', '已使用流量(M)', '备注']
        const data = []
        excel.export_json_to_excel({
          header: tHeader,
          data,
          filename: '物联网卡导入模板'
        })
        this.downloadLoading = false
      })
    },
    // 打开新增
    onOpenWindows() {
      this.$nextTick(() => {
        this.$refs.addPage.openSave()
      })
    },
    // 删除操作
    remove(iotCardId) {
      this.$confirm('这一操作将永久删除该记录。你想继续吗?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        const data = {
          iotCardId
        }
        console.log(data)
        remove(data).then(res => {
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
    }
  }
}
</script>
