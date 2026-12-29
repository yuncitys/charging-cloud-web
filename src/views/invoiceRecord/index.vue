<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent="handleFilter">
        <el-form-item label="商户">
          <el-select
            v-model="searchForm.merchantId"
            placeholder="全部"
            style="width: 180px"
            filterable
            remote
            clearable
            :remote-method="searchMerchants"
            :loading="merchantLoading"
            @change="handleFilter"
            @focus="searchMerchants('')"
          >
            <el-option v-for="item in merchantOptions" :key="item.id" :value="item.id" :label="item.name" />
          </el-select>
        </el-form-item>
        <el-form-item label="用户邮箱">
          <el-input v-model.trim="searchForm.email" style="width: 150px" placeholder="请输入用户邮箱" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="用户电话">
          <el-input v-model.trim="searchForm.phone" maxlength="11" minlength="11" style="width: 130px" placeholder="请输入用户电话" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="发票抬头">
          <el-input v-model.trim="searchForm.buyerTaxName" maxlength="30" style="width: 160px" placeholder="请输入发票抬头" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="开票状态">
          <el-select v-model="searchForm.invoiceState" placeholder="全部" style="width: 130px" clearable>
            <el-option v-for="item in invoiceStateOption" :key="item.value" :value="item.value" :label="item.name" />
          </el-select>
        </el-form-item>
        <el-form-item label="发票类型">
          <el-select v-model="searchForm.invoiceType" placeholder="全部" style="width: 130px" clearable>
            <el-option v-for="item in invoiceTypeList" :key="item.value" :value="item.value" :label="item.label" />
          </el-select>
        </el-form-item>
        <el-form-item label="申请时间">
          <el-date-picker
            v-model="timeRange"
            type="daterange"
            value-format="yyyy-MM-dd HH:mm:ss"
            :default-time="['00:00:00', '23:59:59']"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            style="width: 260px"
            @change="timerVal"
          />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':invoice:electronInvoiceById')"
            type="primary"
            icon="el-icon-plus"
            @click="electronInvoice(null, 0)"
          >批量开票</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':invoiceRecord:export')"
            icon="el-icon-download"
            :loading="exportLoading"
            @click="exportExcel"
          >导出</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':invoiceHealth:view')"
            icon="el-icon-first-aid-kit"
            @click="$router.push('/finance/invoiceHealth')"
          >开票体检</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':invoiceLoginConfig:validateLogin')"
            icon="el-icon-user"
            @click="invoiceStatus"
          >渠道登录</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':invoiceLoginConfig:queryFaceRecognitionCode')"
            icon="el-icon-camera"
            @click="queryFaceRecognitionCode(1)"
          >人脸验证</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="table-card">
      <el-tabs
        v-model="activeState"
        class="status-tabs"
        @tab-click="handleTabClick"
      >
        <el-tab-pane label="全部" name="ALL" />
        <el-tab-pane
          v-for="item in invoiceStateOption"
          :key="item.value"
          :label="item.name"
          :name="item.value"
        />
      </el-tabs>

      <el-table id="tableBox" :key="tableKey" v-loading="listLoading" :data="list" element-loading-text="拼命加载中......" fithighlight-current-row style="width: 100%;" align="center" @selection-change="handleSelectionChange">
        <el-table-column type="selection" :selectable="selectable" width="60" align="center" />
        <el-table-column
          prop="merchantName"
          label="商户"
          min-width="180"
          align="center"
          show-overflow-tooltip
        />
        <el-table-column prop="invoiceState" label="状态" width="110" align="center">
          <template #default="scope">
            <span :class="['cell-normal', getInvoiceClass(scope.row.invoiceState) === 'danger' ? 'text-danger' : '']">
              {{ getInvoiceState(scope.row.invoiceState) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="金额信息" align="center">
          <!-- <el-table-column prop="invoiceTaxPrice" label="税额" min-width="110" align="center">
          <template v-slot="scope">
            {{ Number(scope.row.invoiceTaxPrice) * 0.01 }}元
          </template>
        </el-table-column>
        <el-table-column prop="invoiceExTaxPrice" label="不含税额" min-width="110" align="center">
          <template v-slot="scope">
            {{ Number(scope.row.invoiceExTaxPrice) * 0.01 }}元
          </template>
        </el-table-column> -->
          <el-table-column prop="invoicePrice" label="总金额" min-width="120" align="center">
            <template #default="scope">
              {{ (Number(scope.row.invoicePrice) * 0.01).toFixed(2) }}元
            </template>
          </el-table-column>
          <el-table-column prop="electricityPrice" label="电费" min-width="110" align="center">
            <template #default="scope">
              {{ (Number(scope.row.electricityPrice) * 0.01).toFixed(2) }}元
            </template>
          </el-table-column>
          <el-table-column prop="servicePrice" label="服务费" min-width="110" align="center">
            <template #default="scope">
              {{ (Number(scope.row.servicePrice) * 0.01).toFixed(2) }}元
            </template>
          </el-table-column>
        </el-table-column>
        <el-table-column label="发票信息" align="center">
          <el-table-column prop="buyerTaxName" label="发票抬头" min-width="150" align="center" show-overflow-tooltip />
          <el-table-column prop="buyerTaxNum" label="企业税号" min-width="150" align="center" show-overflow-tooltip />
          <el-table-column prop="invoiceNo" label="发票号码" min-width="150" align="center" show-overflow-tooltip />
          <el-table-column prop="invoiceType" label="发票类型" min-width="100" align="center">
            <template #default="scope">
              <span class="cell-normal">{{ $dict.formatDictLabel('invoice_type', scope.row.invoiceType) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="createTime" label="申请时间" width="140" align="center" />
          <el-table-column prop="invoiceTime" label="开票时间" width="140" align="center" />
          <el-table-column label="失败原因 / 备注" min-width="180" align="center" show-overflow-tooltip>
            <template #default="scope">
              <span :class="{ 'text-danger': scope.row.invoiceState === '22' || scope.row.invoiceState === '32' }">
                {{ scope.row.invoiceRote || '-' }}
              </span>
            </template>
          </el-table-column>
        </el-table-column>
        <el-table-column label="用户信息" align="center">
          <el-table-column label="手机号" min-width="140" align="center">
            <template #default="scope">{{ scope.row.buyerTel || '—' }}</template>
          </el-table-column>
          <el-table-column prop="buyerEmail" label="收件邮箱" width="220" align="center" show-overflow-tooltip>
            <template #default="scope">
              <router-link class="font-blue" :to="`/customer/customerinvoice?email=${scope.row.buyerEmail}`">{{ scope.row.buyerEmail }}</router-link>
            </template>
          </el-table-column>
        </el-table-column>
        <el-table-column label="操作" fixed="right" width="210">
          <template #default="scope">
            <div class="row-actions">
              <el-button type="primary" size="mini" icon="el-icon-view" @click="openDetail(scope.row)">详情</el-button>
              <el-dropdown size="mini" type="primary">
                <el-button type="success" size="mini">更多<i class="el-icon-arrow-down el-icon--right" /></el-button>
                <el-dropdown-menu slot="dropdown">
                  <el-dropdown-item v-if="(scope.row.invoiceState === '0' || scope.row.invoiceState === '22')">
                    <el-button
                      v-if="btnAuthen.permsVerifAuthention(':invoice:electronInvoiceById')"
                      size="mini"
                      type="text"
                      icon="el-icon-s-promotion"
                      :loading="downloadLoading"
                      @click="electronInvoice(scope.row.id, 1)"
                    >开票
                    </el-button>
                  </el-dropdown-item>
                  <el-dropdown-item v-if="(scope.row.invoiceState === '0' || scope.row.invoiceState === '22')">
                    <el-button
                      v-if="btnAuthen.permsVerifAuthention(':invoiceRecord:reject')"
                      size="mini"
                      type="text"
                      icon="el-icon-close"
                      @click="rejectInvoice(scope.row)"
                    >驳回
                    </el-button>
                  </el-dropdown-item>
                  <el-dropdown-item v-if="scope.row.invoiceState === '20'">
                    <el-button
                      v-if="btnAuthen.permsVerifAuthention(':invoice:updateElectron')"
                      size="mini"
                      type="text"
                      icon="el-icon-refresh"
                      @click="updateInvoiceInfo(scope.row.id)"
                    >更新开票信息
                    </el-button>
                  </el-dropdown-item>
                  <el-dropdown-item v-if="scope.row.invoiceState === '30'">
                    <el-button
                      v-if="btnAuthen.permsVerifAuthention(':invoice:updateApplyRedElectron')"
                      size="mini"
                      type="text"
                      icon="el-icon-refresh"
                      @click="updateInvoiceBloodInfo(scope.row.id)"
                    >更新开票冲红信息
                    </el-button>
                  </el-dropdown-item>
                  <el-dropdown-item v-if="(scope.row.invoiceState === '4')">
                    <el-button
                      v-if="btnAuthen.permsVerifAuthention(':invoice:resend')"
                      size="mini"
                      type="text"
                      icon="el-icon-s-promotion"
                      :loading="downloadLoading"
                      @click="resendPush(scope.row.id)"
                    >发送给用户
                    </el-button>
                  </el-dropdown-item>
                  <el-dropdown-item v-if="scope.row.invoicePdfUrl !==null && scope.row.invoicePdfUrl !== ''">
                    <el-button
                      size="mini"
                      type="text"
                      icon="el-icon-download"
                      :loading="downloadLoading"
                      @click="getInvoiceByApi(scope.row.invoicePdfUrl)"
                    >下载
                    </el-button>
                  </el-dropdown-item>
                  <el-dropdown-item>
                    <el-button
                      size="mini"
                      type="text"
                      icon="el-icon-view"
                      @click="openDetail(scope.row)"
                    >发票详情
                    </el-button>
                  </el-dropdown-item>
                  <el-dropdown-item v-if="(scope.row.invoiceState === '2' || scope.row.invoiceState === '32') && scope.row.invoiceType === 1">
                    <el-button
                      v-if="btnAuthen.permsVerifAuthention(':invoice:applyRedInvoice')"
                      size="mini"
                      type="text"
                      icon="el-icon-video-pause"
                      @click="redApply(scope.row.invoiceSerialNo)"
                    >冲红
                    </el-button>
                  </el-dropdown-item>
                </el-dropdown-menu>
              </el-dropdown>
            </div>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-container">
        <el-pagination
          :current-page="searchForm.page"
          :page-sizes="[10,20,30, 50]"
          :page-size="searchForm.limit"
          :total="total"
          background
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>

    <redApplyInvoice ref="redApplyInvoice" />

    <el-dialog
      class="el-form-login"
      title="提示"
      :visible.sync="dialogLoginVisible"
      width="540px"
      :show-close="true"
      :append-to-body="true"
    >
      <div style="text-align: center; line-height: 3;">登录已失效，请重新登录</div>
      <div>
        <el-form :model="invoice" :inline="false" label-width="80px">
          <el-form-item label="账号">
            <el-input v-model="invoice.account" placeholder="请输入账号" maxlength="50" style="width: 280px;" />
          </el-form-item>
          <el-form-item label="验证码">
            <el-input v-model="invoice.sms" placeholder="请输入验证码" maxlength="8" style="width: 280px;" />
            <el-button type="primary" :disabled="isSendSms" style="margin-left: 10px;" @click="sendSms">{{ isSendSms ? `已发送${timer}s` : '发送验证码' }}</el-button>
          </el-form-item>
        </el-form>
      </div>
      <span slot="footer" class="dialog-footer">
        <el-button @click="dialogLoginVisible = false">取 消</el-button>
        <el-button type="primary" :loading="isLogin" @click="initLogin">确 定</el-button>
      </span>
    </el-dialog>

    <el-dialog class="el-form-login" title="请人脸识别验证" :visible.sync="dialogFaceVisible" width="30%" :show-close="true">
      <div v-if="verificationFlag == 1 || verificationFlag == 2" class="verification-tip">
        <span v-if="verificationFlag == 1" class="success-tip">验证已通过，可关闭弹窗开票</span>
        <span v-if="verificationFlag == 2" class="fail-tip">验证未通过，请不要关闭弹窗</span>
      </div>
      <div v-if="QRCodeImg !== null" style="display: flex; flex-direction: column; justify-content: center; align-items: center;">
        <div style="margin-bottom: 10px;">二维码 <Countdown ref="countdown" @countdownEnd="countdownEnd" /> 后失效</div>
        <el-image :src="`data:image/jpg;base64,${QRCodeImg}`" />
      </div>
      <div v-else class="default-qr">
        <i class="el-icon-picture qrcode" />
      </div>
      <span slot="footer" class="dialog-footer">
        <el-button type="success" icon="el-icon-refresh" :loading="loadingFlag" @click="queryFaceRecognitionCode(1)">刷新</el-button>
        <el-button type="primary" icon="el-icon-search" @click="verification()">查询验证</el-button>
      </span>
    </el-dialog>
  </div>
</template>
<script>
import Countdown from '@/components/Countdown'
import { getMerchantList } from '@/api/merchant/merchant'
import { rejectInvoiceRecord } from '@/api/invoice'
import { parseTime } from '@/utils/index'
import {
  exportInvoiceRecords,
  isLogin,
  resendPush,
  getMobilePhone,
  getVerificationCode,
  validateLogin,
  queryFaceRecognitionCode,
  electronInvoiceById,
  queryFaceRecognitionResult,
  updateElectron,
  updateRedApplyElectron,
  page as getList
} from '@/api/invoice'
import redApplyInvoice from './components/redApplyInvoice'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'invoiceRecord',
  components: { redApplyInvoice, Countdown },
  data() {
    return {
      timeOutKey: null,
      selectRow: [],
      timeRange: [],
      LoginStatus: false, // 登录状态
      isLogin: false,
      isSendSms: false,
      dialogLoginVisible: false,
      dialogFaceVisible: false,
      downloadLoading: false,
      exportLoading: false,
      QRCodeImg: null,
      verificationFlag: 0,
      loadingFlag: false,
      invoice: {
        isLogin: false,
        account: null,
        sms: null
      },
      merchantOptions: [],
      merchantLoading: false,
      activeState: 'ALL',
      searchForm: {
        page: 1,
        limit: 10,
        merchantId: '',
        phone: '',
        email: '',
        buyerTaxName: '',
        invoiceState: '',
        invoiceType: '',
        startTime: '',
        endTime: ''
      },
      timer: 60,
      isFirstRequest: true,
      // 发票状态
      invoiceStateOption: [],
      invoiceTypeList: [],
      page: 1,
      limit: 10,
      total: 10,
      tableKey: 0,
      listLoading: false,
      list: []
    }
  },
  watch: {
    'searchForm.invoiceState'(value) {
      this.activeState = value === '' || value === null || value === undefined ? 'ALL' : String(value)
    }
  },
  created() {
    this.getLists()
    this.$dict.getSelectorOptions('invoice_state', { numeric: true }).then(list => {
      // 值统一为字符串：tab 与下拉共用同一份字典，避免「显示文案不一致/类型不匹配」
      const order = { '0': 0, '20': 1, '2': 2, '22': 3, '4': 4, '30': 5, '3': 6, '32': 7 }
      this.invoiceStateOption = (list || []).map(item => ({
        name: item.label,
        value: String(item.value)
      })).sort((a, b) => (order[a.value] != null ? order[a.value] : 99) - (order[b.value] != null ? order[b.value] : 99))
    })
    this.$dict.getSelectorOptions('invoice_type', { numeric: true }).then(list => {
      this.invoiceTypeList = list || []
    })
  },
  methods: {
    openDetail(row) {
      this.$router.push(`/finance/invoiceRecordDetail/${row.id}`)
    },
    invoiceStateText(state) {
      return {
        0: '未开票', 20: '开票中', 2: '已完成', 22: '开票失败', 4: '待发送',
        30: '冲红中', 32: '冲红失败', 3: '已冲红'
      }[String(state)] || (state || '-')
    },
    fenToYuan(fen) {
      if (fen === null || fen === undefined || fen === '') return '-'
      const value = Number(fen)
      return isNaN(value) ? fen : (value / 100).toFixed(2)
    },
    handleSizeChange(val) {
      this.searchForm.limit = val
      this.getLists()
    },
    handleCurrentChange(val) {
      this.searchForm.page = val
      this.getLists()
    },
    searchMerchants(keyword) {
      this.merchantLoading = true
      getMerchantList({ page: 1, limit: 50, name: keyword || '' }).then(res => {
        this.merchantLoading = false
        this.merchantOptions = ((res && res.data) || []).map(item => ({ id: item.id, name: item.name }))
      }).catch(() => {
        this.merchantLoading = false
      })
    },
    handleTabClick(tab) {
      this.searchForm.invoiceState = tab.name === 'ALL' ? '' : tab.name
      this.handleFilter()
    },
    handleFilter() {
      this.searchForm.page = 1
      this.getLists()
    },
    resetFilter() {
      this.searchForm.merchantId = ''
      this.searchForm.phone = ''
      this.searchForm.email = ''
      this.searchForm.buyerTaxName = ''
      this.searchForm.invoiceState = ''
      this.searchForm.invoiceType = ''
      this.searchForm.startTime = ''
      this.searchForm.endTime = ''
      this.searchForm.page = 1
      this.timeRange = []
      this.activeState = 'ALL'
      this.getLists()
    },
    getLists() {
      this.listLoading = true
      getList(this.searchForm).then(res => {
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
    timerVal(value) {
      if (value) {
        this.searchForm.startTime = value[0]
        this.searchForm.endTime = value[1]
      } else {
        this.searchForm.startTime = ''
        this.searchForm.endTime = ''
      }
      this.search()
    },
    // 多选框选中数据
    handleSelectionChange(selection) {
      this.selectRow = selection.map(item => item.id)
    },
    selectable(row, index) {
      return (row.invoiceState === '0' || row.invoiceState === '22')
    },
    invoiceStatus() {
      const vm = this
      isLogin().then(res => {
        vm.dialogLoginVisible = !vm.invoice.isLogin
        getMobilePhone().then(res1 => {
          vm.invoice.account = res1.data
        })
      })
    },
    closeAll() {
      this.dialogFaceVisible = false
      clearTimeout(this.timeOutKey)
    },
    queryFaceRecognitionCode(type) {
      // clearTimeout(this.timeOutKey);
      this.loadingFlag = true
      this.verificationFlag = 0
      queryFaceRecognitionCode(type).then(res => {
        this.loadingFlag = false
        if (res.code === 605) {
          this.$message.error('请先前去登录!')
          return
        }
        this.dialogFaceVisible = true

        if (res.code === 200) {
          this.QRCodeImg = res.data
          this.dialogLoginVisible = false
          if (this.$refs.countdown) {
            this.$refs.countdown.init()
          }
          // this.timeOutKey = setTimeout(() => {
          //   this.queryFaceRecognitionCode(0)
          // }, 10000)
        } else if (res.code === 505) {
          this.$message.error('刷新失败,请再次手动刷新')
        }
      })
    },
    verification() {
      queryFaceRecognitionResult().then(res => {
        if (res.code === 200) {
          if (res.data) {
            this.verificationFlag = 1
          } else {
            this.verificationFlag = 2
          }
        }
      })
    },
    countdownEnd() {
      this.QRCodeImg = null
    },
    initLogin() {
      this.isLogin = true
      validateLogin(this.invoice).then(res => {
        this.isLogin = false
        if (res.code === 200) {
          if (res.data.resultCode && String(res.data.resultCode) === '9999') {
            this.$message.error(res.data.resultMsg)
          } else {
            this.dialogLoginVisible = false
            this.queryFaceRecognitionCode(1)
          }
        }
      }).catch(() => {
        this.isLogin = false
        this.$message.error('登录服务异常')
      })
    },
    sendSms() {
      if (!this.invoice.account) {
        this.$message.error('请输入账号')
        return
      }
      if (!this.isSendSms) {
        this.isSendSms = true
        getVerificationCode(this.invoice.account).then(res => {
          if (res.code === 200) {
            if (res.data.code) {
              this.isSendSms = false
              this.$message.error(res.data.msg)
            } else if (res.data.resultCode) {
              this.isSendSms = false
              this.$message.error(res.data.resultMsg)
            } else {
              const c = setInterval(() => {
                this.timer--
                if (this.timer === 0) {
                  this.isSendSms = false
                  this.timer = 60
                  clearInterval(c)
                }
              }, 1000)
            }
          } else {
            this.isSendSms = false
            this.$message.error(res.msg)
          }
        }).catch(() => {
          this.isSendSms = false
        })
      }
    },
    resendPush(id) {
      const data = [id]
      resendPush(data).then(res => {
        if (res.code === 200) {
          this.$message.success('发送成功')
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    electronInvoice(id, type) {
      const vm = this
      let data = []
      if (type === 1) {
        data.push(id)
      } else {
        if (vm.selectRow.length === 0) {
          this.$message.error('请选择要操作的内容')
          return
        }

        // vm.selectRow.forEach(item=>{
        //   data.push(item.id)
        // })
        data = vm.selectRow
      }
      electronInvoiceById(data).then(res => {
        if (res.code === 200) {
          this.$message.success(res.msg)
        } else {
          this.$message.error(res.msg)
        }
        // 开票会改变状态，刷新列表并清空勾选，避免用旧数据重复提交
        this.getLists()
        this.selectRow = []
        this.tableKey++
      })
    },
    rejectInvoice(row) {
      this.$prompt('请填写驳回原因（会展示给用户）', '驳回开票申请', {
        inputType: 'textarea',
        inputPlaceholder: '2~200 字',
        inputValidator: (value) => {
          const text = (value || '').trim()
          if (text.length < 2) return '驳回原因至少 2 个字'
          if (text.length > 200) return '驳回原因最多 200 个字'
          return true
        }
      }).then(({ value }) => {
        rejectInvoiceRecord({ id: row.id, reason: value.trim() }).then(res => {
          if (res && Number(res.code) === 200) {
            this.$message.success(res.msg || '已驳回')
            this.getLists()
          } else {
            this.$message.error((res && res.msg) || '驳回失败')
          }
        })
      }).catch(() => {})
    },
    updateInvoiceInfo(id) {
      updateElectron(id).then(res => {
        if (res.code === 200) {
          this.$message.success('更新开票信息成功')
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    updateInvoiceBloodInfo(id) {
      updateRedApplyElectron(id).then(res => {
        if (res.code === 200) {
          this.$message.success('更新开票冲红信息成功')
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    search() {
      this.getLists()
    },
    getInvoiceClass(state) {
      let stateText = 'primary'
      switch (state) {
        case '2':
          stateText = 'success'
          break
        case '20':
          stateText = 'warning'
          break
        case '22':
        case '32':
        case '5':
          stateText = 'danger'
          break
        case '3':
        case '30':
          stateText = 'info'
          break
        default:
          stateText = 'primary'
      }
      return stateText
    },
    getInvoiceState(state) {
      const invoiceStateOption = this.invoiceStateOption
      const stateItem = invoiceStateOption.filter(item => {
        return String(item.value) === String(state)
      })
      return stateItem.length ? stateItem[0].name : '-'
    },
    getInvoiceByApi(pdfUrl) {
      window.location.href = pdfUrl
    },
    redApply(invoiceSerialNo) {
      this.$refs.redApplyInvoice.param.propVisible = true
      this.$refs.redApplyInvoice.form.serialNo = invoiceSerialNo
    },
    refresh() {
      const vm = this
      this.$router.push(this.$route.path)
      setTimeout(() => {
        vm.searchForm.id = null
        vm.search()
      })
    },
    exportExcel() {
      this.exportLoading = true
      exportInvoiceRecords(this.searchForm).then(res => {
        this.exportLoading = false
        const blob = new Blob([res], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        })
        const link = document.createElement('a')
        link.href = window.URL.createObjectURL(blob)
        link.download = '开票记录_' + parseTime(new Date(), '{y}{m}{d}{h}{i}') + '.xlsx'
        link.click()
        window.URL.revokeObjectURL(link.href)
      }).catch(() => {
        this.exportLoading = false
        this.$message.error('导出失败，请稍后重试')
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.row-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.row-actions .el-button {
  margin-left: 0;
}

.filter-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.filter-row--actions {
  margin-top: 12px;
  justify-content: flex-end;
}

/* 状态 tab 与表格合成一张卡，避免“标签栏漂浮、列表割裂” */
.table-card {
  margin-top: 12px;
  padding: 8px 16px 16px;
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

.status-tabs ::v-deep .el-tabs__header {
  margin-bottom: 8px;
}

.status-tabs ::v-deep .el-tabs__nav-wrap::after {
  height: 1px;
  background-color: #ebeef5;
}

.status-tabs ::v-deep .el-tabs__item {
  font-size: 14px;
  height: 44px;
  line-height: 44px;
}
</style>
