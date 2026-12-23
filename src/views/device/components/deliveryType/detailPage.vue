<template>
  <div style="display: inline-block;">
    <el-button
      v-if="canView"
      size="mini"
      type="primary"
      @click="openDrawer"
    >详情</el-button>
    <el-drawer
      v-if="drawerVisible"
      title="设备类型详情"
      :visible.sync="drawerVisible"
      direction="rtl"
      size="760px"
      :wrapper-closable="true"
      append-to-body
      custom-class="device-type-detail-drawer"
      @closed="onClosed"
    >
      <div v-loading="loading" class="dtd-body">
        <template v-if="detail">
          <div class="dtd-hero">
            <div>
              <div class="dtd-hero__name">{{ detail.deviceTypeName || '-' }}</div>
              <div class="dtd-hero__sub">设备类型 ID：{{ detail.deviceTypeId }}</div>
            </div>
            <div class="dtd-hero__tags">
              <el-tag size="mini" type="info" effect="plain">{{ $dict.formatDeviceRule(detail.ruleId) }}</el-tag>
              <el-tag size="mini" :type="detail.typeStatus === 0 ? 'info' : 'success'">
                {{ detail.typeStatus === 0 ? '停用' : '启用' }}
              </el-tag>
            </div>
          </div>

          <div class="dtd-section">
            <div class="dtd-section__title">基础信息</div>
            <el-descriptions :column="2" size="small" :colon="false" border>
              <el-descriptions-item label="设备类型 ID">{{ detail.deviceTypeId || '-' }}</el-descriptions-item>
              <el-descriptions-item label="设备类型名称">{{ detail.deviceTypeName || '-' }}</el-descriptions-item>
              <el-descriptions-item label="归属系列">{{ $dict.formatDeviceRule(detail.ruleId) }}</el-descriptions-item>
              <el-descriptions-item label="类型状态">
                <el-tag size="mini" :type="detail.typeStatus === 0 ? 'info' : 'success'">
                  {{ detail.typeStatus === 0 ? '停用' : '启用' }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item v-if="isCarRule" label="设备形态">{{ formatDeviceForm(detail.deviceForm) }}</el-descriptions-item>
              <el-descriptions-item :label="isCarRule ? '枪口数' : '端口数'">{{ detail.portCount != null ? detail.portCount + ' ' + portUnit : '-' }}</el-descriptions-item>
              <el-descriptions-item label="备注" :span="2">{{ detail.remark || '-' }}</el-descriptions-item>
            </el-descriptions>
          </div>

          <div class="dtd-section">
            <div class="dtd-section__title">产品档案</div>
            <el-descriptions :column="2" size="small" :colon="false" border>
              <el-descriptions-item label="品牌名称">{{ detail.brandName ? $dict.formatDeviceBrand(detail.brandName) : '-' }}</el-descriptions-item>
              <el-descriptions-item label="接入协议">{{ detail.protocolCode ? $dict.formatDeviceProtocol(detail.protocolCode) : '-' }}</el-descriptions-item>
              <el-descriptions-item v-if="isCarRule" label="厂商名称">{{ detail.manufacturerName || '-' }}</el-descriptions-item>
              <el-descriptions-item v-if="isCarRule" label="组织代码">{{ detail.manufacturerId || '-' }}</el-descriptions-item>
              <el-descriptions-item v-if="isCarRule" label="硬件型号">{{ detail.equipmentModel || '-' }}</el-descriptions-item>
              <el-descriptions-item v-if="isCarRule" label="T/CEC 设备类型">
                {{ detail.equipmentType != null ? $dict.formatTcecEquipmentType(detail.equipmentType) : '-' }}
              </el-descriptions-item>
            </el-descriptions>
          </div>

          <div class="dtd-section">
            <div class="dtd-section__title">电气规格</div>
            <template v-if="showGunTemplates">
              <el-descriptions :column="2" size="small" :colon="false" border>
                <el-descriptions-item label="柜体额定功率">
                  {{ detail.cabinetRatedPower ? formatGunPower(detail.cabinetRatedPower) : '-' }}
                </el-descriptions-item>
                <el-descriptions-item label="枪口数">{{ detail.portCount != null ? detail.portCount + ' 枪' : '-' }}</el-descriptions-item>
              </el-descriptions>
              <el-table :data="gunTemplates" border size="mini" style="width: 100%; margin-top: 12px;">
                <el-table-column prop="gunNumber" label="枪号" width="60" align="center" />
                <el-table-column label="电流输出" min-width="100" align="center">
                  <template slot-scope="scope">{{ formatElectricOut(scope.row.electricOutType) }}</template>
                </el-table-column>
                <el-table-column label="充电速度" min-width="100" align="center">
                  <template slot-scope="scope">{{ formatCharging(scope.row.chargingType) }}</template>
                </el-table-column>
                <el-table-column label="额定功率" min-width="100" align="center">
                  <template slot-scope="scope">{{ scope.row.ratedPower ? formatGunPower(scope.row.ratedPower) : '-' }}</template>
                </el-table-column>
                <el-table-column label="电压 (V)" min-width="90" align="center">
                  <template slot-scope="scope">{{ scope.row.defaultVoltage != null ? scope.row.defaultVoltage : '-' }}</template>
                </el-table-column>
                <el-table-column label="电流 (A)" min-width="90" align="center">
                  <template slot-scope="scope">{{ scope.row.defaultCurrent != null ? scope.row.defaultCurrent : '-' }}</template>
                </el-table-column>
              </el-table>
            </template>
            <el-descriptions v-else :column="2" size="small" :colon="false" border>
              <el-descriptions-item label="电流输出">{{ formatElectricOut(detail.electricOut) }}</el-descriptions-item>
              <el-descriptions-item label="充电速度">{{ formatCharging(detail.chargingType) }}</el-descriptions-item>
              <el-descriptions-item label="单枪默认功率">
                {{ detail.defaultGunPower ? formatGunPower(detail.defaultGunPower) : '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="默认电压">
                {{ detail.defaultVoltage != null ? detail.defaultVoltage + ' V' : '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="默认电流">
                {{ detail.defaultCurrent != null ? detail.defaultCurrent + ' A' : '-' }}
              </el-descriptions-item>
            </el-descriptions>
          </div>

          <div class="dtd-section">
            <div class="dtd-section__title">维护信息</div>
            <el-descriptions :column="2" size="small" :colon="false" border>
              <el-descriptions-item label="绑定设备数">{{ boundCount != null ? boundCount + ' 台' : '-' }}</el-descriptions-item>
              <el-descriptions-item label="创建时间">{{ detail.createTime || '-' }}</el-descriptions-item>
              <el-descriptions-item label="创建人">{{ detail.createUser || '-' }}</el-descriptions-item>
              <el-descriptions-item label="更新时间">{{ detail.updateTime || '-' }}</el-descriptions-item>
              <el-descriptions-item label="更新人">{{ detail.updateUser || '-' }}</el-descriptions-item>
            </el-descriptions>
          </div>
        </template>
        <div v-else-if="!loading" class="dtd-empty">暂无详情数据</div>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import {
  findDeviceTypeInfo,
  findDeviceTypeGunTemplates,
  countDevicesByDeviceType
} from '@/api/device/deviceList.js'
import { formatWattsAsKw } from '@/utils/powerUnit.js'

export default {
  name: 'DeviceTypeDetailPage',
  props: {
    row_data: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      drawerVisible: false,
      loading: false,
      detail: null,
      gunTemplates: [],
      boundCount: null
    }
  },
  computed: {
    canView() {
      const ruleId = this.row_data && this.row_data.ruleId
      return this.btnAuthen.permsVerifAuthention(this.rulePerm(':device:deviceType:info', ruleId))
    },
    isCarRule() {
      return !!this.detail && Number(this.detail.ruleId) === 2
    },
    isSplitForm() {
      return this.isCarRule && Number(this.detail.deviceForm) === 1
    },
    portUnit() {
      return this.isCarRule ? '枪' : '口'
    },
    showGunTemplates() {
      return this.isSplitForm || this.gunTemplates.length > 0
    }
  },
  methods: {
    formatGunPower(power) {
      return formatWattsAsKw(power)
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
    openDrawer() {
      this.drawerVisible = true
      this.loadDetail()
    },
    loadDetail() {
      const deviceTypeId = this.row_data && this.row_data.deviceTypeId
      if (!deviceTypeId) return
      this.loading = true
      this.detail = null
      this.gunTemplates = []
      this.boundCount = null
      const safe = promise => (promise && typeof promise.catch === 'function') ? promise.catch(() => null) : Promise.resolve(promise)
      Promise.all([
        safe(findDeviceTypeInfo({ deviceTypeId })),
        safe(findDeviceTypeGunTemplates({ deviceTypeId })),
        safe(countDevicesByDeviceType({ deviceTypeId }))
      ]).then(([infoRes, templateRes, countRes]) => {
        const info = infoRes || {}
        if (info.code === 200) {
          this.detail = info.data || null
        } else if (info.msg) {
          this.$message.error(info.msg)
        }
        if (templateRes && templateRes.code === 200) {
          this.gunTemplates = Array.isArray(templateRes.data) ? templateRes.data : []
        }
        if (countRes && countRes.code === 200) {
          this.boundCount = countRes.data
        }
      }).finally(() => {
        this.loading = false
      })
    },
    onClosed() {
      this.detail = null
      this.gunTemplates = []
      this.boundCount = null
    }
  }
}
</script>

<style lang="scss">
.device-type-detail-drawer {
  .el-drawer__header {
    margin-bottom: 0;
    padding: 16px 24px;
    border-bottom: 1px solid #ebeef5;
    color: #303133;
    font-weight: 600;
  }

  .el-drawer__body {
    padding: 0;
    overflow: auto;
  }

  .dtd-body {
    min-height: 100%;
    padding: 16px 20px;
    background: #f5f7fa;
    box-sizing: border-box;
  }

  .dtd-hero {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 16px;
    margin-bottom: 12px;
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 1px 3px rgba(0, 21, 41, 0.05);

    &__name {
      font-size: 16px;
      font-weight: 600;
      color: #1f2d3d;
      line-height: 1.5;
    }

    &__sub {
      margin-top: 4px;
      font-size: 12px;
      color: #909399;
    }

    &__tags {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 6px;
    }
  }

  .dtd-section {
    padding: 14px 16px;
    margin-bottom: 12px;
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 1px 3px rgba(0, 21, 41, 0.05);

    &__title {
      margin-bottom: 10px;
      font-size: 14px;
      font-weight: 600;
      color: #1f2d3d;
    }

    .el-descriptions__label {
      width: 112px;
      color: #606266;
      font-weight: 400;
      vertical-align: top;
    }
  }

  .dtd-empty {
    padding: 48px 0;
    color: #909399;
    text-align: center;
  }
}
</style>
