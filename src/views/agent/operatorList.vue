<template>
  <div class="app-container tenant-page">
    <el-alert
      class="page-alert"
      type="info"
      :closable="false"
      show-icon
      title="系统租户"
      description="为租户开通业务模块与三方渠道。只开「电动单车」的租户登录后看不到新能源汽车相关菜单与订单页签；未授权渠道的支付/开票会被拦下。"
    />

    <div class="filter-container list-filter">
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
          <el-button v-if="canProvision" type="primary" icon="el-icon-plus" @click="openProvision">新增租户</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table
      v-loading="listLoading"
      :data="list"
      element-loading-text="加载中..."
      style="width: 100%"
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
          <div v-if="summaryOf(scope.row).unlimited" class="cell-meta">
            <span class="cell-meta__item"><em>状态</em>未物化</span>
            <span class="cell-meta__item"><em>能力</em>不限制</span>
            <span class="cell-meta__item"><em>范围</em>等同全量菜单</span>
          </div>
          <div v-else-if="summaryOf(scope.row).modules.length" class="cell-meta">
            <span v-for="code in summaryOf(scope.row).modules" :key="code" class="cell-meta__item">
              <em>模块</em>{{ moduleLabel(code) }}
            </span>
            <span class="cell-meta__item">
              <em>渠道</em>{{ summaryOf(scope.row).services.length ? summaryOf(scope.row).services.length + ' 个渠道' : '未开通渠道' }}
            </span>
            <span class="cell-meta__item"><em>菜单</em>{{ summaryOf(scope.row).menuCount }} 个</span>
          </div>
          <span v-else-if="summaryOf(scope.row).loaded" class="cell-normal">未开通能力</span>
          <span v-else-if="!canEdit" class="cell-sub">无权限查看</span>
          <el-button v-else-if="summariesError" type="text" size="mini" @click="loadSummaries">加载失败，重试</el-button>
          <span v-else class="cell-sub">加载中…</span>
        </template>
      </el-table-column>

      <el-table-column label="创建时间" width="170">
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
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'operatorList',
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
  .page-alert {
    margin-bottom: 12px;

    ::v-deep .el-alert__title {
      font-size: 14px;
      font-weight: 600;
    }

    ::v-deep .el-alert__description {
      font-size: 13px;
      line-height: 1.6;
      margin: 4px 0 0;
    }
  }

}
</style>
