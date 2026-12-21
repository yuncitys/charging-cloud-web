<template>
  <div class="app-container">
    <div class="filter-container">
      <el-input
        v-model="listQuery.deviceCode"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请输入设备号"
        clearable
        @keyup.enter.native="handleFilter"
        @clear="handleFilter()"
      />
      <!-- <el-input v-model="listQuery.networkName" style="width: 200px;margin-right: 20px ;" class="filter-item"
        placeholder="请输入站点名称" clearable @keyup.enter.native="handleFilter" @clear="handleFilter()" />
      <el-input v-model="listQuery.networkAddress" style="width: 200px;margin-right: 20px ;" class="filter-item"
        placeholder="请输入设备地址" clearable @keyup.enter.native="handleFilter" @clear="handleFilter()" /> -->
      <el-select
        v-model="listQuery.chargingStationIds"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        multiple
        filterable
        clearable
        placeholder="请选择充电站"
        @change="handleFilter()"
      >
        <el-option
          v-for="item in chargingStationList"
          :key="item.id"
          :label="item.networkName"
          :value="item.id"
        />
      </el-select>
      <el-select
        v-model="listQuery.deviceStatus"
        style="width: 200px;margin-right: 20px ;"
        class="filter-item"
        placeholder="请选择设备状态"
        clearable
        @change="handleFilter"
      >
        <el-option v-for="item in tags" :key="item.id" :label="item.title" :value="item.id" />
      </el-select>
      <el-select v-model="listQuery.merchantId" style="width: 200px;margin-right: 20px ;" class="filter-item" filterable clearable placeholder="归属商户" @change="handleFilter()">
        <el-option
          v-for="item in merchantList"
          :key="item.id"
          :label="item.name"
          :value="item.id"
        />
      </el-select>

      <el-button type="primary" style="margin-right: 20px ;" class="filter-item" icon="el-icon-search" @click="handleFilter">
        查询
      </el-button>

      <div class="toolbar-actions">
        <el-button
          v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:batchAllocation'))"
          style="margin-right: 20px ;"
          type="primary"
          class="filter-item"
          @click="batchUpdate"
        >
          批量分配站点
        </el-button>
        <el-button
          v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:allCharge'))"
          style="margin-right: 20px ;"
          type="primary"
          class="filter-item"
          @click="batchAddDevicePrice"
        >
          批量设置收费标准
        </el-button>
        <el-button
          v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:batchSetPower'))"
          style="margin-right: 20px ;"
          type="primary"
          class="filter-item"
          @click="onBatchSetPower"
        >
          批量设置设备参数
        </el-button>
        <!--导出Excel  -->
        <downExcel :query-data="listQuery" :export-keys="exportKeys" />
        <el-button
          v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:syncStatus'))"
          style="margin-right: 20px ;"
          type="primary"
          class="filter-item"
          @click="onSyncDeviceStatus"
        >
          同步设备状态
        </el-button>
        <!--更新二维码-->
        <el-button
          v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:syncQR'))"
          style="margin-right: 20px ;"
          type="primary"
          class="filter-item"
          @click="handleBatchSyncQRCode"
        >
          同步二维码
        </el-button>
      </div>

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
        <el-checkbox v-model="formThead.networkName" label="所属站点">所属站点</el-checkbox>
        <el-checkbox v-model="formThead.networkAddress" label="设备地址">设备地址</el-checkbox>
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
        element-loading-text="拼命加载中......"
        fit
        highlight-current-row
        style="width: 100%;"
        align="center"
        @selection-change="selectionChange"
      >
        <el-table-column type="selection" align="center" />
        <el-table-column type="index" width="55" label="序号" align="center">
          <template slot-scope="scope"><span>{{ scope.$index+(page - 1) * limit + 1 }} </span></template>
        </el-table-column>
        <el-table-column v-if="formThead.ruleId" prop="ruleId" label="产品名称" align="center" :show-overflow-tooltip="isPc">
          <template slot-scope="scope">
            {{ $dict.formatDeviceRule(scope.row.ruleId) }}
          </template>
        </el-table-column>
        <el-table-column
          v-if="formThead.deviceName"
          prop="deviceName"
          label="设备名称"
          align="center"
          :show-overflow-tooltip="isPc"
        />
        <el-table-column
          v-if="formThead.deviceCode"
          prop="deviceCode"
          label="设备号"
          align="center"
          :show-overflow-tooltip="isPc"
        />
        <el-table-column
          v-if="formThead.deviceTypeName"
          prop="deviceTypeName"
          label="设备类型"
          align="center"
          :show-overflow-tooltip="isPc"
        />
        <el-table-column
          v-if="formThead.deviceStatus"
          prop="deviceStatus"
          label="设备状态"
          align="center"
          :show-overflow-tooltip="isPc"
        >
          <template slot-scope="scope">
            <el-tag :type="Number(scope.row.deviceStatus) === 1 ? 'success' : 'danger'">{{ $dict.formatDeviceStatus(scope.row.deviceStatus) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column
          v-if="formThead.deviceSignal"
          prop="deviceSignal"
          label="设备信号"
          align="center"
          :show-overflow-tooltip="isPc"
        />
        <el-table-column
          v-if="formThead.deviceVersion"
          prop="deviceVersion"
          label="设备版本"
          align="center"
          :show-overflow-tooltip="isPc"
        />
        <el-table-column
          v-if="formThead.deviceImei"
          prop="deviceImei"
          label="imei号"
          align="center"
          :show-overflow-tooltip="isPc"
        />
        <el-table-column
          v-if="formThead.deviceSim"
          prop="deviceSim"
          label="sim号"
          align="center"
          :show-overflow-tooltip="isPc"
        />
        <el-table-column v-if="formThead.adminId" prop="adminId" label="代理商" align="center" width="120">
          <template slot-scope="scope">
            <div v-if="scope.row.adminId">
              <deviceAdmin :row_data="scope.row" />
            </div>
            <div v-else>
              未分配代理商
            </div>
          </template>
        </el-table-column>
        <el-table-column
          v-if="formThead.networkName"
          prop="networkName"
          label="所属站点"
          align="center"
          :show-overflow-tooltip="isPc"
        />
        <el-table-column
          v-if="formThead.networkAddress"
          prop="networkAddress"
          label="设备地址"
          align="center"
          :show-overflow-tooltip="isPc"
        />
        <el-table-column
          v-if="formThead.deviceChargePattern"
          prop="deviceChargePattern"
          label="是否免费"
          align="center"
          :show-overflow-tooltip="isPc"
        >
          <template slot-scope="scope">
            <span>{{ $dict.formatDeviceIsFree(scope.row.deviceChargePattern) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-if="formThead.priceType"
          prop="priceType"
          label="计费类型"
          align="center"
          :show-overflow-tooltip="isPc"
        >
          <template slot-scope="scope">
            <span>{{ $dict.formatPriceType(scope.row.priceType) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-if="formThead.feeName"
          prop="feeName"
          label="计费标准"
          align="center"
          :show-overflow-tooltip="isPc"
          width="150"
        />
        <el-table-column
          v-if="formThead.activateStatus"
          prop="activateStatus"
          label="激活状态"
          align="center"
          :show-overflow-tooltip="isPc"
        >
          <template slot-scope="scope">
            <el-tag :type="Number(scope.row.activateStatus) === 1 ? 'success' : 'danger'">{{ $dict.formatDeviceActivateStatus(scope.row.activateStatus) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column
          v-if="formThead.activateTime"
          prop="activateTime"
          label="激活时间"
          align="center"
          :show-overflow-tooltip="isPc"
        >
          <template slot-scope="scope">
            <span>{{ scope.row.activateTime | formatDate }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-if="formThead.createTime"
          prop="createTime"
          label="创建时间"
          align="center"
          :show-overflow-tooltip="isPc"
        >
          <template slot-scope="scope">
            <span>{{ scope.row.createTime | formatDate }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="280" fixed="right">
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
                  v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:oneCharge'))"
                  @click.native="showonPriceType(scope.row)"
                >
                  配置计费
                </el-dropdown-item>
                <el-dropdown-item
                  v-if="Number(scope.row.operationState) === 0 && btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:operationDevice'))"
                  @click.native="onOperationDevice(scope.row.id, 1)"
                >
                  停用设备
                </el-dropdown-item>
                <el-dropdown-item
                  v-if="Number(scope.row.operationState) === 1 && btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:operationDevice'))"
                  @click.native="onOperationDevice(scope.row.id, 0)"
                >
                  启用设备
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
                <el-dropdown-item @click.native="upDownRecord(scope.row)">
                  设备日志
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

      <!-- 单个设置收费方案 -->
      <el-dialog :visible.sync="showPriceType" title="设置收费方案" @close="showPriceType = false">
        <el-form
          ref="PriceType"
          :model="PriceType"
          label-position="left"
          label-width="100px"
          style="width: 600px; margin-left:50px;"
        >
          <el-form-item :label="'设备号'" prop="deviceCode">
            <el-input v-model="PriceType.deviceCode" clearable disabled />
          </el-form-item>
          <el-form-item :label="'产品名称'" prop="ruleId">
            <el-radio-group v-model="ruleId" :disabled="true" @change="ruleIdChange">
              <el-radio v-for="item in deviceRuleOptions" :key="'rule-'+item.value" :label="item.value">{{ item.label }}</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item v-if="ruleId === 1" label="收费类型" prop="deviceChagePattern">
            <el-radio-group v-model="deviceChagePattern" @change="changeChagePattern">
              <el-radio v-for="item in priceTypeOptions" :key="'pt-'+item.value" :label="item.value">{{ item.label }}</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item :label="'收费方案'" prop="devicePriceId">
            <el-select
              v-model="PriceType.devicePriceId"
              class="filter-item"
              placeholder="请选择收费方案"
              clearable
              style="width: 100%"
            >
              <el-option
                v-for="item in priceTypeList0"
                :key="item.id"
                :label="item.feeName"
                :value="item.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="onPriceType('PriceType')">确定</el-button>
            <el-button @click="showPriceType = false">取消</el-button>
          </el-form-item>
        </el-form>
      </el-dialog>

      <!-- 批量设置收费方案 -->
      <el-dialog :visible.sync="showPriceTypes" title="批量设置收费方案" @close="showPriceTypes = false">
        <el-form
          ref="PriceTypes"
          :model="PriceType"
          label-position="left"
          label-width="100px"
          style="width: 600px; margin-left:50px;"
        >
          <el-form-item :label="'设备号'" prop="deviceCodes">
            <el-input v-model="PriceTypes.deviceCodes" clearable disabled />
          </el-form-item>
          <el-form-item :label="'产品名称'" prop="ruleId">
            <el-radio-group v-model="ruleId" :disabled="true" @change="ruleIdChange">
              <el-radio v-for="item in deviceRuleOptions" :key="'rule-b-'+item.value" :label="item.value">{{ item.label }}</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item v-if="ruleId === 1" label="收费类型" prop="deviceChagePattern">
            <el-radio-group v-model="deviceChagePattern" @change="changeChagePattern">
              <el-radio v-for="item in priceTypeOptions" :key="'pt-b-'+item.value" :label="item.value">{{ item.label }}</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item :label="'收费方案'" prop="devicePriceId">
            <el-select
              v-model="PriceTypes.devicePriceId"
              class="filter-item"
              placeholder="请选择收费方案"
              clearable
              style="width: 100%"
            >
              <el-option
                v-for="item in priceTypeList0"
                :key="item.id"
                :label="item.feeName"
                :value="item.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="onPriceTypes('PriceTypes')">确定</el-button>
            <el-button @click="showPriceTypes = false">取消</el-button>
          </el-form-item>
        </el-form>
      </el-dialog>

      <!-- 分配设备 -->
      <allocation ref="allocation" @getLists="getLists" />

      <!-- 微信小程序二维码 -->
      <wx-code ref="wxCodes" />

      <!-- 批量设置功率 -->
      <batchPower ref="batchPower" />

      <!-- 同步二维码 -->
      <SyncQRCodeBox v-if="syncQRCodeBoxVisible" ref="SyncQRCodeBox" @syncQRCode="syncQRCode" />
    </div>
  </div>
</template>

<script>
import {
  getList,
  deleteDevice,
  addDevicePrice,
  batchAddDevicePrice,
  findDevicePriceByPriceType,
  syncDeviceStatus,
  operationDevice,
  setDeviceChargeModel,
  batchSetDeviceChargeModel,
  batchSetDeviceQr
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
import SyncQRCodeBox from './components/SyncQRCodeBox'
import DeviceTableActions from './components/DeviceTableActions.vue'
export default {
  name: 'DeviceList',
  components: {
    wxCode,
    deviceDetail,
    downExcel,
    allocation,
    deviceBind,
    deviceAdmin,
    editDeviceType,
    batchPower,
    SyncQRCodeBox,
    DeviceTableActions
  },
  filters: {
    // 格式化时间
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
        merchantId: '',
        allocationStatus: 1,
        page: 1,
        limit: 10,
        ruleId: getDefaultRuleIdNumber(),
        chargingStationIds: '',
        devicePurpose: 'DIRECT_CONNECTION'
      },
      cacheKey: 'deviceList',
      formThead: {
        ruleId: true,
        deviceCode: true,
        deviceTypeName: true,
        deviceSignal: true,
        deviceVersion: true,
        deviceSim: true,
        deviceImei: true,
        networkName: true,
        networkAddress: true,
        activateStatus: false,
        activateTime: false,
        createTime: false,
        deviceStatus: true,
        priceType: true,
        feeName: true,
        deviceName: true,
        adminId: false,
        deviceChargePattern: true
      },
      tags: [],
      // 分配设备
      merchantList: [],
      chargingStationList: [],
      showAllocation: false,
      allocation: {
        deviceId: '',
        networkDotId: '',
        merchantId: ''
      },
      ids: '',
      // 设置收费方案
      showPriceType: false,
      PriceType: {
        deviceCode: '',
        devicePriceId: '',
        ruleId: getDefaultRuleIdNumber()
      },
      priceTypeList0: [],
      // 批量设置收费方案
      showPriceTypes: false,
      PriceTypes: {
        deviceCodes: '',
        devicePriceId: '',
        ruleId: getDefaultRuleIdNumber()
      },
      deviceCodes: '',
      deviceChagePattern: 0,
      ruleId: getDefaultRuleIdNumber(),
      priceTypeDialog: '',
      deviceRuleOptions: [],
      priceTypeOptions: [],
      // 同步设备二维码
      syncQRCodeBoxVisible: false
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
    this.$dict.getDeviceRuleOptions().then(list => { this.deviceRuleOptions = list || [] })
    this.$dict.getPriceTypeOptions().then(list => {
      this.priceTypeOptions = (list || []).filter(i => [0, 1, 2].includes(Number(i.value)))
    })
    this.$dict.getSelectorOptions('device_status', { numeric: true }).then(list => {
      this.tags = (list || []).map(item => ({ id: item.value, title: item.label }))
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
    this.getMerchantList()
    this.getfindDevicePriceByPriceType()
  },
  methods: {
    hasDeviceMoreActions() {
      // 二维码、上下线记录无独立权限，始终进更多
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
    // 禁用/启用设备
    onOperationDevice(deviceId, operationState) {
      let str = ''
      if (parseInt(operationState) === 0) {
        str = '是否启用设备？'
      } else {
        str = '是否禁用设备'
      }
      this.$confirm(str, '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        const data = {
          deviceId,
          operationState
        }
        operationDevice(data).then(res => {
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
    // 单个选择表格数据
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
    // 设置表格一页数量
    handleSizeChange(val) {
      this.listQuery.limit = val
      this.getLists()
    },
    // 设置表格页数
    handleCurrentChange(val) {
      this.listQuery.page = val
      this.getLists()
    },
    // 搜索
    handleFilter() {
      this.listQuery.page = 1
      this.getLists()
    },
    // 获取表格数据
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
    // 删除操作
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
    // 清除表单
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
    // 上下线记录
    upDownRecord(item) {
      this.$router.push({
        name: 'upDownRecordList',
        query: {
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
    },
    getMerchantList() {
      getMerchant().then(res => {
        this.merchantList = (res && res.code === 200) ? (res.data || []) : []
      }).catch(() => {
        this.merchantList = []
      })
    },
    // 批量设置收费方案
    batchAddDevicePrice() {
      console.log(this.deviceCodes)
      if (this.deviceCodes === '' || this.deviceCodes == null || this.deviceCodes === undefined) {
        this.$message.error('请选择要设置收费方案的设备')
        return false
      }
      const deviceArray = this.deviceCodes.split(',')
      if (deviceArray.length > 30) {
        this.$message.error('单次下发最大支持30个设备')
        return false
      }
      this.showPriceTypes = true
      this.PriceTypes.devicePriceId = ''
      this.PriceTypes.deviceCodes = this.deviceCodes
      this.deviceChagePattern = 0
      this.ruleId = Number(this.activeName)
      this.getfindDevicePriceByPriceType()
      this.priceTypeDialog = 'batch'
    },
    // 批量设置收费方案
    onPriceTypes(formName) {
      if (this.PriceTypes.devicePriceId === '' || this.PriceTypes.devicePriceId == null) {
        this.$message.error('请选择要设置的收费方案')
        return false
      }
      const data = {
        deviceCodes: this.deviceCodes,
        devicePriceId: this.PriceTypes.devicePriceId,
        devicePriceType: this.deviceChagePattern,
        ruleId: this.ruleId
      }
      console.log(data)
      if (this.ruleId === 1) {
        batchAddDevicePrice(data).then(res => {
          if (res.code === 200) {
            this.showPriceTypes = false
            this.resetForm(formName)
            this.$message.success(res.msg)
            this.getLists()
          } else {
            this.$message.error(res.msg)
          }
        })
      } else if (this.ruleId === 2) {
        batchSetDeviceChargeModel(data).then(res => {
          if (res.code === 200) {
            this.showPriceTypes = false
            this.resetForm(formName)
            this.$message.success(res.msg)
            this.getLists()
          } else {
            this.$message.error(res.msg)
          }
        })
      }
    },
    // 显示收费方案
    showonPriceType(item) {
      this.PriceType.deviceCode = item.deviceCode
      const deviceChargePattern = item.priceType
      if (deviceChargePattern != null) {
        this.deviceChagePattern = deviceChargePattern
      }
      const devicePriceId = item.devicePriceId || ''
      this.PriceType.devicePriceId1 = devicePriceId
      this.PriceType.devicePriceId = ''
      this.ruleId = item.ruleId ?? 1
      this.showPriceType = true
      this.priceTypeDialog = 'one'
      this.getfindDevicePriceByPriceType()
    },
    // 设置收费方案
    onPriceType(formName) {
      if (this.PriceType.devicePriceId === '' || this.PriceType.devicePriceId == null) {
        this.$message.error('请选择要设置的收费方案')
        return false
      }
      const data = {
        deviceCode: this.PriceType.deviceCode,
        devicePriceId: this.PriceType.devicePriceId,
        devicePriceType: this.deviceChagePattern,
        ruleId: this.ruleId
      }
      if (this.ruleId === 1) {
        addDevicePrice(data).then(res => {
          if (res.code === 200) {
            this.showPriceType = false
            this.resetForm(formName)
            this.$message.success(res.msg)
            this.getLists()
          } else {
            this.$message.error(res.msg)
          }
        })
      } else if (this.ruleId === 2) {
        setDeviceChargeModel(data).then(res => {
          if (res.code === 200) {
            this.showPriceType = false
            this.resetForm(formName)
            this.$message.success(res.msg)
            this.getLists()
          } else {
            this.$message.error(res.msg)
          }
        })
      }
    },
    // 选择收费类型
    changeChagePattern(e) {
      console.log(e)
      this.deviceChagePattern = e
      this.getfindDevicePriceByPriceType()
      this.PriceType.devicePriceId = ''
      this.PriceType.devicePriceId1 = ''
    },
    ruleIdChange() {
      this.getfindDevicePriceByPriceType()
    },
    // 获取方案列表
    getfindDevicePriceByPriceType() {
      const ruleId = this.ruleId
      let deviceChagePattern = this.deviceChagePattern
      if (parseInt(deviceChagePattern) === 3) {
        deviceChagePattern = 2
      }
      if (this.ruleId === 2) {
        deviceChagePattern = 1
      }
      const data = {
        priceType: deviceChagePattern,
        ruleId: ruleId
      }
      findDevicePriceByPriceType(data).then(res => {
        if (res.code === 200) {
          this.priceTypeList0 = res.data || []
          console.log(this.priceTypeList0)
          this.PriceType.devicePriceId = this.PriceType.devicePriceId1
        }
      })
    },
    // 同步设备状态
    onSyncDeviceStatus() {
      if (this.deviceCodes === '' || this.deviceCodes == null || this.deviceCodes === undefined) {
        this.$message.error('请选择需要同步的设备')
        return false
      }
      const deviceArray = this.deviceCodes.split(',')
      if (deviceArray.length > 30) {
        this.$message.error('单次最大支持30个设备')
        return false
      }
      this.$confirm('这一操作将同步设备在线状态。你想继续吗?', '警告', {
        confirmButtonText: '是',
        cancelButtonText: '否',
        type: 'warning'
      }).then(() => {
        syncDeviceStatus(deviceArray).then(res => {
          if (res.code === 200) {
            this.$message.success(res.msg)
            this.getLists()
          } else {
            this.$message.error(res.msg)
          }
        })
      })
    },
    // 同步设备二维码
    handleBatchSyncQRCode() {
      if (this.deviceCodes === '' || this.deviceCodes == null || this.deviceCodes === undefined) {
        this.$message.error('请选择要设置同步的设备')
        return false
      }
      const deviceArray = this.deviceCodes.split(',')
      if (deviceArray.length > 30) {
        this.$message.error('单次下发最大支持30个设备')
        return false
      }
      this.syncQRCodeBoxVisible = true
      this.$nextTick(() => {
        this.$refs.SyncQRCodeBox.init(deviceArray)
      })
    },
    syncQRCode(data) {
      console.log('data：', data)
      batchSetDeviceQr(data).then(res => {
        if (res.code === 200) {
          this.$message.success(res.msg)
          this.$refs.SyncQRCodeBox.visible = false
          this.syncQRCodeBoxVisible = false
          this.getLists()
        } else {
          this.$message.error(res.msg)
        }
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

  /* 组件根节点：与按钮同高，避免多占一行高度 */
  .toolbar-actions > * {
    margin: 0 !important;
    display: inline-flex;
    align-items: center;
    height: 36px;
  }

  /*
   * 根因：全局 .filter-container .filter-item（index.scss）为 inline-block，优先级高于 .toolbar-actions > *，
   * 直接子级 el-button 未按 flex 子项对齐；height:100% 在父级无固定高度时无效，导致与组件内按钮不一致。
   */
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
