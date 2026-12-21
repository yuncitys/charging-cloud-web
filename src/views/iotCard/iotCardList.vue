<template>
  <div class="app-container">
    <div class="filter-container">
      <el-input
        v-model="listQuery.content"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请输入物联卡号"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter()"
      />
      <el-select
        v-model="listQuery.status"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请选择状态"
        clearable
        @change="handleFilter"
      >
        <el-option v-for="item in tags" :key="item.id" :label="item.title" :value="item.id" />
      </el-select>
      <el-date-picker
        v-model="time"
        type="datetimerange"
        range-separator="至"
        class="filter-item"
        style="margin-right: 20px ;"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        format="yyyy-MM-dd"
        value-format="yyyy-MM-dd HH:mm:ss"
        :default-time="['00:00:00', '23:59:59']"
        @change="dateChange"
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

      <div style="margin: 15px 0;">
        <!-- 新增 -->
        <el-button
          v-if="btnAuthen.permsVerifAuthention(':iot:card:save')"
          style="margin-right: 20px ;"
          type="primary"
          class="filter-item"
          @click="onOpenWindows"
        >
          添加物联网卡
        </el-button>

        <!-- 模板下载 -->
        <el-button
          v-if="btnAuthen.permsVerifAuthention(':iot:card:upload')"
          style="margin-right: 20px ;"
          type="primary"
          class="filter-item"
          :loading="downloadLoading"
          icon="el-icon-download"
          @click="handleDownloadTemplate"
        >
          模板下载
        </el-button>

        <!--批量导入-->
        <uploadExcel @getLists="getLists" />
      </div>

      <el-table
        id="tableBox"
        :key="tableKey"
        v-loading="listLoading"
        :data="list"
        element-loading-text="拼命加载中......"
        fit
        highlight-current-row
        style="width: 100%;"
        align="center"
      >
        <el-table-column type="index" width="55" label="序号" align="center">
          <template slot-scope="scope"><span>{{ scope.$index+(page - 1) * limit + 1 }} </span></template>
        </el-table-column>
        <el-table-column label="卡号" prop="iccid" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column label="msisdn" prop="msisdn" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column label="IMSI" prop="imsi" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column label="运营商" prop="channelName" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column label="可用流量（M）" prop="packageCanUsage" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column label="已用流量（M）" prop="packageHasUsage" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column label="状态" prop="cardStatus" align="center" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <el-tag>{{ $dict.formatIotCardStatus(scope.row.cardStatus) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" align="center" :show-overflow-tooltip="isPc" />
        <el-table-column prop="createTime" label="创建时间" align="center" sortable :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <span>{{ scope.row.createTime | formatDate }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="updateTime" label="更新时间" align="center" sortable :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            <span>{{ scope.row.updateTime | formatDate }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="320">
          <template slot-scope="scope">
            <div style="display: flex;justify-content: center;align-items: center;">
              <!-- 编辑 -->
              <editPage :row_data="scope.row" @getLists="getLists" />

              <!-- 详情 -->
              <div v-if="btnAuthen.permsVerifAuthention(':iot:card:info')" style="margin-left: 10px;" size="mini">
                <card-info :row_data="scope.row" />
              </div>

              <el-button
                v-if="btnAuthen.permsVerifAuthention(':iot:card:delete')"
                type="danger"
                style="margin-left: 10px;"
                size="mini"
                @click="remove(scope.row.id)"
              > 删除
              </el-button>
            </div>
          </template>
        </el-table-column>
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
