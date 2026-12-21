<!--
*添加代理商
-->
<template>
  <div style="display: inline-block;">
    <el-button
      v-if="btnAuthen.permsVerifAuthention(':sys:admin:addAdminUser')"
      type="primary"
      style="margin-right: 20px ;"
      class="filter-item"
      @click="onShowAdd"
    >添加账号
    </el-button>
    <!-- 添加代理商-->
    <el-drawer
      :visible.sync="showAdd"
      title="添加账号"
      size="720px"
      direction="rtl"
      :wrapper-closable="false"
      append-to-body
      @close="showAdd = false"
      @opened="syncRoleTypeRadioOptions"
    >
      <div class="drawer-body">
        <el-form
          ref="addData"
          :model="addData"
          label-position="left"
          label-width="120px"
          style="width: 100%;"
          :rules="rules"
        >
          <el-form-item :label="'登录账号'" prop="adminName">
            <el-input v-model="addData.adminName" placeholder="请输入登录账号" clearable />
          </el-form-item>
          <el-form-item :label="'账号名称'" prop="adminFullname">
            <el-input v-model="addData.adminFullname" placeholder="请输入姓名" clearable />
          </el-form-item>
          <el-form-item :label="'手机号码'" prop="adminPhone">
            <el-input v-model="addData.adminPhone" placeholder="请输入手机号" clearable />
          </el-form-item>
          <el-form-item v-if="showTenantSelect" :label="'归属租户'" prop="tenantId">
            <el-select v-model="addData.tenantId" class="filter-item" placeholder="请选择归属租户" filterable clearable style="width: 100%;">
              <el-option v-for="item in tenantList" :key="item.operatorId || item.id" :label="item.name" :value="item.operatorId || item.id" />
            </el-select>
          </el-form-item>
          <el-form-item :label="'角色类型'" prop="roleType">
            <el-radio-group v-model="addData.roleType" @change="changeRoleType">
              <el-radio v-for="opt in roleTypeRadioOptions" :key="'rt-' + opt.value" :label="opt.value" :disabled="opt.disabled">{{ opt.label }}</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item v-if="addData.roleType !== 5" :label="'所属角色'" prop="roleId" style="width: 100%;">
            <el-select
              v-model="addData.roleId"
              class="filter-item"
              placeholder="请选择角色"
              clearable
              :disabled="showRole"
              style="width: 100%;"
              @keyup.enter.native="handleFilter"
            >
              <el-option v-for="item in roleList" :key="item.id" :label="item.roleName" :value="item.id" />
            </el-select>
          </el-form-item>
          <el-form-item v-else :label="'所属角色'">
            <span style="color: #909399; font-size: 12px;">按所选客户机构自动匹配专属角色</span>
          </el-form-item>
          <el-form-item v-if="addData.roleType != '' && addData.roleType != 1" :label="label" prop="selectedStations">
            <div class="station-select-box">
              <div class="search-bar">
                <el-input v-model="searchKey" placeholder="请输入关键字进行过滤" clearable />
                <el-button type="primary" @click="filterTree">搜索</el-button>
              </div>
              <el-tree
                ref="tree"
                :data="filteredData"
                :show-checkbox="addData.roleType !== 5"
                :highlight-current="addData.roleType === 5"
                node-key="id"
                :props="defaultProps"
                :default-expand-all="addData.roleType === 5"
                :filter-node-method="filterNode"
                @check-change="handleCheck"
                @node-click="handleNodeClick"
              />
            </div>
          </el-form-item>
        </el-form>
      </div>
      <div class="drawer-footer">
        <el-button @click="showAdd = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onaddData('addData')">确定</el-button>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import {
  addAdminUser
} from '@/api/agent/agentList.js'
import {
  getChargingOrganizationTree
} from '@/api/chargingCustomer/index.js'
import {
  findRoleAllList
} from '@/api/permission/role.js'
import {
  parseTime
} from '@/utils/index'
import {
  getChargeStationTreeByMerchant
} from '@/api/netWorkDot/netWorkDotList.js'
import {
  getMerchant
} from '@/api/merchant/merchant.js'
import {
  getOperator
} from '@/api/operator/operator.js'
import { getRoleTypeOptionsForAdd, preloadSysRoleTypeDict } from '@/utils/adminRoleTypeOptions.js'
export default {
  name: 'AgentAddpage',
  components: {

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
    const checkPhone = (rule, value, callback) => {
      if (!(/^(13[0-9]|14[01456879]|15[0-35-9]|16[2567]|17[0-8]|18[0-9]|19[0-35-9])\d{8}$/.test(value))) {
        callback(new Error('手机号码格式有误，请重填'))
        return false
      } else {
        callback()
      }
    }
    return {
      roleTypeRadioOptions: [],
      showAdd: false,
      saving: false,
      showRole: true,
      addData: {
        adminName: '',
        adminFullname: '',
        adminPhone: '',
        tenantId: '',
        roleId: '',
        roleType: '',
        orgId: null,
        dataIdList: []
      },
      rules: {
        adminName: [{
          required: true,
          message: '请输入登录账号',
          trigger: 'blur'
        }],
        adminFullname: [{
          required: true,
          message: '请输入姓名',
          trigger: 'blur'
        }],
        adminPhone: [{
          required: true,
          message: '请输入手机号',
          trigger: 'blur'
        }, {
          validator: checkPhone,
          trigger: 'blur'
        }],
        tenantId: [{
          validator: (rule, value, callback) => {
            if (this.showTenantSelect && !value) {
              callback(new Error('请选择归属租户'))
              return
            }
            callback()
          },
          trigger: 'change'
        }],
        roleId: [{
          validator: (rule, value, callback) => {
            if (this.addData.roleType !== 5 && !value) {
              callback(new Error('请选择角色'))
              return
            }
            callback()
          },
          trigger: 'change'
        }],
        roleType: [{
          required: true,
          message: '请选择角色类型',
          trigger: 'change'
        }]
      },
      roleList: [],
      tenantList: [],

      label: '',
      searchKey: '',
      defaultProps: {
        children: 'children',
        label: 'label'
      },
      filteredData: []
    }
  },
  computed: {
    // 仅平台管理员需要选择归属租户；其他角色默认用登录账号租户
    showTenantSelect() {
      const user = this.$store.getters.adminUser || {}
      return Number(user.roleType) === 1
    }
  },
  watch: {
    searchKey() {
      this.filterTree()
    }
  },
  mounted() {

  },
  created() {

  },
  methods: {
    async syncRoleTypeRadioOptions() {
      await preloadSysRoleTypeDict()
      this.roleTypeRadioOptions = getRoleTypeOptionsForAdd(this.$store.getters.adminUser)
    },
    filterNode(value, data) {
      console.log('value', value, 'data', data)
      if (!value) return true
      return data.label.includes(value)
    },
    filterTree() {
      this.$refs.tree.filter(this.searchKey)
    },
    handleCheck(data, checked) {
      const selected = this.$refs.tree.getCheckedKeys()
      console.log('handleCheck selected:', selected)
      this.addData.dataIdList = this.filterMerchantIds(selected)
    },
    handleNodeClick(data) {
      if (this.addData.roleType === 5 && data && data.id != null) {
        this.addData.orgId = Number(data.id)
      }
    },
    getCustomerOrgTree() {
      getChargingOrganizationTree({}).then(res => {
        if (res.code !== 200) return
        const groups = res.data || {}
        const list = groups['客户机构'] || []
        this.filteredData = list.map(o => ({
          id: String(o.id),
          label: o.name,
          type: 'customer'
        }))
      })
    },
    initTreeData(roleType) {
      switch (roleType) {
        case 2:
          this.label = '选择租户'
          this.getOperatorTree()
          break
        case 3:
          this.label = '选择商户'
          this.getMerchant()
          break
        case 4:
          this.label = '选择站点'
          this.getChargeStation()
          break
        case 5:
          this.label = '选择客户机构'
          this.addData.orgId = null
          this.getCustomerOrgTree()
          break
        default:
          break
      }
    },
    getChargeStation() {
      getChargeStationTreeByMerchant().then(res => {
        if (res.code !== 200) {
          return
        }
        const stations = res.data.map(merchant => ({
          id: `merchant-${merchant.id}`, // 商户ID加前缀，避免与充电站ID冲突
          label: merchant.name,
          type: 'merchant',
          // disabled: true,    // 可选：禁用商户节点选中
          // ...merchant,
          children: (merchant.chargingStationInfoVoList || []).map(station => ({
            ...station,
            id: String(station.id),
            label: station.networkName,
            type: 'station'
            // 如果有更深层级可以继续嵌套 children
          }))
        }))
        console.log('stations:', stations)
        this.filteredData = JSON.parse(JSON.stringify(stations))
      })
    },
    getMerchant() {
      getMerchant().then(res => {
        if (res.code !== 200) {
          return
        }
        const merchant = res.data.map(merchant => ({
          id: String(merchant.id),
          label: merchant.name,
          children: []
        }))
        console.log('merchant:', merchant)
        this.filteredData = JSON.parse(JSON.stringify(merchant))
      })
    },
    getOperatorTree() {
      getOperator().then(res => {
        if (res.code !== 200) {
          return
        }
        const operator = res.data.map(operator => ({
          id: String(operator.operatorId || operator.id),
          label: operator.name,
          children: []
        }))
        console.log('operator:', operator)
        this.filteredData = JSON.parse(JSON.stringify(operator))
      })
    },
    getTenantList() {
      getOperator().then(res => {
        let list = (res && res.code === 200) ? (res.data || []) : []
        // 仅平台管理员下拉展示；已登录租户若不在列表中补一条可读选项
        const tid = this.loginTenantId()
        if (this.showTenantSelect && tid && tid !== '0' &&
            !list.some(t => String(t.operatorId || t.id) === tid)) {
          list = [{ name: `当前租户（${tid}）`, operatorId: tid, id: tid }].concat(list)
        }
        this.tenantList = list
      }).catch(() => {
        this.tenantList = []
      })
    },
    // 过滤商户ID的通用方法
    filterMerchantIds(ids) {
      if (!Array.isArray(ids)) return []
      return ids.filter(id =>
        typeof id === 'number' ||
          (typeof id === 'string' && !id.startsWith('merchant'))
      )
    },
    changeRoleType(roleType) {
      console.log('changeRoleType:', roleType)
      this.showRole = false
      this.addData.roleType = roleType
      this.addData.roleId = ''
      this.addData.dataIdList = []
      this.addData.orgId = null
      if (roleType !== 5) {
        this.findRoleAllList(roleType)
      } else {
        this.roleList = []
      }
      this.initTreeData(roleType)
    },
    resetForm(formName) {
      this.$refs[formName].resetFields()
    },
    loginTenantId() {
      const user = this.$store.getters.adminUser || {}
      const tid = user.tenantId != null ? String(user.tenantId) : ''
      return tid
    },
    onShowAdd() {
      this.syncRoleTypeRadioOptions()
      this.showAdd = true
      this.getTenantList()
      // 归属租户：平台管理员自行选择；其他角色固定为当前登录账号租户
      const tid = this.loginTenantId()
      if (!this.showTenantSelect) {
        this.addData.tenantId = tid || ''
      } else if (tid && tid !== '0' && !this.addData.tenantId) {
        this.addData.tenantId = tid
      }
    },
    onaddData(formName) {
      const addData = JSON.parse(JSON.stringify(this.addData))
      if (!this.showTenantSelect) {
        addData.tenantId = this.loginTenantId() || addData.tenantId
      }
      if (addData.roleType === 5) {
        if (!addData.orgId) {
          this.$message.warning('请选择客户机构')
          return
        }
        addData.dataIdList = []
        addData.tenantId = addData.tenantId || ''
      }
      this.$refs[formName].validate(valid => {
        if (valid) {
          console.log('通过')
          addAdminUser(addData).then(res => {
            if (res.code === 200) {
              this.showAdd = false
              this.resetForm(formName)
              this.$message.success(res.msg)
              this.$emit('getLists')
            } else {
              this.$message.error(res.msg)
            }
          })
        } else {
          console.log('不通过')
          return false
        }
      })
    },
    findRoleAllList(roleType) {
      const data = {
        roleType: roleType
      }
      findRoleAllList(data).then(res => {
        if (res.code === 200) {
          this.roleList = res.data
        }
      })
    }
  }
}
</script>

<style scoped>
  .drawer-body {
    padding: 0 20px 70px;
    overflow-y: auto;
    height: calc(100vh - 120px);
  }
  .drawer-footer {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 12px 20px;
    text-align: right;
    border-top: 1px solid #ebeef5;
    background: #fff;
  }
  ::v-deep .el-radio-group {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
  }
  ::v-deep .el-radio-group .el-radio {
    margin-right: 16px;
    white-space: nowrap;
  }
 .station-select-box {
    border: 0.2px solid gray;
    padding: 10px;
    border-radius: 4px;
  }
  .search-bar {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 10px;
  }
  .search-bar .el-input {
    flex: 1;
  }
</style>
