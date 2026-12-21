<template>
  <div style="display: inline-block;">
    <el-button
      v-if="btnAuthen.permsVerifAuthention(rulePerm(':web:splitAccount:save'))"
      type="primary"
      size="mini"
      @click="showformData()"
    >
      设置分成
    </el-button>
    <!-- 编辑 -->
    <el-dialog :visible.sync="dialogVisible" title="设置分成" :append-to-body="true" width="60%" @close="dialogVisible = false">
      <!-- 温馨提示 -->
      <div>
        <p style="color: orange;">温馨提示1：分成比例仅需填写整数（如：想分60%给某个用户则填“60”）；若不需分成给第三方人员，请设置100%给站点归属方。</p>
        <p style="color: orange;">温馨提示2：所有分成比例的总和必须等于100。</p>
        <p style="color: orange;">温馨提示3：添加了电费收取人，则优先结算电费，剩余金额再进行分成。</p>
      </div>
      <!-- 表格 -->
      <el-table v-loading="loading" :data="tableData" border style="width: 100%; margin-top: 10px;" element-loading-text="loading……">
        <el-table-column prop="adminId" label="收款人（收款账号）" width="385">
          <template #default="scope">
            <el-select v-model="scope.row.adminId" placeholder="请选择收款人" style="width: 100%;">
              <el-option
                v-for="item in payeeList"
                :key="item.id"
                :label="item.adminFullname + '(' + item.adminName + ')'"
                :value="item.id"
              />
            </el-select>
          </template>
        </el-table-column>

        <el-table-column prop="splitRate" label="分成比例(%)">
          <template #default="scope">
            <el-input
              v-model="scope.row.splitRate"
              placeholder="请输入分成比例"
              style="width: 100%;"
            />
          </template>
        </el-table-column>

        <el-table-column prop="isHost" label="是否主分成人" width="130">
          <template #default="scope">
            <el-radio
              v-model="scope.row.isHost"
              :label="true"
              @change="handleMainChange(scope.$index)"
            >是</el-radio>
            <el-radio v-model="scope.row.isHost" :label="false">否</el-radio>
          </template>
        </el-table-column>

        <el-table-column prop="remark" label="备注">
          <template #default="scope">
            <el-input
              v-model="scope.row.remark"
              placeholder="请输入备注"
              style="width: 100%;"
            />
          </template>
        </el-table-column>

        <el-table-column label="操作" width="80">
          <template #default="scope">
            <el-button
              type="danger"
              size="small"
              @click="handleDelete(scope.$index)"
            >删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 表格底部操作 -->
      <div style="margin: 10px 0;">
        <el-button type="primary" @click="addRow">+ 新增分成人员</el-button>
        <el-link type="primary" style="margin-left: 10px;" @click="toAddAccount">点击此处去创建收款账号</el-link>
      </div>

      <!-- 弹窗底部 -->
      <div slot="footer" class="dialog-footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveData">保存</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import {
  getSplitAccount,
  saveOrUpdate
} from '@/api/orderSplitAccount/orderSplitAccount.js'
import {
  getAgent
} from '@/api/agent/agentList.js'
import {
  parseTime
} from '@/utils/index'
export default {
  name: 'OrderSplitAccount',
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
  props: {
    row_data: {
      type: Object
    }
  },
  data() {
    return {
      dialogVisible: false, // 弹窗是否显示
      loading: false, // 表格加载状态
      tableData: [], // 表格数据
      payeeList: [] // 收款人下拉列表
    }
  },
  mounted() {

  },
  created() {

  },
  methods: {
    toAddAccount() {
      this.$router.push({
        name: 'agentList'
      })
      this.dialogVisible = false
    },
    showformData() {
      const scope = this.row_data
      this.dialogVisible = true
      this.getAgentList()
      this.getSplitAccount(scope.id)
    },
    resetForm(formName) {
      this.$refs[formName].resetFields()
    },
    getAgentList() {
      getAgent().then(res => {
        if (res.code === 200) {
          this.payeeList = res.data
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    getSplitAccount(networkDotId) {
      const data = {
        networkDotId
      }
      getSplitAccount(data).then(res => {
        if (res.code === 200) {
          if (res.data.length === 0) {
            this.tableData = []
          } else {
            this.tableData = res.data
          }
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    // 添加一行
    addRow() {
      if (this.tableData.length > 0) {
        const previous = this.tableData.length - 1 < 0 ? 0 : this.tableData.length - 1
        if (this.tableData[previous].adminId === '' || this.tableData[previous].adminId == null || this.tableData[previous].adminId === undefined) {
          this.$message.error('请选择收款账号')
          return false
        }
        // 原判断是 == ''，数字 0 视为未填，字符串 '0' 不算
        if (this.tableData[previous].splitRate === '' || this.tableData[previous].splitRate == null || this.tableData[previous].splitRate === undefined || this.tableData[previous].splitRate === 0) {
          this.$message.error('请设置分成比例')
          return false
        }
      }
      this.tableData.push({ networkDotId: this.row_data.id, adminId: '', splitRate: '', isHost: false, remark: '' })
    },
    // 删除一行
    handleDelete(index) {
      this.tableData.splice(index, 1)
    },
    // 处理主分成人选项
    handleMainChange(selectedIndex) {
      // 遍历表格数据，确保只有一行的 isMain 为 true
      this.tableData.forEach((item, index) => {
        item.isHost = index === selectedIndex // 只有当前选中的行是 true
      })
    },
    // 保存数据
    saveData() {
      const data = this.tableData
      const networkDotId = this.row_data.id
      if (data == null) {
        this.$message.error('请设置分成比例')
        return false
      }
      if (data.length > 0) {
        const previous = data.length - 1 < 0 ? 0 : data.length - 1
        if (data[previous].adminId === '' || data[previous].adminId == null || data[previous].adminId === undefined) {
          this.$message.error('请选择收款账号')
          return false
        }
        // 原判断是 == ''，数字 0 视为未填，字符串 '0' 不算
        if (data[previous].splitRate === '' || data[previous].splitRate == null || data[previous].splitRate === undefined || data[previous].splitRate === 0) {
          this.$message.error('请设置分成比例')
          return false
        }
      }
      console.log('充电站', networkDotId, '保存的数据：', this.tableData)
      saveOrUpdate(networkDotId, data).then(res => {
        if (res.code === 200) {
          this.dialogVisible = false
          this.$message.success(res.msg)
          this.$emit('getLists')
        } else {
          this.dialogVisible = true
          this.$message.error(res.msg)
        }
      })
    }
  }
}
</script>

<style>
  .el-dialog {
    display: flex;
    flex-direction: column;
    margin: 0 !important;
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    /*height:600px;*/
    max-height: calc(100% - 30px);
    max-width: calc(100% - 30px);
  }

  .el-dialog .el-dialog__body {
    flex: 1;
    overflow: auto;

  }

  /* 添加表格内容对齐的样式 */
  .el-table .el-table-column {
    text-align: center;
  }
</style>
