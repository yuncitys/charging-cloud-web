<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="所属机构">
          <el-select v-model="query.orgId" style="width: 180px" placeholder="全部" clearable filterable @change="handleOrgChange">
            <el-option v-for="opt in orgOptions" :key="opt.id" :label="opt.name" :value="opt.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="车队编码">
          <el-input v-model="query.fleetCode" style="width: 150px" placeholder="请输入车队编码" clearable />
        </el-form-item>
        <el-form-item label="车队名称">
          <el-input v-model="query.name" style="width: 150px" placeholder="请输入车队名称" clearable />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" style="width: 120px" placeholder="全部" clearable>
            <el-option :value="1" label="启用" />
            <el-option :value="0" label="停用" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="search">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetQuery">重置</el-button>
          <el-button v-if="hasPerm(':charging:customer:fleet:add')" type="primary" icon="el-icon-plus" @click="openDialog('create')">新增车队</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table v-loading="loading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%">
      <el-table-column label="车队 / 编码" min-width="200">
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.name || '-' }}</div>
          <div class="cell-meta">
            <span class="cell-meta__item"><em>车队编码</em>{{ scope.row.fleetCode || '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="机构 / 负责人" min-width="210">
        <template slot-scope="scope">
          <div class="cell-normal">{{ scope.row.orgName || '-' }}</div>
          <div class="cell-meta">
            <span class="cell-meta__item"><em>负责人</em>{{ scope.row.leaderUserName || '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="司机 / 车辆" width="160">
        <template slot-scope="scope">
          <div class="cell-meta">
            <span class="cell-meta__item"><em>司机数</em>{{ scope.row.driverCount || 0 }}</span>
            <span class="cell-meta__item"><em>车辆数</em>{{ scope.row.carCount || 0 }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90" align="center">
        <template slot-scope="scope">
          <span :class="['cell-normal', scope.row.status === 1 ? '' : 'text-danger']">{{ scope.row.status === 1 ? '启用' : '停用' }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="remark" label="备注" min-width="150" show-overflow-tooltip>
        <template slot-scope="scope"><span class="cell-sub">{{ scope.row.remark || '-' }}</span></template>
      </el-table-column>
      <el-table-column prop="createTime" label="创建时间" width="170">
        <template slot-scope="scope"><span class="cell-sub">{{ scope.row.createTime | formatDate }}</span></template>
      </el-table-column>
      <el-table-column label="操作" width="300" align="right" fixed="right">
        <template slot-scope="scope">
          <div class="op-actions">
            <el-button v-if="hasPerm(':charging:customer:fleet:edit')" size="mini" type="primary" @click="openDialog('edit', scope.row)">编辑</el-button>
            <el-button v-if="hasPerm(':charging:customer:fleet:status')" size="mini" :type="scope.row.status === 1 ? 'warning' : 'success'" @click="toggleStatus(scope.row)">
              {{ scope.row.status === 1 ? '停用' : '启用' }}
            </el-button>
            <el-button v-if="hasPerm(':charging:customer:fleet:policy')" size="mini" type="warning" @click="openPolicy(scope.row)">策略</el-button>
            <el-button v-if="hasPerm(':charging:customer:fleet:delete')" size="mini" type="danger" @click="handleDelete(scope.row)">删除</el-button>
          </div>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-document" />
          <p>暂无车队</p>
        </div>
      </template>
    </el-table>

    <div class="pagination-container">
      <el-pagination
        :current-page="query.page"
        :page-sizes="[10, 20, 30, 50]"
        :page-size="query.limit"
        :total="total"
        background
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <el-drawer
      :title="dialogTitle"
      :visible.sync="dialogVisible"
      size="520px"
      direction="rtl"
      :wrapper-closable="false"
      append-to-body
    >
      <div class="fleet-drawer-body">
        <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
          <el-form-item label="所属机构" prop="orgId">
            <el-select v-model="form.orgId" placeholder="请选择归属机构" filterable style="width: 100%;" @change="handleFormOrgChange">
              <el-option v-for="opt in orgOptions" :key="opt.id" :label="opt.name" :value="opt.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="车队编码" prop="fleetCode">
            <el-input v-model="form.fleetCode" placeholder="机构内唯一，如 TEAM-A" clearable maxlength="32" />
          </el-form-item>
          <el-form-item label="车队名称" prop="name">
            <el-input v-model="form.name" placeholder="如 城配一队" clearable maxlength="64" />
          </el-form-item>
          <el-form-item label="负责人" prop="leaderUserId">
            <el-select v-model="form.leaderUserId" placeholder="可空，需为该机构下司机" clearable filterable style="width: 100%;" :disabled="!form.orgId">
              <el-option v-for="d in driverOptions" :key="d.id" :label="d.userName + '（' + d.userAccount + '）'" :value="d.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="排序" prop="sortCode">
            <el-input-number v-model="form.sortCode" :min="0" :max="9999" controls-position="right" />
          </el-form-item>
          <el-form-item label="备注" prop="remark">
            <el-input v-model="form.remark" type="textarea" :rows="3" maxlength="255" show-word-limit />
          </el-form-item>
        </el-form>
      </div>
      <div class="fleet-drawer-footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitForm">确定</el-button>
      </div>
    </el-drawer>

    <fleet-policy-drawer :visible.sync="policyVisible" :fleet="policyFleet" @saved="loadList" />
  </div>
</template>

<script>
import { parseTime } from '@/utils/index'
import { getOrganizationOptions } from '@/api/organization/organization'
import { getDriverPage } from '@/api/chargingCustomer/chargingCustomerDriver'
import { addFleet, deleteFleet, getFleetPage, updateFleet, updateFleetStatus } from '@/api/enterpriseFleet/fleet'
import FleetPolicyDrawer from './components/FleetPolicyDrawer.vue'

export default {
  name: 'ChargingFleet',
  components: { FleetPolicyDrawer },
  filters: {
    formatDate(time) {
      return time ? parseTime(time) : '-'
    }
  },
  data() {
    return {
      loading: false,
      saving: false,
      list: [],
      total: 0,
      orgOptions: [],
      driverOptions: [],
      query: {
        page: 1,
        limit: 10,
        orgId: null,
        fleetCode: '',
        name: '',
        status: null
      },
      policyVisible: false,
      policyFleet: {},
      dialogVisible: false,
      dialogMode: 'create',
      form: {
        id: null,
        orgId: null,
        fleetCode: '',
        name: '',
        leaderUserId: null,
        status: 1,
        sortCode: 0,
        remark: ''
      },
      rules: {
        orgId: [{ required: true, message: '请选择所属机构', trigger: 'change' }],
        fleetCode: [{ required: true, message: '请输入车队编码', trigger: 'blur' }],
        name: [{ required: true, message: '请输入车队名称', trigger: 'blur' }]
      }
    }
  },
  computed: {
    dialogTitle() {
      return this.dialogMode === 'edit' ? '编辑车队' : '新增车队'
    }
  },
  created() {
    this.loadOrgOptions()
    this.loadList()
  },
  methods: {
    hasPerm(permission) {
      return !!(this.btnAuthen && this.btnAuthen.permsVerifAuthention(permission))
    },
    loadOrgOptions() {
      getOrganizationOptions({}).then(res => {
        if (res.code === 200) {
          this.orgOptions = res.data || []
        }
      }).catch(() => { this.orgOptions = [] })
    },
    loadDriverOptions(orgId) {
      this.driverOptions = []
      if (!orgId) return
      getDriverPage({ page: 1, limit: 500, belongToId: String(orgId) }).then(res => {
        if (res.code === 200) {
          this.driverOptions = res.data || []
        }
      }).catch(() => { this.driverOptions = [] })
    },
    loadList() {
      this.loading = true
      getFleetPage(this.query).then(res => {
        this.loading = false
        if (res.code === 200) {
          this.list = res.data || []
          this.total = res.count || 0
        } else {
          this.$message.error(res.msg || '查询失败')
        }
      }).catch(() => { this.loading = false })
    },
    search() {
      this.query.page = 1
      this.loadList()
    },
    resetQuery() {
      this.query = { page: 1, limit: this.query.limit, orgId: null, fleetCode: '', name: '', status: null }
      this.loadList()
    },
    handleOrgChange() {
      this.search()
    },
    handleSizeChange(val) {
      this.query.limit = val
      this.loadList()
    },
    handleCurrentChange(val) {
      this.query.page = val
      this.loadList()
    },
    openPolicy(row) {
      if (!this.hasPerm(':charging:customer:fleet:policy')) return
      this.policyFleet = { id: row.id, name: row.name, orgId: row.orgId }
      this.policyVisible = true
    },
    openDialog(mode, row) {
      this.dialogMode = mode
      this.form = {
        id: mode === 'edit' ? row.id : null,
        orgId: row ? row.orgId : (this.query.orgId || null),
        fleetCode: row ? row.fleetCode : '',
        name: row ? row.name : '',
        leaderUserId: row ? row.leaderUserId : null,
        status: row ? row.status : 1,
        sortCode: row ? row.sortCode : 0,
        remark: row ? row.remark : ''
      }
      this.dialogVisible = true
      this.$nextTick(() => {
        this.$refs.formRef && this.$refs.formRef.clearValidate()
      })
      this.loadDriverOptions(this.form.orgId)
    },
    handleFormOrgChange(orgId) {
      this.form.leaderUserId = null
      this.loadDriverOptions(orgId)
    },
    submitForm() {
      this.$refs.formRef.validate(valid => {
        if (!valid) return
        this.saving = true
        const action = this.dialogMode === 'edit' ? updateFleet : addFleet
        action(this.form).then(res => {
          this.saving = false
          if (res.code === 200) {
            this.$message.success(res.msg || '保存成功')
            this.dialogVisible = false
            this.loadList()
          } else {
            this.$message.error(res.msg || '保存失败')
          }
        }).catch(() => { this.saving = false })
      })
    },
    toggleStatus(row) {
      const next = row.status === 1 ? 0 : 1
      if (next === 0) {
        this.$confirm(`停用后，该车队（${row.name}）下的司机将无法继续使用企业钱包充电，确认停用？`, '停用车队', {
          type: 'warning',
          confirmButtonText: '确认停用',
          cancelButtonText: '取消'
        }).then(() => this.doUpdateStatus(row, next)).catch(() => {})
        return
      }
      this.doUpdateStatus(row, next)
    },
    doUpdateStatus(row, next) {
      updateFleetStatus(row.id, next).then(res => {
        if (res.code === 200) {
          this.$message.success(res.msg || '操作成功')
          this.loadList()
        } else {
          this.$message.error(res.msg || '操作失败')
        }
      }).catch(() => {})
    },
    handleDelete(row) {
      this.$confirm(`确认删除车队「${row.name}」？`, '提示', { type: 'warning' }).then(() => {
        deleteFleet(row.id).then(res => {
          if (res.code === 200) {
            this.$message.success(res.msg || '删除成功')
            this.loadList()
          } else {
            this.$message.error(res.msg || '删除失败')
          }
        }).catch(() => {})
      }).catch(() => {})
    }
  }
}
</script>

<style scoped>
.fleet-drawer-body {
  padding: 0 20px 20px;
}
.fleet-drawer-footer {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 12px 20px;
  border-top: 1px solid #ebeef5;
  background: #fff;
  text-align: right;
}
</style>
