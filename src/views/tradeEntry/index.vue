<template>
  <div class="app-container trade-entry-page">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent="handleFilter">
        <el-form-item label="商户名称">
          <el-input v-model.trim="listQuery.merName" placeholder="请输入商户名称" style="width: 170px" @keyup.enter.native="handleFilter" />
        </el-form-item>
        <el-form-item label="业务方商户编号">
          <el-input v-model.trim="listQuery.busTradeMerNo" placeholder="请输入业务方商户编号" style="width: 170px" @keyup.enter.native="handleFilter" />
        </el-form-item>
        <el-form-item label="渠道商户号">
          <el-input v-model.trim="listQuery.merchantNo" placeholder="请输入渠道商户号" style="width: 170px" @keyup.enter.native="handleFilter" />
        </el-form-item>
        <el-form-item label="渠道代码">
          <el-input v-model.trim="listQuery.serviceProviderId" placeholder="请输入渠道代码" style="width: 140px" @keyup.enter.native="handleFilter" />
        </el-form-item>
        <el-form-item label="管理员手机号">
          <el-input v-model.trim="listQuery.managerMobile" placeholder="请输入管理员手机号" style="width: 140px" @keyup.enter.native="handleFilter" />
        </el-form-item>
        <el-form-item label="证件号">
          <el-input v-model.trim="listQuery.merCertNo" placeholder="请输入证件号" style="width: 160px" @keyup.enter.native="handleFilter" />
        </el-form-item>
        <el-form-item label="入驻状态">
          <el-select v-model="listQuery.status" placeholder="全部" clearable style="width: 130px">
            <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="审核状态">
          <el-select v-model="listQuery.auditStatus" placeholder="全部" clearable style="width: 130px">
            <el-option v-for="item in auditStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="申请时间">
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="yyyy-MM-dd"
            style="width: 260px"
            @change="handleDateChange"
          />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':payment:tradeMerchant:add')"
            type="primary"
            icon="el-icon-edit"
            @click="handleCreate"
          >新增进件</el-button>
        </el-form-item>
      </el-form>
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
      <el-table-column label="ID" prop="id" align="center" width="80">
        <template slot-scope="{row}">
          <span>{{ row.id }}</span>
        </template>
      </el-table-column>
      <el-table-column label="商户编号" prop="busTradeMerNo" align="center" width="210">
        <template slot-scope="{row}">
          <span>{{ row.busTradeMerNo }}</span>
        </template>
      </el-table-column>
      <el-table-column label="商户名称" prop="merName" min-width="120" align="center" show-overflow-tooltip>
        <template slot-scope="{row}">
          <span>{{ row.merName }}</span>
        </template>
      </el-table-column>
      <el-table-column label="商户类型" width="110" align="center">
        <template slot-scope="{row}">
          <span class="cell-normal">{{ row.merType | typeFilter }}</span>
        </template>
      </el-table-column>
      <!-- <el-table-column label="渠道服务商" width="120" align="center">
        <template slot-scope="{row}">
          <span>{{ formatServiceProvider(row.serviceProviderId) }}</span>
        </template>
      </el-table-column> -->
      <el-table-column label="联系人" width="180" align="center">
        <template slot-scope="{row}">
          <span>{{ row.managerName }}</span>
        </template>
      </el-table-column>
      <el-table-column label="手机号" width="180" align="center">
        <template slot-scope="{row}">
          <span>{{ row.managerMobile }}</span>
        </template>
      </el-table-column>
      <!-- 最长文案如「待签署协议」；100px 会被 cell 省略号裁成末尾小点 -->
      <el-table-column label="入驻状态" width="130" align="center">
        <template slot-scope="{row}">
          <span class="cell-normal">{{ row.status | statusFilter }}</span>
        </template>
      </el-table-column>
      <el-table-column label="审核状态" width="120" align="center">
        <template slot-scope="{row}">
          <span class="cell-normal">{{ row.auditStatus | auditStatusFilter }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="310" fixed="right" class-name="table-action-cell">
        <template slot-scope="{row}">
          <div class="table-action-btns">
            <el-button
              v-if="btnAuthen.permsVerifAuthention(':payment:tradeMerchant:info')"
              size="mini"
              type="primary"
              icon="el-icon-view"
              @click="handleDetail(row)"
            >
              详情
            </el-button>
            <el-button
              v-if="btnAuthen.permsVerifAuthention(':payment:tradeMerchant:delete')"
              size="mini"
              type="danger"
              icon="el-icon-delete"
              @click="handleRemove(row)"
            >
              删除
            </el-button>
            <el-dropdown
              v-if="hasMoreActions(row)"
              size="mini"
              trigger="click"
              @command="(command) => handleMoreCommand(command, row)"
            >
              <el-button size="mini" type="primary" icon="el-icon-more">
                更多<i class="el-icon-arrow-down el-icon--right" />
              </el-button>
              <el-dropdown-menu slot="dropdown">
                <el-dropdown-item
                  v-if="canAuditEntry(row) && btnAuthen.permsVerifAuthention(':payment:tradeMerchant:audit')"
                  command="auditPass"
                  icon="el-icon-check"
                  :disabled="row._auditing"
                >
                  审核通过
                </el-dropdown-item>
                <el-dropdown-item
                  v-if="canAuditEntry(row) && btnAuthen.permsVerifAuthention(':payment:tradeMerchant:audit')"
                  command="auditReject"
                  icon="el-icon-close"
                  :disabled="row._auditing"
                >
                  驳回进件
                </el-dropdown-item>
                <el-dropdown-item
                  v-if="canSubmitEntry(row) && btnAuthen.permsVerifAuthention(':payment:tradeMerchant:submit')"
                  command="submit"
                  icon="el-icon-upload2"
                  :disabled="row._submitting"
                >
                  提交进件
                </el-dropdown-item>
                <el-dropdown-item
                  v-if="canEditEntry(row) && btnAuthen.permsVerifAuthention(':payment:tradeMerchant:edit')"
                  command="edit"
                  icon="el-icon-edit"
                >
                  修改进件
                </el-dropdown-item>
                <el-dropdown-item
                  v-if="canCancelEntry(row) && btnAuthen.permsVerifAuthention(':payment:tradeMerchant:cancel')"
                  command="cancel"
                  icon="el-icon-circle-close"
                  divided
                  :disabled="row._cancelling"
                >
                  注销进件
                </el-dropdown-item>
              </el-dropdown-menu>
            </el-dropdown>
          </div>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total>0" :total="total" :page.sync="listQuery.page" :limit.sync="listQuery.limit" @pagination="getList" />

    <!-- 渠道操作等待：轻遮罩 + 白卡片，避免全屏深灰 -->
    <div v-if="channelOverlayVisible" class="trade-entry-submit-mask">
      <div class="trade-entry-submit-card">
        <i class="el-icon-loading trade-entry-submit-spinner" />
        <div class="trade-entry-submit-title">{{ channelOverlayTitle }}</div>
        <div class="trade-entry-submit-desc">{{ channelOverlayDesc }}</div>
      </div>
    </div>
  </div>
</template>

<script>
import { listTradeEntry, delTradeEntry, removeTradeEntry, submitTradeEntry, auditTradeEntry } from '@/api/pay/tradeEntry'
import { formatServiceProvider, isLocalChannel, loadServiceProviderDict, supportsEntryEdit } from '@/utils/payChannel'
import Pagination from '@/components/Pagination'
import { formatDictLabel } from '@/utils/dictionary'

export default {
  name: 'TradeEntryList',
  components: { Pagination },
  filters: {
    typeFilter(status) {
      return formatDictLabel('trade_entry_mer_type', status)
    },
    statusFilter(status) {
      return formatDictLabel('trade_entry_status', status)
    },
    statusTypeFilter(status) {
      const statusMap = {
        0: 'info',
        10: 'info',
        20: 'warning',
        21: 'warning',
        30: 'success',
        31: 'info',
        32: 'danger',
        40: 'danger',
        50: 'info',
        60: 'danger'
      }
      return statusMap[status] || ''
    },
    auditStatusFilter(status) {
      return formatDictLabel('trade_entry_audit_status', status)
    },
    auditStatusTypeFilter(status) {
      const statusMap = {
        10: 'warning',
        20: 'danger',
        30: 'success'
      }
      return statusMap[status] || ''
    }
  },
  data() {
    return {
      tableKey: 0,
      list: null,
      total: 0,
      listLoading: true,
      channelOverlayVisible: false,
      channelOverlayTitle: '',
      channelOverlayDesc: '',
      dateRange: [],
      statusOptions: [],
      auditStatusOptions: [],
      listQuery: {
        page: 1,
        limit: 20,
        merName: undefined,
        busTradeMerNo: undefined,
        merchantNo: undefined,
        serviceProviderId: undefined,
        managerMobile: undefined,
        merCertNo: undefined,
        status: undefined,
        auditStatus: undefined,
        createTimeStart: undefined,
        createTimeEnd: undefined
      }
    }
  },
  created() {
    this.$dict.getSelectorOptions('trade_entry_status').then(list => {
      this.statusOptions = list || []
    })
    this.$dict.getSelectorOptions('trade_entry_audit_status').then(list => {
      this.auditStatusOptions = list || []
    })
    this.$dict.getSelector('trade_entry_mer_type')

    loadServiceProviderDict().then(() => this.$forceUpdate())
    this.getList()
  },
  methods: {
    formatServiceProvider,
    isLocalChannel,
    handleDateChange(val) {
      if (val) {
        this.listQuery.createTimeStart = val[0]
        this.listQuery.createTimeEnd = val[1]
      } else {
        this.listQuery.createTimeStart = undefined
        this.listQuery.createTimeEnd = undefined
      }
    },
    getList() {
      this.listLoading = true
      listTradeEntry(this.listQuery).then(response => {
        this.list = response.data
        this.total = response.count
        this.listLoading = false
      }).catch(() => {
        this.listLoading = false
        this.$message({
          type: 'error',
          message: '获取失败'
        })
      })
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getList()
    },
    resetFilter() {
      this.listQuery.merName = undefined
      this.listQuery.busTradeMerNo = undefined
      this.listQuery.merchantNo = undefined
      this.listQuery.serviceProviderId = undefined
      this.listQuery.managerMobile = undefined
      this.listQuery.merCertNo = undefined
      this.listQuery.status = undefined
      this.listQuery.auditStatus = undefined
      this.listQuery.createTimeStart = undefined
      this.listQuery.createTimeEnd = undefined
      this.listQuery.page = 1
      this.dateRange = []
      this.getList()
    },
    handleCreate() {
      this.$router.push('/tradeEntry/add')
    },
    handleUpdate(row) {
      this.$router.push('/tradeEntry/edit/' + row.id)
    },
    handleDetail(row) {
      this.$router.push('/tradeEntry/detail/' + row.id)
    },
    hasMoreActions(row) {
      return (this.canAuditEntry(row) && this.btnAuthen.permsVerifAuthention(':payment:tradeMerchant:audit')) ||
        (this.canSubmitEntry(row) && this.btnAuthen.permsVerifAuthention(':payment:tradeMerchant:submit')) ||
        (this.canEditEntry(row) && this.btnAuthen.permsVerifAuthention(':payment:tradeMerchant:edit')) ||
        this.btnAuthen.permsVerifAuthention(':payment:tradeMerchant:cancel')
    },
    handleMoreCommand(command, row) {
      switch (command) {
        case 'auditPass':
          this.handleAuditEntry(row, true)
          break
        case 'auditReject':
          this.handleAuditEntry(row, false)
          break
        case 'submit':
          this.handleSubmitEntry(row)
          break
        case 'edit':
          this.handleUpdate(row)
          break
        case 'cancel':
          this.handleCancel(row)
          break
        default:
          break
      }
    },
    canCancelEntry(row) {
      return [30].includes(Number(row && row.status))
    },
    canAuditEntry(row) {
      return Number(row && row.status) === 0 && Number(row && row.auditStatus) === 10
    },
    canEditEntry(row) {
      if (!supportsEntryEdit(row && row.serviceProviderId)) {
        return false
      }
      const status = Number(row && row.status)
      return [30, 32].includes(status)
    },
    canSubmitEntry(row) {
      if (isLocalChannel(row && row.serviceProviderId)) {
        return false
      }
      const status = Number(row && row.status)
      const auditStatus = Number(row && row.auditStatus)
      return [0, 60].includes(status) && auditStatus === 30 && row && row.busTradeMerNo
    },
    handleAuditEntry(row, approved) {
      if (!this.canAuditEntry(row)) {
        this.$message.warning('当前状态不可审核')
        return
      }
      if (approved) {
        const isLocal = isLocalChannel(row.serviceProviderId)
        this.$confirm(
          isLocal ? '确认通过该进件资料的平台审核？通过后将自动生成商户号并生效。' : '确认通过该进件资料的平台审核？通过后方可提交至支付渠道。',
          '平台审核', {
            confirmButtonText: '审核通过',
            cancelButtonText: '取消',
            type: 'success'
          }).then(() => {
          this.$set(row, '_auditing', true)
          auditTradeEntry(row.id, { approved: true }).then(res => {
            this.$set(row, '_auditing', false)
            if (res && res.code === 200) {
              this.$message.success('审核通过')
              this.getList()
            } else {
              this.$message.error((res && res.msg) || '审核失败')
            }
          }).catch(() => {
            this.$set(row, '_auditing', false)
            this.$message.error('审核失败')
          })
        }).catch(() => {})
        return
      }
      this.$prompt('请输入驳回原因', '平台审核驳回', {
        confirmButtonText: '确定驳回',
        cancelButtonText: '取消',
        inputType: 'textarea',
        inputValidator: value => !!(value && value.trim()) || '请填写驳回原因'
      }).then(({ value }) => {
        this.$set(row, '_auditing', true)
        auditTradeEntry(row.id, { approved: false, auditRemark: value.trim() }).then(res => {
          this.$set(row, '_auditing', false)
          if (res && res.code === 200) {
            this.$message.success('已驳回')
            this.getList()
          } else {
            this.$message.error((res && res.msg) || '操作失败')
          }
        }).catch(() => {
          this.$set(row, '_auditing', false)
          this.$message.error('操作失败')
        })
      }).catch(() => {})
    },
    handleSubmitEntry(row) {
      if (!this.canSubmitEntry(row)) {
        this.$message.warning('当前状态不可提交进件')
        return
      }
      this.$confirm('确认将该商户资料提交至支付渠道？提交后将进入渠道审核流程。', '提交进件', {
        confirmButtonText: '确定提交',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        this.$set(row, '_submitting', true)
        this.showChannelOverlay(
          '正在提交渠道进件',
          '渠道需上传证照图片，通常十几秒内完成，请勿重复点击'
        )
        submitTradeEntry(row.busTradeMerNo).then(res => {
          if (res && res.code === 200) {
            this.$message({ type: 'success', message: '提交进件成功', duration: 5000 })
            this.getList()
          } else {
            this.$message({
              type: 'error',
              message: (res && res.msg) || '提交进件失败',
              duration: 5000
            })
          }
        }).catch(() => {
          this.$message({ type: 'error', message: '提交进件失败', duration: 5000 })
        }).finally(() => {
          this.hideChannelOverlay()
          this.$set(row, '_submitting', false)
        })
      }).catch(() => {})
    },
    showChannelOverlay(title, desc) {
      this.channelOverlayTitle = title
      this.channelOverlayDesc = desc
      this.channelOverlayVisible = true
    },
    hideChannelOverlay() {
      this.channelOverlayVisible = false
      this.channelOverlayTitle = ''
      this.channelOverlayDesc = ''
    },
    handleCancel(row) {
      this.$confirm('确认注销该商户？注销后该账户将无法使用，是否继续？', '注销进件', {
        confirmButtonText: '确定注销',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        this.$set(row, '_cancelling', true)
        this.showChannelOverlay(
          '正在向渠道申请注销',
          '渠道可能需要审核，请勿重复点击；完成后请查询状态确认结果'
        )
        delTradeEntry(row.id).then(res => {
          if (res && res.code === 200) {
            this.$message({
              type: 'success',
              message: (res && res.msg) || '注销成功',
              duration: 5000
            })
            this.getList()
          } else {
            this.$message({
              type: 'error',
              message: (res && res.msg) || '注销失败',
              duration: 5000
            })
          }
        }).catch(() => {
          this.$message({ type: 'error', message: '注销失败', duration: 5000 })
        }).finally(() => {
          this.hideChannelOverlay()
          this.$set(row, '_cancelling', false)
        })
      }).catch(() => {})
    },
    handleRemove(row) {
      this.$confirm('此操作将永久删除该商户，是否继续？', '警告', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        removeTradeEntry(row.id).then(() => {
          this.$message({
            type: 'success',
            message: '删除成功'
          })
          this.getList()
        })
      })
    }
  }
}
</script>

<style scoped>
.trade-entry-submit-mask {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(15, 23, 42, 0.18);
  backdrop-filter: blur(2px);
}

.trade-entry-submit-card {
  width: 360px;
  max-width: calc(100vw - 48px);
  padding: 28px 24px 24px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 12px 40px rgba(15, 23, 42, 0.12);
  text-align: center;
}

.trade-entry-submit-spinner {
  font-size: 32px;
  color: #409eff;
  margin-bottom: 12px;
}

.trade-entry-submit-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
}

.trade-entry-submit-desc {
  margin-top: 8px;
  font-size: 13px;
  color: #909399;
  line-height: 1.6;
}

</style>

<style>
.trade-entry-page #tableBox td.table-action-cell {
  height: auto !important;
  line-height: normal !important;
  padding-top: 6px !important;
  padding-bottom: 6px !important;
}
.trade-entry-page .table-action-btns {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px;
  vertical-align: middle;
}
.trade-entry-page .table-action-btns .el-button + .el-button {
  margin-left: 0;
}
</style>
