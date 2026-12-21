<template>
  <div>
    <el-button
      v-if="btnAuthen.permsVerifAuthention(':permission:role:add')"
      style="margin-right: 20px ;"
      type="primary"
      @click="onShowAdd"
    >新增角色</el-button>

    <el-drawer
      :visible.sync="showAdd"
      title="新增角色"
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
          label-width="100px"
          style="width: 100%;"
          :rules="rules"
        >
          <el-form-item :label="'角色名称'" prop="roleName">
            <el-input v-model="addData.roleName" placeholder="请输入角色名称" clearable />
          </el-form-item>
          <el-form-item :label="'角色类型'" prop="roleType">
            <el-radio-group v-model="addData.roleType">
              <el-radio
                v-for="opt in roleTypeRadioOptions"
                :key="'rt-' + opt.value"
                :label="opt.value"
                :disabled="opt.disabled"
              >{{ opt.label }}</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item :label="'数据权限'" prop="dataScope">
            <el-select
              v-model="addData.dataScope"
              class="filter-item"
              placeholder="请选择数据权限"
              clearable
              style="width: 100%"
            >
              <el-option v-for="item in dataScopeList" :key="item.id" :label="item.title" :value="item.id" />
            </el-select>
          </el-form-item>
          <el-form-item :label="'角色备注'" prop="roleRemark">
            <el-input v-model="addData.roleRemark" placeholder="请输入角色备注" clearable />
          </el-form-item>
          <el-form-item :label="'功能权限'">
            <el-input v-model="filterTextAdd" placeholder="输入关键字进行过滤" />
            <div style="margin: 20px 0;" />
            <el-tree
              ref="addTree"
              :data="treeData"
              :props="defaultProps"
              :filter-node-method="filterNode"
              show-checkbox
              node-key="id"
            >
              <span slot-scope="{ data }" class="menu-tree-node">
                <i :class="menuTypeIcon(data.menuType)" class="menu-tree-icon" />
                <span>{{ data.title }}</span>
                <span class="menu-tree-type">{{ menuTypeLabel(data.menuType) }}</span>
              </span>
            </el-tree>
          </el-form-item>
        </el-form>
      </div>
      <div class="drawer-footer">
        <el-button @click="showAdd = false">取消</el-button>
        <el-button type="primary" :loading="Loading" @click="onaddData('addData')">确定</el-button>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import {
  addRole,
  findMenuByRoleId
} from '@/api/permission/role.js'
import { getRoleTypeOptionsForAdd, preloadSysRoleTypeDict } from '@/utils/adminRoleTypeOptions.js'
import { MENU_TYPE, menuTypeLabel } from '@/views/permission/constants/menuType.js'
export default {
  data() {
    return {
      roleTypeRadioOptions: [],
      showAdd: false,
      addData: {
        roleName: '',
        roleRemark: '',
        menuIdArray: '',
        dataScope: '',
        roleType: ''
      },
      rules: {
        roleName: [{
          required: true,
          message: '请输入角色名称',
          trigger: 'blur'
        }],
        roleRemark: [{
          required: true,
          message: '请输入角色备注',
          trigger: 'blur'
        }],
        dataScope: [{
          required: true,
          message: '请选择数据权限',
          trigger: 'blur'
        }],
        menuIdArray: [{
          required: true,
          message: '请选择功能权限',
          trigger: 'change'
        }],
        roleType: [{
          required: true,
          message: '请选择角色类型',
          trigger: 'change'
        }]
      },
      defaultProps: {
        children: 'children',
        label: 'title'
      },
      filterTextAdd: '',
      treeData: [],
      ger_role_id: [],
      Loading: false,
      dataScopeList: []
    }
  },
  watch: {
    filterTextAdd(val) {
      this.$refs.addTree.filter(val)
    }
  },
  methods: {
    menuTypeLabel,
    menuTypeIcon(menuType) {
      const code = menuType == null ? MENU_TYPE.MENU : Number(menuType)
      if (code === MENU_TYPE.DIRECTORY) return 'el-icon-folder'
      if (code === MENU_TYPE.BUTTON) return 'el-icon-thumb'
      return 'el-icon-document'
    },
    async syncRoleTypeRadioOptions() {
      await preloadSysRoleTypeDict()
      this.roleTypeRadioOptions = getRoleTypeOptionsForAdd(this.$store.getters.adminUser)
    },
    loadDataScopeOptions() {
      this.$dict.getSysDataScopeFormOptions().then(list => {
        this.dataScopeList = (list || []).map(item => ({ id: item.value, title: item.label }))
      })
    },
    onShowAdd() {
      this.syncRoleTypeRadioOptions()
      this.loadDataScopeOptions()
      this.getFindMenuByRoleId(1)
      this.showAdd = true
    },
    onaddData(formName) {
      // if (this.addData.roleType === 1){
      // 	this.addData.dataScope = 1
      // } else {
      // 	this.addData.dataScope = 2
      // }
      const keys = [
        ...this.$refs.addTree.getCheckedKeys(),
        ...this.$refs.addTree.getHalfCheckedKeys()
      ]
      if (keys.length === 0) {
        this.$message.error('请选择功能权限')
        return false
      }
      const iDStr = keys.join(',')
      console.log(keys, iDStr)
      this.addData.menuIdArray = iDStr
      this.$refs[formName].validate(valid => {
        console.log(valid)
        if (valid) {
          console.log('通过')
          this.Loading = true
          addRole(this.addData).then(res => {
            this.Loading = false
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
    resetForm(formName) {
      this.$refs[formName].resetFields()
    },
    getFindMenuByRoleId(id) {
      const data = {
        roleId: id
      }
      findMenuByRoleId(data).then(res => {
        if (res.code === 200) {
          const menuList = res.data
          this.treeData = menuList
          console.log(this.treeData)
        }
      })
    },
    setCheckedKeys() {
      this.$refs.tree.setCheckedKeys(this.ger_role_id)
    },
    filterNode(value, data) {
      if (!value) return true
      return data.title.indexOf(value) !== -1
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
  margin-right: 14px;
  white-space: nowrap;
}
::v-deep .el-radio-group .el-radio__label {
  padding-left: 8px;
}
.menu-tree-node {
  display: inline-flex;
  align-items: center;
}
.menu-tree-icon {
  margin-right: 6px;
  color: #909399;
}
.menu-tree-type {
  margin-left: 8px;
  font-size: 12px;
  color: #c0c4cc;
}
</style>
