<template>
  <div class="app-container">
    <el-alert
      class="page-alert"
      type="info"
      :closable="false"
      show-icon
      title="渠道登录授权"
      description="开票前要先在这里登记开票账号，并用短信验证码登录一次（部分渠道还需要人脸验证）。登录一次 1 小时内有效，过期需要重新登录。"
    />

    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item label="企业税号">
          <el-input
            v-model.trim="query.taxNumber"
            style="width: 260px"
            placeholder="企业税号（必填，与商户开票档案一致）"
            clearable
            @keyup.enter.native="handleFilter"
            @clear="handleFilter"
          />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':invoiceLoginConfig:save')" type="primary" icon="el-icon-plus" @click="openForm()">新增开票员账号</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':invoiceLoginConfig:refresh')" icon="el-icon-refresh" @click="handleRefresh">刷新渠道登录</el-button>
          <el-button
            v-if="btnAuthen.permsVerifAuthention(':invoiceLoginConfig:queryFaceRecognitionCode') && btnAuthen.permsVerifAuthention(':invoiceLoginConfig:queryFaceRecognitionResult')"
            icon="el-icon-camera"
            @click="handleFace"
          >人脸验证</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-alert
      v-if="channelHint"
      class="page-alert"
      :type="channelHint.type"
      :closable="false"
      show-icon
      :title="channelHint.title"
      :description="channelHint.description + loginStateText()"
    />

    <el-alert
      v-if="expiringCount > 0"
      class="page-alert"
      type="warning"
      :closable="false"
      show-icon
      :title="'有 ' + expiringCount + ' 个渠道授权将在 7 天内到期或已过期'"
      description="到期后开票会失败，请尽快在该账号上重新登录渠道，或在「授权有效期」里更新到期时间。"
    />

    <el-table v-loading="listLoading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%;">
      <el-table-column label="税号 / 登录账号" min-width="230">
        <template slot="header">
          税号 / 登录账号
          <el-tooltip effect="dark" placement="top" content="销方纳税人识别号，必须与「商户开票档案」里的销方税号一致，否则渠道侧无法登录。">
            <i class="el-icon-warning-outline hint-icon" />
          </el-tooltip>
        </template>
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.taxNumber || '-' }}</div>
          <div class="cell-sub">{{ scope.row.account || '-' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="姓名 / 手机号" min-width="170">
        <template slot-scope="scope">
          <div class="cell-normal">{{ scope.row.name || '-' }}</div>
          <div class="cell-sub">{{ scope.row.telephoneNumber || '-' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="身份 / 线路地区" min-width="190">
        <template slot="header">
          身份 / 线路地区
          <el-tooltip effect="dark" placement="top" content="开票员用于开票，财务负责人/法定代表人用于企业授权；线路标识（1/2/3）按渠道要求填写，地区编码为省份全拼（如 fujian）。">
            <i class="el-icon-warning-outline hint-icon" />
          </el-tooltip>
        </template>
        <template slot-scope="scope">
          <div class="cell-normal">{{ roleText(scope.row.roleType) }}</div>
          <div class="cell-meta">
            <span class="cell-meta__item"><em>线路</em>{{ scope.row.channelFlag || '-' }}</span>
            <span class="cell-meta__item"><em>地区</em>{{ scope.row.regionCode || '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="授权有效期" width="180">
        <template slot="header">
          授权有效期
          <el-tooltip effect="dark" placement="top" content="渠道授权的到期时间，到期前 7 天系统会给平台运营发站内信；不填则不做提醒。">
            <i class="el-icon-warning-outline hint-icon" />
          </el-tooltip>
        </template>
        <template slot-scope="scope">
          <span v-if="!scope.row.authExpireTime" class="cell-sub">未登记</span>
          <span v-else class="cell-normal">
            {{ formatDateTime(scope.row.authExpireTime) }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90" align="center">
        <template slot-scope="scope">
          <span class="cell-normal">
            {{ scope.row.status === '0' ? '启用' : '停用' }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="250" align="right" fixed="right">
        <template slot-scope="scope">
          <div class="op-actions">
            <el-button v-if="btnAuthen.permsVerifAuthention(':invoiceLoginConfig:update')" type="primary" size="mini" @click="openForm(scope.row)">编辑</el-button>
            <el-button
              v-if="btnAuthen.permsVerifAuthention(':invoiceLoginConfig:getVerificationCode') && btnAuthen.permsVerifAuthention(':invoiceLoginConfig:validateLogin')"
              size="mini"
              @click="handleLogin(scope.row)"
            >短信登录</el-button>
            <el-button v-if="btnAuthen.permsVerifAuthention(':invoiceLoginConfig:delete')" type="danger" size="mini" @click="handleDelete(scope.row)">删除</el-button>
          </div>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-document" />
          <p>暂无开票员账号</p>
        </div>
      </template>
    </el-table>

    <div class="pagination-container">
      <el-pagination
        :current-page="query.page"
        :page-sizes="[10,20,30,50]"
        :page-size="query.limit"
        :total="total"
        background
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <el-drawer :title="form.id ? '编辑开票员账号' : '新增开票员账号'" :visible.sync="drawerVisible" direction="rtl" size="46%" append-to-body>
      <div style="padding: 0 24px;">
        <el-form ref="form" :model="form" :rules="rules" label-width="120px" size="small">
          <el-form-item label="企业税号" prop="taxNumber">
            <template slot="label">
              企业税号
              <el-tooltip effect="dark" placement="top" content="必须与商户开票档案的销方税号一致，保存时会校验。">
                <i class="el-icon-warning-outline hint-icon" />
              </el-tooltip>
            </template>
            <el-input v-model="form.taxNumber" placeholder="须与商户开票档案的销方税号一致" />
          </el-form-item>
          <el-form-item label="登录账号" prop="account">
            <el-input v-model="form.account" placeholder="渠道侧登录账号（手机号或账号）" />
          </el-form-item>
          <el-form-item label="手机号">
            <el-input v-model="form.telephoneNumber" />
          </el-form-item>
          <el-form-item label="姓名">
            <el-input v-model="form.name" />
          </el-form-item>
          <el-form-item label="登录密码">
            <template slot="label">
              登录密码
              <el-tooltip effect="dark" placement="top" content="渠道侧（票通/数电）该账号的密码，提交后会 3DES 加密传给渠道，平台不保存明文。">
                <i class="el-icon-warning-outline hint-icon" />
              </el-tooltip>
            </template>
            <el-input v-model="form.password" placeholder="渠道侧密码（3DES 加密后提交）" />
          </el-form-item>
          <el-form-item label="身份">
            <el-select v-model="form.roleType" style="width: 100%" placeholder="开票员 / 财务负责人等">
              <el-option v-for="item in roleOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="线路标识">
            <el-input v-model="form.channelFlag" placeholder="1/2/3" />
          </el-form-item>
          <el-form-item label="地区编码">
            <el-input v-model="form.regionCode" placeholder="省份全拼，如 fujian" />
          </el-form-item>
          <el-form-item label="授权有效期">
            <template slot="label">
              授权有效期
              <el-tooltip effect="dark" placement="top" content="渠道侧授权的到期时间；到期前 7 天会给平台运营发站内信提醒。不确定可不填。">
                <i class="el-icon-warning-outline hint-icon" />
              </el-tooltip>
            </template>
            <el-date-picker v-model="form.authExpireTime" type="datetime" value-format="yyyy-MM-dd HH:mm:ss" placeholder="选择到期时间（可不填）" style="width: 100%;" />
          </el-form-item>
          <el-form-item label="状态">
            <el-radio-group v-model="form.status">
              <el-radio label="0">启用</el-radio>
              <el-radio label="1">停用</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-form>
        <div style="text-align: right; margin-top: 20px;">
          <el-button @click="drawerVisible = false">取消</el-button>
          <el-button
            v-if="form.id ? btnAuthen.permsVerifAuthention(':invoiceLoginConfig:update') : btnAuthen.permsVerifAuthention(':invoiceLoginConfig:save')"
            type="primary"
            @click="handleSave"
          >保存</el-button>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import { page as getPage, save, update, del, getVerificationCode, validateLogin, refresh, faceCode, faceResult, channelByTaxNumber, isLogin } from '@/api/merchant/invoiceLoginConfig'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'invoiceLoginConfig',
  data() {
    return {
      listLoading: false,
      list: [],
      total: 0,
      query: { page: 1, limit: 10, taxNumber: '' },
      drawerVisible: false,
      channelHint: null,
      loginState: null,
      form: {},
      rules: {
        taxNumber: [{ required: true, message: '请输入企业税号', trigger: 'blur' }],
        account: [{ required: true, message: '请输入登录账号', trigger: 'blur' }]
      },
      roleOptions: [
        { label: '财务负责人', value: '1' },
        { label: '法定代表人', value: '2' },
        { label: '办税人', value: '3' },
        { label: '购票员', value: '4' },
        { label: '普通管理员', value: '5' },
        { label: '开票员', value: '7' }
      ]
    }
  },
  computed: {
    /** 7 天内到期或已过期的授权数量 */
    expiringCount() {
      const now = Date.now()
      const week = now + 7 * 24 * 60 * 60 * 1000
      return (this.list || []).filter(row => {
        if (!row.authExpireTime) return false
        const t = new Date(String(row.authExpireTime).replace(/-/g, '/')).getTime()
        return !isNaN(t) && t <= week
      }).length
    }
  },
  created() {
    // 支持从商户开票档案页带税号跳转
    if (this.$route && this.$route.query && this.$route.query.taxNumber) {
      this.query.taxNumber = this.$route.query.taxNumber
      this.getList()
    }
  },
  methods: {
    expireTagType(value) {
      const t = new Date(String(value).replace(/-/g, '/')).getTime()
      if (isNaN(t)) return 'info'
      if (t < Date.now()) return 'danger'
      if (t <= Date.now() + 7 * 24 * 60 * 60 * 1000) return 'warning'
      return 'success'
    },
    formatDateTime(value) {
      return value ? String(value).slice(0, 16) : ''
    },
    getList() {
      if (!this.query.taxNumber) {
        this.channelHint = null
        this.$message.warning('请先输入企业税号')
        return
      }
      this.loadChannelHint()
      this.refreshLoginState()
      this.listLoading = true
      getPage(this.query).then(res => {
        this.list = (res && res.data) || []
        this.total = (res && res.count) || 0
      }).finally(() => { this.listLoading = false })
    },
    handleFilter() {
      this.query.page = 1
      this.getList()
    },
    resetFilter() {
      this.query.taxNumber = ''
      this.query.page = 1
      this.list = []
      this.total = 0
      this.channelHint = null
      this.loginState = null
    },
    /** 渠道登录状态（当前登录商户是否已用渠道账号登录，1 小时有效） */
    refreshLoginState() {
      isLogin().then(res => {
        this.loginState = !!(res && res.data)
      }).catch(() => {
        this.loginState = null
      })
    },
    loginStateText() {
      if (this.loginState === null) return ''
      return this.loginState ? ' 当前渠道登录状态：已登录。' : ' 当前渠道登录状态：未登录，开票前需要先登录。'
    },
    /** 展示该税号对应的开票渠道，避免运营加错账号 */
    loadChannelHint() {
      const taxNumber = (this.query.taxNumber || '').trim().toUpperCase()
      if (!taxNumber) {
        this.channelHint = null
        return
      }
      channelByTaxNumber(taxNumber).then(res => {
        if (!res || res.code !== 200) {
          // 接口异常时不要误导成「没有档案」
          this.channelHint = null
          return
        }
        if ((this.query.taxNumber || '').trim().toUpperCase() !== taxNumber) {
          // 连续输入/连续查询时丢弃过期响应
          return
        }
        const d = res.data || {}
        if (!d.found) {
          this.channelHint = {
            type: 'warning',
            title: '该税号还没有开票档案',
            description: '请先到「发票管理 → 商户开票档案」为这个商户建档并审核通过，再来登记开票账号。'
          }
          return
        }
        const provider = { 1: '诺诺', 2: '旺企税控', 3: '旺企数电', 4: '票通' }[d.providerType] || '未知渠道'
        const authMode = Number(d.authMode) === 2 ? '需要企业授权（登录/人脸）' : '凭据直连（直接用平台凭据开票）'
        const channelDisabled = Number(d.channelStatus) !== 0
        const profileInactive = Number(d.profileStatus) !== 2
        this.channelHint = {
          type: channelDisabled || profileInactive ? 'warning' : 'success',
          title: '该税号对应渠道：' + (d.channelName || '未绑定渠道') + ' · ' + provider,
          description: '授权方式：' + authMode +
            '。新增的账号会自动使用该渠道登录，不需要单独选渠道。' +
            (profileInactive ? ' 注意：该商户开票档案当前未生效，即使登录成功也不能开票。' : '') +
            (channelDisabled ? ' 注意：该渠道已停用，登录会失败，请先到「开票渠道配置」启用。' : '')
        }
      }).catch(() => { this.channelHint = null })
    },
    handleSizeChange(size) {
      this.query.limit = size
      this.getList()
    },
    handleCurrentChange(page) {
      this.query.page = page
      this.getList()
    },
    openForm(row) {
      this.channelHint = null
      if (row) {
        this.form = Object.assign({}, row)
      } else {
        this.form = { taxNumber: this.query.taxNumber, status: '0', roleType: '7' }
      }
      if (this.form.taxNumber) {
        this.query.taxNumber = this.form.taxNumber
        this.loadChannelHint()
      }
      this.drawerVisible = true
    },
    handleSave() {
      this.$refs.form.validate(valid => {
        if (!valid) return
        const action = this.form.id ? update : save
        const payload = Object.assign({}, this.form)
        if (payload.id && !payload.authExpireTime) {
          // 清空日期后显式告诉后端清空（后端 updateById 会忽略 null）
          payload.clearAuthExpire = true
        }
        action(payload).then(res => {
          this.$message.success(res.msg || '保存成功')
          this.drawerVisible = false
          this.getList()
        })
      })
    },
    handleDelete(row) {
      this.$confirm('确认删除该开票员账号？删除后渠道登录需重新配置', '提示', { type: 'warning' }).then(() => {
        del(row.id).then(res => {
          this.$message.success(res.msg || '删除成功')
          this.getList()
        })
      }).catch(() => {})
    },
    /** 短信登录：获取验证码 → 输入验证码 → 登录 */
    handleLogin(row) {
      getVerificationCode(row.account).then(() => {
        this.$prompt('请输入收到的短信验证码', '短信登录 · ' + row.account, {
          inputPlaceholder: '6 位验证码',
          inputValidator: value => (value ? true : '验证码不能为空')
        }).then(({ value }) => {
          validateLogin(row.account, value).then(res => {
            this.$message.success(res.msg || '登录成功')
            this.refreshLoginState()
          })
        }).catch(() => {})
      })
    },
    handleRefresh() {
      refresh().then(() => this.$message.success('已刷新渠道登录状态'))
    },
    /** 人脸验证：获取二维码 → 轮询结果 */
    handleFace() {
      faceCode(1).then(res => {
        const code = res && res.data
        if (!code) {
          this.$message.error('获取人脸识别二维码失败')
          return
        }
        this.$alert(`<div style="text-align:center"><img src="${code}" style="width:220px"/></div>`, '请使用渠道 App 扫码完成人脸验证', {
          dangerouslyUseHTMLString: true,
          confirmButtonText: '我已完成，刷新结果'
        }).then(() => {
          faceResult().then(r => this.$message.success(r.data ? '人脸验证通过' : '尚未通过，请重试'))
        }).catch(() => {})
      })
    },
    roleText(value) {
      const hit = this.roleOptions.find(r => String(r.value) === String(value))
      return hit ? hit.label : (value || '-')
    }
  }
}
</script>

<style scoped>
.page-alert {
  margin-bottom: 16px;
}

.hint-icon {
  color: #909399;
  font-size: 15px;
  cursor: help;
  vertical-align: middle;
}
</style>
