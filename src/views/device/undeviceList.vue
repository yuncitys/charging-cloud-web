<template>
  <div class="app-container">
    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent="handleFilter">
        <el-form-item label="设备号">
          <el-input v-model.trim="listQuery.deviceCode" style="width: 160px" placeholder="请输入设备号" clearable @keyup.enter.native="handleFilter" @clear="handleFilter" />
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
          <addPage :list-rule-id="listRuleIdForChild" :sync-rule-id-from-list="true" @getLists="getLists" />
          <el-button
            v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:batchPutDevice'))"
            type="primary"
            @click="onbatchDevicePutState"
          >批量入库</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:batchSetPower'))"
            type="primary"
            @click="onBatchSetPower"
          >批量设置设备参数</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:allCharge'))"
            type="primary"
            @click="batchAddDevicePrice"
          >批量设置收费标准</el-button>
          <el-button
            type="primary"
            :loading="downloadLoading"
            icon="el-icon-download"
            @click="handleDownload"
          >模板下载</el-button>
          <batchAddDevice :list-rule-id="listRuleIdForChild" @getLists="getLists" />
          <device-config :list-rule-id="listRuleIdForChild" :sync-rule-id-from-list="true" @getLists="getLists" />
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
              <device-detail :row_data="scope.row" />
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
                  v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:oneDelete'))"
                  @click.native="del(scope.row.id)"
                >
                  删除设备
                </el-dropdown-item>
                <el-dropdown-item
                  v-if="btnAuthen.permsVerifAuthention(rulePerm(':device:deviceList:oneCharge'))"
                  @click.native="showonPriceType(scope.row)"
                >
                  配置计费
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

      <!-- 单个设置收费方案 -->
      <el-dialog
        :visible.sync="showPriceType"
        title="设置收费方案"
        :append-to-body="true"
        @close="showPriceType = false"
      >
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
          <el-form-item :label="'归属系列'" prop="ruleId">
            <el-radio-group v-model="ruleId" :disabled="true" @change="ruleIdChange">
              <el-radio v-for="item in deviceRuleOptions" :key="'rule-'+item.value" :label="item.value">{{ item.label }}</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item v-if="ruleId === 1" label="收费类型" prop="deviceChagePattern">
            <el-radio-group v-model="deviceChagePattern" @change="changeChagePattern">
              <el-radio v-for="item in priceTypeOptions" :key="'pt-'+item.value" :label="item.value">{{ item.label }}</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item :label="'计费标准'" prop="devicePriceId">
            <el-select
              v-model="PriceType.devicePriceId"
              class="filter-item"
              placeholder="请选择计费标准"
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
      <el-dialog
        :visible.sync="showPriceTypes"
        title="批量设置收费方案"
        :append-to-body="true"
        @close="showPriceTypes = false"
      >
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
          <el-form-item :label="'归属系列'" prop="ruleId">
            <el-radio-group v-model="ruleId" :disabled="true" @change="ruleIdChange">
              <el-radio v-for="item in deviceRuleOptions" :key="'rule-b-'+item.value" :label="item.value">{{ item.label }}</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item v-if="ruleId === 1" label="计费类型" prop="deviceChagePattern">
            <el-radio-group v-model="deviceChagePattern" @change="changeChagePattern">
              <el-radio v-for="item in priceTypeOptions" :key="'pt-b-'+item.value" :label="item.value">{{ item.label }}</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item :label="'计费标准'" prop="devicePriceId">
            <el-select
              v-model="PriceTypes.devicePriceId"
              class="filter-item"
              placeholder="请选择计费标准"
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
  deleteDevice,
  addDevicePrice,
  batchAddDevicePrice,
  findDevicePriceByPriceType,
  batchDevicePutState,
  setDeviceChargeModel,
  batchSetDeviceChargeModel
} from '@/api/device/deviceList.js'
import { getMerchant } from '@/api/merchant/merchant'

import {
  parseTime
} from '@/utils/index'
import { getRuleIdTabs, getDefaultRuleIdTabName, getDefaultRuleIdNumber } from '@/utils/ruleIdTabs'
import wxCode from './components/wxCode.vue'
import deviceDetail from './components/deviceDetail.vue'
import deviceConfig from './components/deviceConfig.vue'
import addPage from './components/addPage.vue'
import downExcel from './components/downExcel.vue'
import deviceBind from './components/deviceBind.vue'
import deviceAdmin from './components/deviceAdmin.vue'
import editDeviceType from './components/editDeviceType.vue'
import batchPower from './components/batchPower.vue'
import batchAddDevice from './components/batchAddDevice.vue'
import DeviceTableActions from './components/DeviceTableActions.vue'
export default {
  name: 'UndeviceList',
  components: {
    wxCode,
    deviceDetail,
    deviceConfig,
    addPage,
    downExcel,
    deviceBind,
    deviceAdmin,
    editDeviceType,
    batchPower,
    batchAddDevice,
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
        merchantId: '',
        allocationStatus: 0,
        page: 1,
        limit: 10,
        ruleId: getDefaultRuleIdNumber(),
        devicePurpose: 'DIRECT_CONNECTION'
      },
      cacheKey: 'undeviceList',
      formThead: {
        ruleId: true,
        deviceCode: true,
        deviceTypeName: true,
        deviceSignal: true,
        deviceVersion: true,
        deviceSim: false,
        deviceImei: false,
        activateStatus: false,
        activateTime: false,
        createTime: false,
        deviceStatus: true,
        priceType: true,
        feeName: true,
        adminId: false,
        deviceChargePattern: true
      },
      tags: [],
      // 分配设备
      merchantList: [],
      ids: '',
      priceTypeDialog: '',
      deviceChagePattern: 0,
      // 设置收费方案
      showPriceType: false,
      PriceType: {
        deviceCode: '',
        devicePriceId: ''
      },
      priceTypeList0: [],
      // 批量设置收费方案
      showPriceTypes: false,
      PriceTypes: {
        deviceCodes: '',
        devicePriceId: ''
      },
      deviceCodes: '',
      ruleId: getDefaultRuleIdNumber(),
      downloadLoading: false,
      deviceRuleOptions: [],
      priceTypeOptions: []
    }
  },
  computed: {
    ruleIdList() {
      return getRuleIdTabs()
    },
    exportKeys() {
      return Object.keys(this.formThead).filter(k => this.formThead[k] === true)
    },
    /** 与当前列表 Tab 一致，供新增/批量导入/生成设备弹窗默认 ruleId */
    listRuleIdForChild() {
      const n = Number(this.activeName)
      return Number.isFinite(n) ? n : getDefaultRuleIdNumber()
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

    getMerchant().then(res => {
      this.merchantList = (res && res.code === 200) ? (res.data || []) : []
    }).catch(() => {
      this.merchantList = []
    })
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
    this.getfindDevicePriceByPriceType()
  },
  methods: {
    hasDeviceMoreActions() {
      const auth = (p) => this.btnAuthen.permsVerifAuthention(p)
      return auth(this.rulePerm(':device:deviceList:oneDelete')) ||
          auth(this.rulePerm(':device:deviceList:oneCharge')) ||
          auth(this.rulePerm(':device:qr:binding')) ||
          auth(this.rulePerm(':device:deviceList:oneEdit'))
    },
    // 模板下载
    handleDownload() {
      import('@/vendor/Export2Excel').then(excel => {
        // const tHeader = ['设备编号', '设备IMEI', '设备名称', '设备功率', '二维码规则']
        const tHeader = ['设备编号', '设备IMEI', '设备功率', '二维码规则']
        const exampleRow = ['示例设备001', '860000000000001', '120', 'https://example.com/q/']
        const data = [exampleRow]
        excel.export_json_to_excel({
          header: tHeader,
          data,
          filename: '设备导入模板'
        })
        this.downloadLoading = false
      })
    },
    // 切换导航
    handleClick(tab, event) {
      this.listQuery.ruleId = tab.name
      this.listQuery.page = 1
      this.listQuery.limit = 10
      this.getLists()
    },
    // 批量入库
    onbatchDevicePutState() {
      console.log(this.ids)
      if (this.ids === '' || this.ids == null || this.ids === undefined) {
        this.$message.error('请选择要批量入库的设备')
        return false
      }
      const data = {
        pullStatus: 2,
        deviceId: this.ids
      }
      batchDevicePutState(data).then(res => {
        if (res.code === 200) {
          this.$message.success(res.msg)
          this.getLists()
        } else {
          this.$message.error(res.msg)
        }
      })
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
      this.getfindDevicePriceByPriceType()
      this.priceTypeDialog = 'one'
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
