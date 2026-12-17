<template>
  <div class="app-container tenant-page">
    <div class="page-header">
      <div class="page-header__text">
        <h2 class="page-header__title">系统租户</h2>
        <el-alert
          class="page-header__alert"
          type="info"
          :closable="false"
          show-icon
          title="为租户开通业务模块与三方渠道。只开「电动单车」的租户登录后看不到新能源汽车相关菜单与订单页签；未授权渠道的支付/开票会被拦下。"
        />
      </div>
      <el-button
        v-if="canProvision"
        type="primary"
        icon="el-icon-plus"
        @click="openProvision"
      >新增租户</el-button>
    </div>

    <div class="card filter-card">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="租户名称">
          <el-input v-model="listQuery.name" placeholder="请输入" clearable style="width: 180px" @keyup.enter.native="handleFilter" />
        </el-form-item>
        <el-form-item label="管理员">
          <el-input v-model="listQuery.manageName" placeholder="请输入" clearable style="width: 150px" @keyup.enter.native="handleFilter" />
        </el-form-item>
        <el-form-item label="联系方式">
          <el-input v-model="listQuery.managePhone" placeholder="手机号/邮箱" clearable style="width: 170px" @keyup.enter.native="handleFilter" />
        </el-form-item>
        <el-form-item label="公司名称">
          <el-input v-model="listQuery.companyName" placeholder="请输入" clearable style="width: 180px" @keyup.enter.native="handleFilter" />
        </el-form-item>
        <el-form-item label="信用代码">
          <el-input v-model="listQuery.socialCreditCode" placeholder="统一社会信用代码" clearable style="width: 190px" @keyup.enter.native="handleFilter" />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="card table-card">
      <el-table
        v-loading="listLoading"
        :data="list"
        element-loading-text="加载中..."
        style="width: 100%"
        header-row-class-name="tenant-table-header"
        row-key="operatorId"
      >
        <el-table-column label="租户" min-width="230">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.name }}</div>
            <div class="cell-sub">{{ scope.row.socialCreditCode || '-' }}</div>
          </template>
        </el-table-column>

        <el-table-column label="公司名称" min-width="200" show-overflow-tooltip>
          <template slot-scope="scope">
            <span class="cell-normal">{{ scope.row.companyName || '-' }}</span>
          </template>
        </el-table-column>

        <el-table-column label="管理员" min-width="170">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.manageName || '-' }}</div>
            <div class="cell-sub">{{ scope.row.contactInfo || '-' }}</div>
          </template>
        </el-table-column>

        <el-table-column label="已开通能力" min-width="280">
          <template slot-scope="scope">
            <div v-if="summaryOf(scope.row).unlimited" class="cap-cell">
              <el-tag size="mini" type="warning" effect="light">未物化 · 不限制</el-tag>
              <span class="cap-extra">等同全量菜单</span>
            </div>
            <div v-else-if="summaryOf(scope.row).modules.length" class="cap-cell">
              <el-tag
                v-for="code in summaryOf(scope.row).modules"
                :key="code"
                size="mini"
                :type="moduleTagType(code)"
                effect="light"
                class="cap-tag"
              >{{ moduleLabel(code) }}</el-tag>
              <span class="cap-extra">
                {{ summaryOf(scope.row).services.length ? summaryOf(scope.row).services.length + ' 个渠道' : '未开通渠道' }}
                · {{ summaryOf(scope.row).menuCount }} 菜单
              </span>
            </div>
            <el-tag v-else-if="summaryOf(scope.row).loaded" size="mini" type="info">未开通能力</el-tag>
            <span v-else-if="!canEdit" class="cell-sub">无权限查看</span>
            <el-button v-else-if="summariesError" type="text" size="mini" @click="loadSummaries">加载失败，重试</el-button>
            <span v-else class="cell-sub">加载中…</span>
          </template>
        </el-table-column>

        <el-table-column label="创建时间" width="160">
          <template slot-scope="scope">
            <span class="cell-sub">{{ scope.row.createTime | formatDate }}</span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="220" align="right" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button type="primary" size="mini" @click="openDetail(scope.row)">详情</el-button>
              <el-button v-if="canEdit" type="primary" size="mini" @click="openEntitlement(scope.row)">能力</el-button>
              <el-dropdown
                v-if="canEdit || canDelete"
                trigger="click"
                @command="cmd => handleCommand(cmd, scope.row)"
              >
                <el-button type="primary" size="mini" class="more-btn">更多<i class="el-icon-arrow-down el-icon--right" /></el-button>
                <el-dropdown-menu slot="dropdown">
                  <el-dropdown-item v-if="canEdit" command="edit">编辑基本信息</el-dropdown-item>
                  <el-dropdown-item v-if="canDelete" command="delete" divided>删除租户</el-dropdown-item>
                </el-dropdown-menu>
              </el-dropdown>
            </div>
          </template>
        </el-table-column>

        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-office-building" />
            <p>暂无租户</p>
            <el-button v-if="canProvision" type="primary" size="small" @click="openProvision">新增第一个租户</el-button>
          </div>
        </template>
      </el-table>

      <div class="pagination-bar">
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

    <tenantDrawer ref="tenantDrawer" @success="onChanged" @entitlement="openEntitlement" />
    <entitlementDrawer ref="entitlementDrawer" @refresh="onChanged" />
    <provisionWizard ref="provisionWizard" @success="onChanged" />
  </div>
</template>

<script>
import { getOperatorList, deleteOperator } from '@/api/operator/operator'
import { getEntitlementSummaries } from '@/api/operator/entitlement'
import { parseTime } from '@/utils/index'
import tenantDrawer from './components/tenantDrawer.vue'
import entitlementDrawer from './components/entitlementDrawer.vue'
import provisionWizard from './components/provisionWizard.vue'

const MODULE_LABELS = { core: '基础平台', bike: '电动单车', car: '新能源汽车' }

export default {
  name: 'OperatorList',
  components: { tenantDrawer, entitlementDrawer, provisionWizard },
  filters: {
    formatDate(time) {
      return time ? parseTime(time) : '-'
    }
  },
  data() {
    return {
      listLoading: false,
      page: 1,
      limit: 10,
      list: [],
      total: 0,
      summaries: {},
      summariesError: false,
      summariesSeq: 0,
      listQuery: {
        page: 1,
        limit: 10,
        name: '',
        manageName: '',
        managePhone: '',
        companyName: '',
        socialCreditCode: ''
      }
    }
  },
  computed: {
    canProvision() {
      return this.btnAuthen.permsVerifAuthention(':operator:tenant:add') &&
        this.btnAuthen.permsVerifAuthention(':operator:tenant:edit')
    },
    canEdit() {
      return this.btnAuthen.permsVerifAuthention(':operator:tenant:edit')
    },
    canDelete() {
      return this.btnAuthen.permsVerifAuthention(':operator:tenant:delete')
    }
  },
  created() {
    this.getLists()
  },
  methods: {
    getLists() {
      this.listLoading = true
      getOperatorList(this.listQuery)
        .then(res => {
          if (res.code === 200) {
            this.list = res.data || []
            this.total = res.count
            this.loadSummaries()
          } else {
            this.$message.error(res.msg)
          }
        })
        .finally(() => {
          this.listLoading = false
        })
    },
    loadSummaries() {
      // 摘要接口要求 :operator:tenant:edit；只读角色不请求，避免每次翻页弹全局报错
      if (!this.canEdit) {
        this.summariesSeq += 1 // 让在途请求作废
        this.summaries = {}
        this.summariesError = false
        return
      }
      const ids = this.list.map(row => row.operatorId).filter(Boolean).map(String)
      if (!ids.length) {
        this.summariesSeq += 1
        this.summaries = {}
        this.summariesError = false
        return
      }
      const seq = ++this.summariesSeq
      this.summariesError = false
      getEntitlementSummaries(ids)
        .then(res => {
          if (seq !== this.summariesSeq) {
            return
          }
          if (res && res.code === 200) {
            const map = {}
            ;(res.data || []).forEach(item => {
              map[String(item.tenantId)] = Object.assign({}, item, { loaded: true })
            })
            // 直接用本次结果替换（不合并旧 key，避免已删除/翻走的租户残留）
            this.summaries = map
          } else {
            // 失败时清空，避免旧摘要掩盖「重试」入口
            this.summaries = {}
            this.summariesError = true
          }
        })
        .catch(() => {
          if (seq === this.summariesSeq) {
            this.summaries = {}
            this.summariesError = true
          }
        })
    },
    summaryOf(row) {
      return this.summaries[String(row.operatorId)] || { modules: [], services: [], menuCount: 0, loaded: false }
    },
    moduleLabel(code) {
      return MODULE_LABELS[code] || code
    },
    moduleTagType(code) {
      if (code === 'bike') return 'success'
      if (code === 'car') return 'primary'
      return 'info'
    },
    resetFilter() {
      this.listQuery = { page: 1, limit: this.listQuery.limit, name: '', manageName: '', managePhone: '', companyName: '', socialCreditCode: '' }
      this.getLists()
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getLists()
    },
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.getLists()
    },
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.getLists()
    },
    onChanged() {
      this.getLists()
    },
    openProvision() {
      this.$refs.provisionWizard.open()
    },
    openDetail(row) {
      this.$refs.tenantDrawer.open(row, 'detail')
    },
    openEntitlement(row) {
      this.$refs.entitlementDrawer.open(row)
    },
    handleCommand(command, row) {
      if (command === 'edit') {
        this.$refs.tenantDrawer.open(row, 'edit')
      } else if (command === 'delete') {
        this.handleDelete(row.operatorId)
      }
    },
    handleDelete(id) {
      this.$confirm('删除后该租户的账号将无法登录，且能力授权一并失效。确定删除？', '删除租户', {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        deleteOperator(id).then(res => {
          if (res.code === 200) {
            this.$message.success(res.msg)
            this.getLists()
          } else {
            this.$message.error(res.msg)
          }
        })
      }).catch(() => {})
    }
  }
}
</script>

<style lang="scss">
@import '~@/views/agent/styles/tenant-global.scss';
</style>

<style lang="scss" scoped>
.tenant-page {
  .page-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 16px;

    &__title {
      margin: 0 0 6px;
      font-size: 20px;
      font-weight: 600;
      color: #1f2d3d;
    }

    &__alert {
      margin-top: 4px;
      padding: 8px 12px;
      border-radius: 4px;

      ::v-deep .el-alert__title {
        font-size: 13px;
        line-height: 1.6;
      }
    }
  }

  .card {
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 1px 4px rgba(0, 21, 41, 0.06);
  }

  .filter-card {
    padding: 16px 16px 0;
    margin-bottom: 16px;

    .filter-form {
      ::v-deep .el-form-item {
        margin-bottom: 16px;
      }
      ::v-deep .el-form-item__label {
        color: #606266;
        font-weight: 400;
      }
      .filter-actions {
        margin-left: auto;
      }
    }
  }

  .table-card {
    padding: 4px 16px 16px;

    ::v-deep .tenant-table-header th {
      background: #fafbfc;
      color: #606266;
      font-weight: 500;
    }

    ::v-deep .el-table__row td {
      padding: 10px 0;
    }
  }

  .cell-main {
    font-size: 14px;
    color: #1f2d3d;
    font-weight: 500;
    line-height: 1.5;
  }

  .cell-normal {
    color: #303133;
  }

  .cell-sub {
    font-size: 12px;
    color: #909399;
    line-height: 1.6;
  }

  .cap-cell {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;

    .cap-tag {
      border-radius: 4px;
    }

    .cap-extra {
      font-size: 12px;
      color: #909399;
      margin-left: 4px;
    }
  }

  .more-btn {
    margin-left: 8px;
  }

  .empty-block {
    padding: 32px 0;
    color: #909399;

    i {
      font-size: 32px;
      color: #c0c4cc;
    }

    p {
      margin: 8px 0 16px;
    }
  }

  .pagination-bar {
    display: flex;
    justify-content: flex-end;
    margin-top: 16px;
  }
}

.op-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;

  .el-button {
    margin-left: 0 !important;
  }
}
</style>
