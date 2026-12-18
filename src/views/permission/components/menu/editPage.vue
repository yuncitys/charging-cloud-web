<template>
  <div class="menu-edit-page">
    <el-button
      v-if="btnAuthen.permsVerifAuthention(':permission:menu:edit')"
      type="primary"
      size="mini"
      @click="showDidlaoEditData()"
    >编辑</el-button>

    <el-drawer
      v-if="showEdit"
      title="编辑菜单"
      :visible.sync="showEdit"
      :append-to-body="true"
      :destroy-on-close="true"
      :wrapper-closable="false"
      :close-on-press-escape="!saving"
      :before-close="handleBeforeClose"
      direction="rtl"
      size="560px"
      custom-class="menu-form-drawer"
      @close="onDialogClose"
    >
      <div class="menu-drawer-body">
        <div class="menu-form-card">
          <el-form
            ref="editData"
            :model="editData"
            label-position="left"
            label-width="92px"
            :rules="rules"
          >
            <el-form-item label="菜单类型" prop="menuType">
              <el-radio-group v-model="editData.menuType" @change="onMenuTypeChange">
                <el-radio v-for="opt in MENU_TYPE_OPTIONS" :key="'emt-' + opt.value" :label="opt.value">{{ opt.label }}</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="所属模块" prop="moduleCode">
              <el-select v-model="editData.moduleCode" placeholder="请选择所属模块" style="width: 100%;">
                <el-option v-for="opt in moduleOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="菜单名称" prop="title">
              <el-input v-model="editData.title" placeholder="请输入菜单名称" clearable />
            </el-form-item>
            <el-form-item v-if="showHref" label="资源路径" prop="href">
              <el-input v-model="editData.href" :placeholder="hrefPlaceholder" clearable />
            </el-form-item>
            <el-form-item v-if="showPerms" label="权限标识" prop="perms">
              <el-input v-model="editData.perms" :placeholder="permsPlaceholder" clearable />
            </el-form-item>
            <el-form-item label="排序" prop="sorting">
              <el-input v-model="editData.sorting" placeholder="请输入排序" clearable type="number" />
            </el-form-item>
            <el-form-item v-if="isMenu" label="路由组件" prop="routeComponent">
              <el-input
                v-model="editData.routeComponent"
                placeholder="选填：相对 src/views 的组件路径（不带 .vue），如 netWorkDot/netWorkDotList"
                clearable
              />
            </el-form-item>
            <el-form-item v-if="isMenu" label="路由 Meta" prop="routeMeta">
              <el-input v-model="editData.routeMeta" placeholder="选填：JSON 对象，如 {&quot;ruleId&quot;:&quot;1&quot;}" clearable />
            </el-form-item>
            <template v-if="isMenu">
              <el-form-item label="小程序页面" prop="appPage">
                <el-input v-model="editData.appPage" placeholder="选填：商户端页面路径，如 /admin/pages/adminFinanceOverview/adminFinanceOverview" clearable />
              </el-form-item>
              <el-form-item label="小程序分组" prop="appGroup">
                <el-input v-model="editData.appGroup" placeholder="选填：如 财务 / 平台开票 / 用户开票" clearable />
              </el-form-item>
              <el-form-item label="小程序图标" prop="appIcon">
                <el-input v-model="editData.appIcon" placeholder="选填：uview 图标名，如 rmb-circle" clearable />
              </el-form-item>
              <el-form-item label="小程序排序" prop="appSort">
                <el-input v-model="editData.appSort" placeholder="选填：数字，越小越靠前" clearable type="number" />
              </el-form-item>
              <el-form-item label="小程序说明" prop="appDesc">
                <el-input v-model="editData.appDesc" placeholder="选填：菜单副标题/说明" clearable />
              </el-form-item>
              <el-form-item label="额外按钮权限" prop="appPerm">
                <el-input v-model="editData.appPerm" placeholder="选填：显示该菜单还需要的按钮权限码，如 :sys:withdrawCashRecord:gotoWithdrawCash" clearable />
              </el-form-item>
            </template>
            <el-form-item v-if="showIcon" label="图标" prop="icon">
              <menu-icon-picker v-model="editData.icon" />
            </el-form-item>
          </el-form>
        </div>
      </div>
      <div class="menu-drawer-footer">
        <el-button :disabled="saving" @click="showEdit = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onEditData('editData')">确定</el-button>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import { updateMenu } from '@/api/permission/menu.js'
import {
  MENU_TYPE,
  MENU_TYPE_OPTIONS
} from '@/views/permission/constants/menuType.js'
import MenuIconPicker from './MenuIconPicker.vue'
import { emptyAppMeta, parseAppMeta, mergeAppMeta } from './appMeta.js'

export default {
  name: 'MenuEditDrawer',
  components: { MenuIconPicker },
  props: {
    row_data: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    return {
      MENU_TYPE_OPTIONS,
      showEdit: false,
      saving: false,
      moduleOptions: [
        { value: 'core', label: '基础平台' },
        { value: 'bike', label: '电动单车' },
        { value: 'car', label: '新能源汽车' }
      ],
      editData: {
        id: '',
        parentId: '',
        menuType: MENU_TYPE.MENU,
        moduleCode: 'core',
        title: '',
        href: '',
        perms: '',
        sorting: '',
        icon: '',
        routeComponent: '',
        routeMeta: '',
        ...emptyAppMeta()
      }
    }
  },
  computed: {
    isDirectory() {
      return Number(this.editData.menuType) === MENU_TYPE.DIRECTORY
    },
    isMenu() {
      return Number(this.editData.menuType) === MENU_TYPE.MENU
    },
    isButton() {
      return Number(this.editData.menuType) === MENU_TYPE.BUTTON
    },
    showHref() {
      return this.isMenu || this.isButton
    },
    showPerms() {
      return true
    },
    showIcon() {
      return !this.isButton
    },
    hrefPlaceholder() {
      return this.isButton ? '可选，API 路径如 /sys/menu/addMenu' : '请输入前端路由路径，如 /permission/menu'
    },
    permsPlaceholder() {
      return this.isButton ? '如 :permission:menu:add' : '请输入权限标识'
    },
    rules() {
      const rules = {
        menuType: [{ required: true, message: '请选择菜单类型', trigger: 'change' }],
        moduleCode: [{ required: true, message: '请选择所属模块', trigger: 'change' }],
        title: [{ required: true, message: '请输入菜单名称', trigger: 'blur' }],
        sorting: [{ required: true, message: '请输入排序', trigger: 'blur' }]
      }
      if (this.isMenu) {
        rules.href = [{ required: true, message: '页面菜单必须填写资源路径', trigger: 'blur' }]
        rules.perms = [{ required: true, message: '页面菜单必须填写权限标识', trigger: 'blur' }]
        rules.routeMeta = [{ validator: this.validateRouteMeta, trigger: 'blur' }]
      } else if (this.isButton) {
        rules.perms = [{ required: true, message: '按钮必须填写权限标识', trigger: 'blur' }]
      }
      return rules
    }
  },
  methods: {
    validateRouteMeta(rule, value, callback) {
      if (!value || !String(value).trim()) {
        callback()
        return
      }
      try {
        const parsed = JSON.parse(value)
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          callback()
        } else {
          callback(new Error('路由 Meta 必须是 JSON 对象，如 {"ruleId":"1"}'))
        }
      } catch (e) {
        callback(new Error('路由 Meta 必须是合法 JSON，如 {"ruleId":"1"}'))
      }
    },
    showDidlaoEditData() {
      const item = this.row_data || {}
      this.editData = {
        id: item.id,
        parentId: item.parentId,
        menuType: item.menuType == null ? MENU_TYPE.MENU : Number(item.menuType),
        moduleCode: item.moduleCode || 'core',
        title: item.title,
        href: item.href || '',
        perms: item.perms || '',
        sorting: item.sorting,
        icon: item.icon || '',
        routeComponent: item.routeComponent || '',
        routeMeta: item.routeMeta || '',
        ...parseAppMeta(item.routeMeta)
      }
      this.showEdit = true
    },
    onMenuTypeChange() {
      if (this.isButton) {
        this.editData.icon = ''
      }
      if (this.isDirectory) {
        this.editData.href = ''
      }
      if (!this.isMenu) {
        this.editData.routeComponent = ''
        this.editData.routeMeta = ''
        Object.assign(this.editData, emptyAppMeta())
      }
      this.$nextTick(() => {
        if (this.$refs.editData) {
          this.$refs.editData.clearValidate()
        }
      })
    },
    handleBeforeClose(done) {
      if (this.saving) {
        return
      }
      done()
    },
    onDialogClose() {
      this.showEdit = false
      if (this.$refs.editData) {
        this.$refs.editData.clearValidate()
      }
    },
    onEditData(formName) {
      if (this.saving) {
        return
      }
      this.$refs[formName].validate(valid => {
        if (!valid) {
          return false
        }
        const payload = Object.assign({}, this.editData)
        payload.routeMeta = this.isMenu ? mergeAppMeta(payload.routeMeta, payload) : ''
        delete payload.appPage
        delete payload.appGroup
        delete payload.appIcon
        delete payload.appSort
        delete payload.appDesc
        delete payload.appPerm
        if (this.isDirectory) {
          payload.href = payload.href || ''
        }
        if (this.isButton) {
          payload.icon = ''
        }
        this.saving = true
        updateMenu(payload).then(res => {
          if (Number(res.code) === 200) {
            this.showEdit = false
            this.$message.success(res.msg)
            this.$emit('getLists')
          } else {
            this.$message.error(res.msg)
          }
        }).catch(err => {
          this.$message.error((err && err.message) || '保存失败，请稍后重试')
        }).finally(() => {
          this.saving = false
        })
      })
    }
  }
}
</script>

<style scoped>
.menu-edit-page {
  display: inline-flex;
  align-items: center;
}

.menu-drawer-body {
  box-sizing: border-box;
  min-height: 100%;
  padding: 16px 16px 76px;
  background: #f7f9fc;
}

.menu-form-card {
  padding: 16px 20px 4px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 21, 41, 0.05);
}

.menu-form-card ::v-deep .el-form-item {
  margin-bottom: 16px;
}

.menu-drawer-footer {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 20px;
  background: #fff;
  border-top: 1px solid #ebeef5;
  box-shadow: 0 -1px 6px rgba(0, 21, 41, 0.04);
}
</style>
