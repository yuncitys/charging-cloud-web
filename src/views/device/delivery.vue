<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent="handleFilter">
        <el-form-item label="设备号">
          <el-input v-model.trim="listQuery.deviceCode" style="width: 160px" placeholder="请输入设备号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
        </el-form-item>
        <el-form-item label="充电站">
          <el-select v-model="listQuery.chargingStationIds" style="width: 200px" multiple filterable clearable placeholder="全部" @change="handleFilter">
            <el-option v-for="item in chargingStationList" :key="item.id" :label="item.networkName" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="设备状态">
          <el-select v-model="listQuery.deviceStatus" style="width: 140px" placeholder="全部" clearable @change="handleFilter">
            <el-option v-for="item in tags" :key="item.id" :label="item.title" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="归属商户">
          <el-select v-model="listQuery.merchantId" style="width: 180px" placeholder="全部" filterable clearable @change="handleFilter">
            <el-option v-for="item in merchantList" :key="item.id" :label="item.name" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:batchAllocation'))"
            type="primary"
            @click="batchUpdate"
          >批量分配站点</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:batchSetPower'))"
            type="primary"
            @click="onBatchSetPower"
          >批量设置设备参数</el-button>
          <downExcel :query-data="listQuery" :export-keys="exportKeys" />
        </el-form-item>
      </el-form>

      <el-tabs v-model="activeName" type="card" @tab-click="handleClick">
        <el-tab-pane
          v-for="item in ruleIdList"
          :key="item.id"
          :label="item.title"
          :name="item.id"
        />
      </el-tabs>

      <div class="filter-container">
        <el-checkbox v-model="formThead.ruleId" label="产品名称">产品名称</el-checkbox>
        <el-checkbox v-model="formThead.deviceCode" label="设备号">设备号</el-checkbox>
        <el-checkbox v-model="formThead.deviceName" label="设备名称">设备名称</el-checkbox>
        <el-checkbox v-model="formThead.deviceTypeName" label="设备类型">设备类型</el-checkbox>
        <el-checkbox v-model="formThead.deviceSignal" label="设备信号">设备信号</el-checkbox>
        <el-checkbox v-model="formThead.deviceVersion" label="设备版本">设备版本</el-checkbox>
        <el-checkbox v-model="formThead.deviceImei" label="imei号">imei号</el-checkbox>
        <el-checkbox v-model="formThead.deviceSim" label="sim号">sim号</el-checkbox>
        <el-checkbox v-model="formThead.deviceStatus" label="设备状态">设备状态</el-checkbox>
        <el-checkbox v-model="formThead.priceType" label="计费类型">计费类型</el-checkbox>
        <el-checkbox v-model="formThead.feeName" label="计费标准">计费标准</el-checkbox>
        <el-checkbox v-model="formThead.activateStatus" label="激活状态">激活状态</el-checkbox>
        <el-checkbox v-model="formThead.activateTime" label="激活时间">激活时间</el-checkbox>
        <el-checkbox v-model="formThead.createTime" label="创建时间">创建时间</el-checkbox>
        <el-checkbox v-model="formThead.deviceChargePattern" label="是否免费">是否免费</el-checkbox>
      </div>

      <el-table
        :key="tableKey"
        v-loading="listLoading"
        :data="list"
        element-loading-text="加载中..."
        fit
        highlight-current-row
        style="width: 100%;"
        align="center"
        @selection-change="selectionChange"
      >
        <el-table-column type="selection" align="center" />
        <el-table-column
          v-if="formThead.ruleId || formThead.deviceCode || formThead.deviceName || formThead.deviceTypeName"
          label="设备信息"
          min-width="250"
        >
          <template slot-scope="scope">
            <div v-if="formThead.deviceCode" class="cell-main">{{ scope.row.deviceCode || '-' }}</div>
            <div class="cell-meta">
              <span v-if="formThead.deviceName" class="cell-meta__item"><em>名称</em>{{ scope.row.deviceName || '-' }}</span>
              <span v-if="formThead.ruleId" class="cell-meta__item"><em>产品</em>{{ $dict.formatDeviceRule(scope.row.ruleId) }}</span>
              <span v-if="formThead.deviceTypeName" class="cell-meta__item"><em>类型</em>{{ scope.row.deviceTypeName || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column
          v-if="formThead.deviceStatus || formThead.activateStatus || formThead.deviceChargePattern"
          label="状态"
          width="160"
          align="center"
        >
          <template slot-scope="scope">
            <div
              v-if="formThead.deviceStatus"
              :class="['cell-main', Number(scope.row.deviceStatus) !== 1 ? 'text-danger' : '']"
            >{{ $dict.formatDeviceStatus(scope.row.deviceStatus) }}</div>
            <div class="cell-meta">
              <span v-if="formThead.activateStatus" class="cell-meta__item">
                <em>激活</em>
                <span :class="Number(scope.row.activateStatus) !== 1 ? 'text-danger' : ''">
                  {{ $dict.formatDeviceActivateStatus(scope.row.activateStatus) }}
                </span>
              </span>
              <span v-if="formThead.deviceChargePattern" class="cell-meta__item">
                <em>免费</em>{{ $dict.formatDeviceIsFree(scope.row.deviceChargePattern) }}
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column
          v-if="formThead.deviceSignal || formThead.deviceVersion || formThead.deviceImei || formThead.deviceSim"
          label="通信 / 版本"
          min-width="230"
        >
          <template slot-scope="scope">
            <div class="cell-meta">
              <span v-if="formThead.deviceSignal" class="cell-meta__item"><em>信号</em>{{ scope.row.deviceSignal || '-' }}</span>
              <span v-if="formThead.deviceVersion" class="cell-meta__item"><em>版本</em>{{ scope.row.deviceVersion || '-' }}</span>
              <span v-if="formThead.deviceImei" class="cell-meta__item"><em>IMEI</em>{{ scope.row.deviceImei || '-' }}</span>
              <span v-if="formThead.deviceSim" class="cell-meta__item"><em>SIM</em>{{ scope.row.deviceSim || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column
          v-if="formThead.networkName || formThead.networkAddress"
          label="站点 / 地址"
          min-width="220"
        >
          <template slot-scope="scope">
            <div v-if="formThead.networkName" class="cell-normal">{{ scope.row.networkName || '-' }}</div>
            <div v-if="formThead.networkAddress" class="cell-meta">
              <span class="cell-meta__item"><em>地址</em>{{ scope.row.networkAddress || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column v-if="formThead.adminId" prop="adminId" label="代理商" align="center" width="120">
          <template slot-scope="scope">
            <div v-if="scope.row.adminId">
              <deviceAdmin :row_data="scope.row" />
            </div>
            <div v-else>未分配代理商</div>
          </template>
        </el-table-column>
        <el-table-column
          v-if="formThead.priceType || formThead.feeName"
          label="计费配置"
          min-width="190"
        >
          <template slot-scope="scope">
            <div class="cell-meta">
              <span v-if="formThead.priceType" class="cell-meta__item"><em>计费类型</em>{{ $dict.formatPriceType(scope.row.priceType) }}</span>
              <span v-if="formThead.feeName" class="cell-meta__item"><em>计费标准</em>{{ scope.row.feeName || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column
          v-if="formThead.activateTime || formThead.createTime"
          label="时间"
          min-width="210"
        >
          <template slot-scope="scope">
            <div class="cell-meta">
              <span v-if="formThead.activateTime" class="cell-meta__item"><em>激活</em>{{ scope.row.activateTime | formatDate }}</span>
              <span v-if="formThead.createTime" class="cell-meta__item"><em>创建</em>{{ scope.row.createTime | formatDate }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="操作" align="center" width="280">
          <template slot-scope="scope">
            <device-table-actions :show-more="hasDeviceMoreActions()">
              <device-detail
                v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:info'))"
                :row_data="scope.row"
              />
              <el-button
                v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:contrt'))"
                type="primary"
                size="mini"
                @click="toSetDevice(scope.row)"
              >
                远程控制
              </el-button>
              <template slot="more">
                <el-dropdown-item
                  v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:allocation'))"
                  @click.native="showallocation(scope.row)"
                >
                  分配站点
                </el-dropdown-item>
                <el-dropdown-item
                  v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:oneDelete'))"
                  @click.native="del(scope.row.id)"
                >
                  删除设备
                </el-dropdown-item>
                <el-dropdown-item @click.native="showWXQrcode(scope.row)">
                  查看二维码
                </el-dropdown-item>
                <el-dropdown-item v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:qr:binding'))">
                  <deviceBind :device-id="scope.row.id" :device-code="scope.row.deviceCode" :rule-id="activeName" />
                </el-dropdown-item>
                <el-dropdown-item v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:oneEdit'))">
                  <editDeviceType :row_data="scope.row" @getLists="getLists" />
                </el-dropdown-item>
              </template>
            </device-table-actions>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination
          :current-page="listQuery.page"
          :page-sizes="[10,100,500,1000]"
          :page-size="listQuery.limit"
          :total="total"
          background
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>

      <!-- 分配设备 -->
      <allocation ref="allocation" @getLists="getLists" />

      <!-- 微信小程序二维码 -->
      <wx-code ref="wxCodes" />

      <!-- 批量设置功率 -->
      <batchPower ref="batchPower" />
    </div>
  </div>
</template>

<script>
import {
  getList,
  deleteDevice
} from '@/api/device/deviceList.js'
import { getMerchant } from '@/api/merchant/merchant'
import {
  getChargingStationList
} from '@/api/netWorkDot/netWorkDotList.js'
import {
  parseTime
} from '@/utils/index'
import { getRuleIdTabs, getDefaultRuleIdTabName, getDefaultRuleIdNumber } from '@/utils/ruleIdTabs'
import wxCode from './components/wxCode.vue'
import deviceDetail from './components/deviceDetail.vue'
import downExcel from './components/downExcel.vue'
import allocation from './components/allocation.vue'
import deviceBind from './components/deviceBind.vue'
import deviceAdmin from './components/deviceAdmin.vue'
import editDeviceType from './components/editDeviceType.vue'
import batchPower from './components/batchPower.vue'
import DeviceTableActions from './components/DeviceTableActions.vue'
export default {
  name: 'DeviceDelivery',
  components: {
    wxCode,
    deviceDetail,
    downExcel,
    allocation,
    deviceBind,
    deviceAdmin,
    editDeviceType,
    batchPower,
    DeviceTableActions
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
      activeName: getDefaultRuleIdTabName(),
      tableKey: 0,
      page: 1,
      limit: 10,
      total: 10,
      list: [],
      disabled: true,
      listQuery: {
        deviceCode: '',
        networkName: '',
        networkAddress: '',
        deviceStatus: '',
        activateStatus: '',
        allocationStatus: 3,
        merchantId: '',
        page: 1,
        limit: 10,
        ruleId: getDefaultRuleIdNumber(),
        chargingStationIds: '',
        devicePurpose: 'DIRECT_CONNECTION'
      },
      merchantList: [],
      chargingStationList: [],
      cacheKey: 'deliveryList',
      formThead: {
        ruleId: true,
        deviceCode: true,
        deviceTypeName: true,
        deviceSignal: true,
        deviceVersion: true,
        deviceSim: true,
        deviceImei: true,
        activateStatus: false,
        activateTime: false,
        createTime: false,
        deviceStatus: true,
        priceType: true,
        feeName: true,
        deviceName: false,
        adminId: false,
        deviceChargePattern: true
      },
      tags: []
    }
  },
  computed: {
    ruleIdList() {
      return getRuleIdTabs()
    },
    exportKeys() {
      return Object.keys(this.formThead).filter(k => this.formThead[k] === true)
    }
  },
  watch: {
    formThead: {
      handler(newVal) {
        // 这里做持久化或别的业务
        window.localStorage.setItem(this.cacheKey, JSON.stringify(newVal))
      },
      deep: true // 监听内部任意属性变化
    }
  },
  mounted() {
    this.$dict.getSelector('device_rule')
    this.$dict.getSelector('device_activate_status')
    this.$dict.getSelector('price_type')
    this.$dict.getSelectorOptions('device_status', { numeric: true }).then(list => {
      this.tags = (list || []).map(item => ({ id: item.value, title: item.label }))
    })

    getMerchant().then(res => {
      this.merchantList = (res && res.code === 200) ? (res.data || []) : []
    }).catch(() => {
      this.merchantList = []
    })
    this.getChargingStationList(this.activeName)
  },
  created() {
    // 进入页面时读缓存
    const raw = localStorage.getItem(this.cacheKey)
    if (raw) {
      try {
        this.formThead = JSON.parse(raw)
      } catch (e) {
        console.warn('parse cache error', e)
      }
    }
    this.getLists()
  },
  methods: {
    hasDeviceMoreActions() {
      // 二维码无独立权限，始终进更多
      return true
    },
    getChargingStationList(ruleId) {
      const data = {
        ruleId: ruleId
      }
      getChargingStationList(data).then(res => {
        if (res.code === 200) {
          this.chargingStationList = res.data
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    // 切换导航
    handleClick(tab, event) {
      this.getChargingStationList(tab.name)
      this.listQuery.ruleId = tab.name
      this.listQuery.page = 1
      this.listQuery.limit = 10
      this.getLists()
    },
    selectionChange(row) {
      console.log(row)
      let ids = ''
      const idarr = []
      let deviceCodes = ''
      const deviceCodesarr = []
      if (row.length === 0) {
        ids = ''
        deviceCodes = ''
      } else {
        row.forEach((item, index) => {
          idarr.push(item.id)
          deviceCodesarr.push(item.deviceCode)
        })
      }
      if (idarr.length !== 0) {
        ids = idarr.join(',')
      }
      if (deviceCodesarr.length !== 0) {
        deviceCodes = deviceCodesarr.join(',')
      }
      console.log(ids, idarr)
      console.log(deviceCodes, deviceCodesarr)
      this.ids = ids
      this.deviceCodes = deviceCodes
    },
    // 批量设置功率
    onBatchSetPower() {
      this.$refs.batchPower.onShowDialog(this.deviceCodes)
    },
    // 显示二维码
    showWXQrcode(item) {
      this.$refs.wxCodes.showQrcode(item.deviceCode, item.portCount, item.networkDotId, item.deviceQrcodeLink, item.ruleId)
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
    resetFilter() {
      this.listQuery.deviceCode = ''
      this.listQuery.networkName = ''
      this.listQuery.networkAddress = ''
      this.listQuery.deviceStatus = ''
      this.listQuery.merchantId = ''
      this.listQuery.chargingStationIds = []
      this.listQuery.page = 1
      this.getLists()
    },
    getLists() {
      this.listLoading = true
      getList(this.listQuery).then(res => {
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
    del(id) {
      this.$confirm('这一操作将永久删除该记录。你想继续吗?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        const data = {
          id
        }
        console.log(data)
        deleteDevice(data).then(res => {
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
    },
    resetForm(formName) {
      this.$refs[formName].resetFields()
    },
    toSetDevice(item) {
      if (item.ruleId === 1) {
        this.setDevice(item)
      } else {
        this.setCarDevice(item)
      }
    },
    setDevice(item) {
      this.$router.push({
        name: 'setDevice',
        query: {
          id: item.id,
          deviceCode: item.deviceCode
        }
      })
    },
    setCarDevice(item) {
      this.$router.push({
        name: 'setCarDevice',
        query: {
          id: item.id,
          deviceCode: item.deviceCode
        }
      })
    },
    // 单独分配设备
    showallocation(item) {
      console.log(item)
      this.$nextTick(() => {
        this.$refs.allocation.showallocation(item)
      })
    },
    // 显示批量分配弹窗
    batchUpdate() {
      console.log(this.ids)
      this.$nextTick(() => {
        this.$refs.allocation.batchUpdate(this.ids, this.activeName)
      })
    }
  }
}
</script>

<style scoped="scoped">
  .toolbar-actions {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    align-content: flex-start;
    flex-wrap: wrap;
    column-gap: 20px;
    row-gap: 12px;
    margin: 15px 0;
  }

  .toolbar-actions > * {
    margin: 0 !important;
    display: inline-flex;
    align-items: center;
    height: 36px;
  }

  .filter-container .toolbar-actions .el-button.filter-item,
  .toolbar-actions ::v-deep .el-button {
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    vertical-align: middle !important;
    margin: 0 !important;
    margin-bottom: 0 !important;
    height: 36px !important;
    min-height: 36px !important;
    max-height: 36px !important;
    padding: 0 20px !important;
    line-height: 1 !important;
    box-sizing: border-box !important;
  }

  .portText {
    font-weight: bold;
    color: #000000;
    margin-top: 20px;
  }
</style>
