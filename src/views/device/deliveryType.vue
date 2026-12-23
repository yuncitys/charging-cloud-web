<template>
  <div class="app-container device-type-page">
    <div class="filter-container dt-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item v-if="!lockedRuleId" label="归属系列">
          <el-select
            v-model="listQuery.ruleId"
            style="width: 160px;"
            class="filter-item"
            placeholder="请选择归属系列"
            clearable
            @change="handleFilter"
          >
            <el-option v-for="item in ruleIds" :key="item.id" :label="item.title" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="电流输出">
          <el-select
            v-model="listQuery.electricOut"
            style="width: 180px;"
            class="filter-item"
            placeholder="请选择电流输出类型"
            clearable
            @change="handleFilter"
          >
            <el-option v-for="item in electricOuts" :key="item.id" :label="item.title" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="接入协议">
          <el-select
            v-model="listQuery.protocolCode"
            style="width: 220px;"
            class="filter-item"
            placeholder="请选择接入协议"
            clearable
            filterable
            @change="handleFilter"
          >
            <el-option v-for="item in protocolFilterOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="类型状态">
          <el-select
            v-model="listQuery.typeStatus"
            style="width: 120px;"
            class="filter-item"
            placeholder="类型状态"
            clearable
            @change="handleFilter"
          >
            <el-option label="启用" :value="1" />
            <el-option label="停用" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <addPage class="filter-add" :locked-rule-id="lockedRuleId" @getLists="getLists" />
        </el-form-item>
      </el-form>
    </div>

    <el-table
      id="tableBox"
      :key="tableKey"
      v-loading="listLoading"
      :data="list"
      element-loading-text="加载中..."
      highlight-current-row
      style="width: 100%;"
    >
      <el-table-column label="设备类型" min-width="220">
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.deviceTypeName || '-' }}</div>
          <div class="cell-sub">
            ID：{{ scope.row.deviceTypeId }}
            <template v-if="!lockedRuleId"> · {{ $dict.formatDeviceRule(scope.row.ruleId) }}</template>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="产品档案" min-width="220">
        <template slot-scope="scope">
          <div class="cell-normal">{{ scope.row.brandName ? $dict.formatDeviceBrand(scope.row.brandName) : '-' }}</div>
          <div v-if="Number(scope.row.ruleId) === 2 && (scope.row.manufacturerName || scope.row.equipmentModel)" class="cell-sub">
            {{ scope.row.manufacturerName || '-' }}
            <template v-if="scope.row.equipmentModel"> · {{ scope.row.equipmentModel }}</template>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="接入协议" min-width="170" show-overflow-tooltip>
        <template slot-scope="scope">
          <span class="cell-normal">{{ scope.row.protocolCode ? $dict.formatDeviceProtocol(scope.row.protocolCode) : '-' }}</span>
        </template>
      </el-table-column>

      <el-table-column label="电气规格" min-width="220">
        <template slot-scope="scope">
          <div class="spec-summary">{{ electricalSummary(scope.row) }}</div>
          <div class="cell-sub">{{ electricalMeta(scope.row) }}</div>
        </template>
      </el-table-column>

      <el-table-column label="状态" width="90" align="center">
        <template slot-scope="scope">
          <el-tag v-if="scope.row.typeStatus === 0" type="info" size="mini">停用</el-tag>
          <el-tag v-else type="success" size="mini">启用</el-tag>
        </template>
      </el-table-column>

      <el-table-column label="操作" width="240" align="right" fixed="right">
        <template slot-scope="scope">
          <div class="op-actions">
            <detailPage :row_data="scope.row" />
            <editPage :row_data="scope.row" @getLists="getLists" />
            <el-button
              v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceType:deleteDeviceType', scope.row.ruleId))"
              size="mini"
              type="danger"
              @click="deleteItem(scope.row)"
            >删除</el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination-container">
      <el-pagination
        :current-page="listQuery.page"
        :page-sizes="[10,50,100,500]"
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
  findDeviceTypeList,
  deleteDeviceType
} from '@/api/device/deviceList.js'
import addPage from './components/deliveryType/addPage.vue'
import editPage from './components/deliveryType/editPage.vue'
import detailPage from './components/deliveryType/detailPage.vue'
import { formatWattsAsKw } from '@/utils/powerUnit.js'
export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'deliveryType',
  components: {
    addPage,
    editPage,
    detailPage
  },
  data() {
    return {
      limit: 10,
      page: 1,
      tableKey: 0,
      listLoading: false,
      total: 0,
      list: [],
      listQuery: {
        page: 1,
        limit: 10,
        ruleId: '',
        electricOut: '',
        protocolCode: '',
        typeStatus: ''
      },
      ruleIds: [],
      electricOuts: [],
      protocolFilterOptions: []
    }
  },
  computed: {
    /** 方案 B 拆页：路由 meta.ruleId 锁定的归属系列（1 单车 / 2 汽车） */
    lockedRuleId() {
      const raw = this.$route && this.$route.meta && this.$route.meta.ruleId
      const n = Number(raw)
      return n === 1 || n === 2 ? n : null
    }
  },
  watch: {
    lockedRuleId(val) {
      this.listQuery.ruleId = val || ''
      this.listQuery.page = 1
      this.getLists()
    }
  },
  mounted() {
    this.$dict.getDeviceRuleOptions().then(list => {
      this.ruleIds = (list || []).map(item => ({ id: item.value, title: item.label }))
    })
    this.$dict.getSelectorOptions('electric_out_type', { numeric: true }).then(list => {
      this.electricOuts = (list || []).map(item => ({ id: item.value, title: item.label }))
    })
    this.$dict.getDeviceProtocolOptions().then(list => {
      this.protocolFilterOptions = list || []
    })
    this.$dict.getSelector('device_rule')
  },
  created() {
    if (this.lockedRuleId) {
      this.listQuery.ruleId = this.lockedRuleId
    }
    this.getLists()
  },
  methods: {
    typePowerWatts(row) {
      if (!row) return null
      return row.defaultGunPower || row.cabinetRatedPower || null
    },
    formatGunPower(power) {
      return formatWattsAsKw(power)
    },
    formatGunPowerCompact(power) {
      return formatWattsAsKw(power).replace(/\s+/g, '')
    },
    formatDeviceForm(value) {
      return Number(value) === 1 ? '分体式' : '一体机'
    },
    formatElectricOut(value) {
      if (value === null || value === undefined || value === '') return '-'
      return this.$dict.formatElectricOutType(value) || '-'
    },
    formatCharging(value) {
      if (value === null || value === undefined || value === '') return '自动'
      return this.$dict.formatChargingType(value) || '-'
    },
    electricalSummary(row) {
      if (!row) return '-'
      const parts = []
      if (!this.isSplitCar(row)) {
        const electric = this.formatElectricOut(row.electricOut)
        if (electric && electric !== '-') parts.push(electric)
      }
      if (row.chargingType !== null && row.chargingType !== undefined && row.chargingType !== '') {
        const charging = this.formatCharging(row.chargingType)
        if (charging && charging !== '-') parts.push(charging)
      }
      const power = this.typePowerWatts(row)
      if (power) parts.push(this.formatGunPowerCompact(power))
      return parts.join('') || '-'
    },
    portUnit(row) {
      return row && Number(row.ruleId) === 2 ? '枪' : '口'
    },
    electricalMeta(row) {
      if (!row) return '-'
      const parts = []
      if (Number(row.ruleId) === 2) parts.push(this.formatDeviceForm(row.deviceForm))
      if (row.portCount != null) parts.push(row.portCount + this.portUnit(row))
      return parts.join(' · ') || '-'
    },
    isSplitCar(row) {
      return !!row && Number(row.ruleId) === 2 && Number(row.deviceForm) === 1
    },
    resetFilter() {
      this.listQuery = {
        page: 1,
        limit: this.listQuery.limit,
        ruleId: this.lockedRuleId || '',
        electricOut: '',
        protocolCode: '',
        typeStatus: ''
      }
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
    handleFilter() {
      this.listQuery.page = 1
      this.getLists()
    },
    getLists() {
      this.listLoading = true
      findDeviceTypeList(this.listQuery).then(res => {
        if (res.code === 200) {
          this.list = res.data || []
          this.total = res.count || 0
        } else {
          this.$message.error(res.msg || '查询失败')
        }
      }).catch(() => {}).finally(() => {
        this.listLoading = false
      })
    },
    deleteItem(item) {
      this.$confirm(`是否确认删除设备类型名称为:${item.deviceTypeName}的信息吗?`, '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        const data = {
          deviceTypeId: item.deviceTypeId
        }
        deleteDeviceType(data).then(res => {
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
      }).catch(() => {})
    }
  }
}
</script>

<style lang="scss" scoped>
.device-type-page {
  .dt-filter {
    padding-bottom: 0;

    .filter-form {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;

      ::v-deep .el-form-item {
        margin-right: 16px;
        margin-bottom: 12px;
      }

      ::v-deep .el-form-item__label {
        color: #606266;
        font-weight: 400;
      }

      .filter-actions {
        margin-left: auto;
        margin-right: 0;

        ::v-deep .el-form-item__content {
          display: flex;
          align-items: center;
          gap: 8px;
          line-height: normal;
        }

        ::v-deep .filter-add {
          display: inline-flex;
          align-items: center;
        }

        ::v-deep .el-button {
          margin-left: 0 !important;
        }
      }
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

  .spec-summary {
    font-size: 13px;
    font-weight: 500;
    color: #303133;
    line-height: 1.6;
  }

  .op-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 6px;

    ::v-deep .el-button {
      margin-left: 0 !important;
    }
  }
}
</style>
