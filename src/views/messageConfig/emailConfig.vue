<template>
  <div class="app-container message-config-page">
    <el-alert
      class="page-alert"
      type="info"
      :closable="false"
      show-icon
      title="邮箱通知配置"
      description="邮箱服务商配置独立存于 t_email_channel_config，支持多种邮箱类型（均走 SMTP），按优先级从小到大选用启用的配置；收件人独立存于 t_email_notify_recipient，支持指定多个邮箱。后台登录成功时向收件人发送提醒邮件，同一账号+IP 在合并窗口内只发一次。"
    />

    <el-card shadow="never" class="section-card">
      <div slot="header" class="section-header">
        <span class="section-title">邮箱服务商配置</span>
        <div>
          <el-button v-if="can(':message:email:edit')" size="small" type="primary" icon="el-icon-plus" @click="openConfigForm()">新增邮箱类型</el-button>
          <el-button size="small" icon="el-icon-refresh" @click="loadConfigs">刷新</el-button>
        </div>
      </div>

      <el-table v-loading="configLoading" :data="configList" fit highlight-current-row style="width: 100%;">
        <el-table-column label="邮箱类型 / 服务商" min-width="180">
          <template slot-scope="scope">
            <div>{{ scope.row.providerName || scope.row.provider }}</div>
            <span class="muted">{{ scope.row.provider }}</span>
          </template>
        </el-table-column>
        <el-table-column label="启用" width="85" align="center">
          <template slot-scope="scope">
            <el-tag :type="scope.row.enabled === 1 ? 'success' : 'info'" size="mini">
              {{ scope.row.enabled === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="priority" label="优先级" width="80" align="center" />
        <el-table-column label="发件人" min-width="200" show-overflow-tooltip>
          <template slot-scope="scope">
            <div>{{ scope.row.fromName ? `${scope.row.fromName} <${scope.row.fromEmail}>` : (scope.row.fromEmail || '-') }}</div>
          </template>
        </el-table-column>
        <el-table-column label="SMTP" min-width="170" show-overflow-tooltip>
          <template slot-scope="scope">
            {{ configText(scope.row, 'smtpHost', '-') }}:{{ configText(scope.row, 'smtpPort', '-') }}
          </template>
        </el-table-column>
        <el-table-column prop="dedupeMinutes" label="合并窗口(分钟)" width="120" align="center" />
        <el-table-column prop="updateTime" label="更新时间" width="165" align="center" />
        <el-table-column label="操作" width="150" align="center" fixed="right">
          <template slot-scope="scope">
            <el-button v-if="can(':message:email:edit')" size="mini" type="primary" @click="openConfigForm(scope.row)">编辑</el-button>
            <el-button v-if="can(':message:email:edit')" size="mini" type="danger" plain @click="removeConfig(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card shadow="never" class="section-card">
      <div slot="header" class="section-header">
        <span class="section-title">后台登录通知收件人</span>
        <div>
          <el-button v-if="can(':message:email:edit')" size="small" type="primary" icon="el-icon-plus" @click="openRecipientForm()">新增收件人</el-button>
          <el-button size="small" icon="el-icon-refresh" @click="loadRecipients">刷新</el-button>
        </div>
      </div>

      <el-alert
        class="inner-alert"
        type="warning"
        :closable="false"
        show-icon
        title="平台默认（租户=0）收件人与当前租户收件人会合并去重发送；未配置任何收件人时不会发送登录邮件。"
      />

      <el-table v-loading="recipientLoading" :data="recipientList" fit highlight-current-row style="width: 100%;">
        <el-table-column prop="email" label="收件人邮箱" min-width="220" show-overflow-tooltip />
        <el-table-column prop="recipientName" label="名称" width="140" show-overflow-tooltip />
        <el-table-column label="通知类型" width="150">
          <template slot-scope="scope">
            {{ notifyTypeLabel(scope.row.notifyType) }}
          </template>
        </el-table-column>
        <el-table-column label="启用" width="85" align="center">
          <template slot-scope="scope">
            <el-tag :type="scope.row.enabled === 1 ? 'success' : 'info'" size="mini">
              {{ scope.row.enabled === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" min-width="160" show-overflow-tooltip />
        <el-table-column prop="updateTime" label="更新时间" width="165" align="center" />
        <el-table-column label="操作" width="150" align="center" fixed="right">
          <template slot-scope="scope">
            <el-button v-if="can(':message:email:edit')" size="mini" type="primary" @click="openRecipientForm(scope.row)">编辑</el-button>
            <el-button v-if="can(':message:email:edit')" size="mini" type="danger" plain @click="removeRecipient(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 邮箱服务商配置抽屉 -->
    <el-drawer :title="configForm.id ? '编辑邮箱服务商' : '新增邮箱服务商'" :visible.sync="configDrawer" size="600px" append-to-body>
      <div class="drawer-body">
        <el-form :model="configForm" label-width="130px" size="small">
          <el-form-item label="邮箱类型">
            <el-select v-model="configForm.provider" filterable allow-create default-first-option style="width: 100%;" @change="onProviderChange">
              <el-option label="通用 SMTP（SMTP）" value="SMTP" />
              <el-option label="QQ 邮箱（QQ_MAIL）" value="QQ_MAIL" />
              <el-option label="网易邮箱（NETEASE_MAIL）" value="NETEASE_MAIL" />
              <el-option label="阿里云邮箱（ALIYUN_MAIL）" value="ALIYUN_MAIL" />
              <el-option label="腾讯企业邮（TENCENT_EXMAIL）" value="TENCENT_EXMAIL" />
              <el-option label="其他（OTHER_SMTP）" value="OTHER_SMTP" />
            </el-select>
            <div class="muted">同一租户下类型编码唯一；当前发送统一走 SMTP 协议。</div>
          </el-form-item>
          <el-form-item label="服务商名称">
            <el-input v-model.trim="configForm.providerName" placeholder="如：企业邮箱（QQ/腾讯企业邮）" />
          </el-form-item>
          <el-form-item label="启用">
            <el-switch v-model="configForm.enabled" :active-value="1" :inactive-value="0" />
          </el-form-item>
          <el-form-item label="优先级">
            <el-input-number v-model="configForm.priority" :min="1" :max="999" />
            <span class="muted" style="margin-left: 8px;">越小越优先</span>
          </el-form-item>
          <el-form-item label="发件人邮箱">
            <el-input v-model.trim="configForm.fromEmail" placeholder="如：noreply@example.com" />
          </el-form-item>
          <el-form-item label="发件人名称">
            <el-input v-model.trim="configForm.fromName" placeholder="如：充电云平台" />
          </el-form-item>
          <el-form-item label="账号+IP合并窗口">
            <el-input-number v-model="configForm.dedupeMinutes" :min="1" :max="1440" />
            <span class="muted" style="margin-left: 8px;">分钟（同一账号+IP 只发一次）</span>
          </el-form-item>
          <el-form-item label="SMTP Host">
            <el-input v-model.trim="configForm.smtpHost" placeholder="如：smtp.exmail.qq.com" />
          </el-form-item>
          <el-form-item label="SMTP Port">
            <el-input v-model.trim="configForm.smtpPort" placeholder="SSL 常用 465，STARTTLS 常用 587，普通 25" />
          </el-form-item>
          <el-form-item label="SMTP 用户名">
            <el-input v-model.trim="configForm.username" placeholder="通常为发件人邮箱" />
          </el-form-item>
          <el-form-item label="SMTP 密码/授权码">
            <el-input v-model.trim="configForm.password" type="password" show-password placeholder="已脱敏，留空或保持 ****** 表示不修改" />
          </el-form-item>
          <el-form-item label="SSL">
            <el-switch v-model="configForm.sslEnabled" />
            <span class="muted" style="margin-left: 8px;">465 端口通常开启</span>
          </el-form-item>
          <el-form-item label="STARTTLS">
            <el-switch v-model="configForm.starttlsEnabled" />
            <span class="muted" style="margin-left: 8px;">587 端口通常开启；已开 SSL 时可不选</span>
          </el-form-item>
          <el-form-item label="连接超时(ms)">
            <el-input-number v-model="configForm.connectionTimeout" :min="1000" :max="60000" :step="1000" />
          </el-form-item>
          <el-form-item label="写超时(ms)">
            <el-input-number v-model="configForm.writeTimeout" :min="1000" :max="60000" :step="1000" />
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model.trim="configForm.remark" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" :loading="saving" @click="saveConfig">保存</el-button>
            <el-button @click="configDrawer = false">取消</el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-drawer>

    <!-- 收件人配置抽屉 -->
    <el-drawer :title="recipientForm.id ? '编辑收件人' : '新增收件人'" :visible.sync="recipientDrawer" size="480px" append-to-body>
      <div class="drawer-body">
        <el-form :model="recipientForm" label-width="110px" size="small">
          <el-form-item label="通知类型">
            <el-select v-model="recipientForm.notifyType" style="width: 100%;">
              <el-option label="后台登录通知（ADMIN_LOGIN）" value="ADMIN_LOGIN" />
            </el-select>
          </el-form-item>
          <el-form-item label="收件人邮箱">
            <el-input v-model.trim="recipientForm.email" placeholder="多个收件人请分别新增" />
          </el-form-item>
          <el-form-item label="名称">
            <el-input v-model.trim="recipientForm.recipientName" placeholder="如：平台管理员" />
          </el-form-item>
          <el-form-item label="启用">
            <el-switch v-model="recipientForm.enabled" :active-value="1" :inactive-value="0" />
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model.trim="recipientForm.remark" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" :loading="saving" @click="saveRecipient">保存</el-button>
            <el-button @click="recipientDrawer = false">取消</el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import {
  getEmailConfigs,
  saveEmailConfig,
  deleteEmailConfig,
  getEmailRecipients,
  saveEmailRecipient,
  deleteEmailRecipient
} from '@/api/message/messageConfig'

const PROVIDER_DEFAULTS = {
  SMTP: { host: '', port: '465', ssl: true, starttls: false },
  QQ_MAIL: { host: 'smtp.qq.com', port: '465', ssl: true, starttls: false },
  NETEASE_MAIL: { host: 'smtp.163.com', port: '465', ssl: true, starttls: false },
  ALIYUN_MAIL: { host: 'smtp.aliyun.com', port: '465', ssl: true, starttls: false },
  TENCENT_EXMAIL: { host: 'smtp.exmail.qq.com', port: '465', ssl: true, starttls: false },
  OTHER_SMTP: { host: '', port: '465', ssl: true, starttls: false }
}

export default {
  name: 'MessageConfigEmail',
  data() {
    return {
      configList: [],
      configLoading: false,
      configDrawer: false,
      configForm: this.emptyConfigForm(),
      recipientList: [],
      recipientLoading: false,
      recipientDrawer: false,
      recipientForm: this.emptyRecipientForm(),
      saving: false
    }
  },
  created() {
    this.loadConfigs()
    this.loadRecipients()
  },
  methods: {
    can(perm) {
      return this.btnAuthen && this.btnAuthen.permsVerifAuthention(perm)
    },
    configText(row, key, fallback) {
      return row && row.config && row.config[key] ? row.config[key] : fallback
    },
    notifyTypeLabel(type) {
      if (type === 'ADMIN_LOGIN') return '后台登录通知'
      return type || '-'
    },
    emptyConfigForm() {
      return {
        id: null,
        provider: 'SMTP',
        providerName: '',
        enabled: 1,
        priority: 10,
        fromEmail: '',
        fromName: '',
        dedupeMinutes: 10,
        smtpHost: '',
        smtpPort: '465',
        username: '',
        password: '',
        sslEnabled: true,
        starttlsEnabled: false,
        connectionTimeout: 10000,
        writeTimeout: 10000,
        remark: ''
      }
    },
    emptyRecipientForm() {
      return {
        id: null,
        notifyType: 'ADMIN_LOGIN',
        email: '',
        recipientName: '',
        enabled: 1,
        remark: ''
      }
    },
    loadConfigs() {
      this.configLoading = true
      getEmailConfigs().then(res => {
        this.configList = res && Number(res.code) === 200 ? (res.data || []) : []
      }).catch(() => {}).finally(() => { this.configLoading = false })
    },
    loadRecipients() {
      this.recipientLoading = true
      getEmailRecipients({ notifyType: 'ADMIN_LOGIN' }).then(res => {
        this.recipientList = res && Number(res.code) === 200 ? (res.data || []) : []
      }).catch(() => {}).finally(() => { this.recipientLoading = false })
    },
    onProviderChange(provider) {
      const def = PROVIDER_DEFAULTS[provider]
      if (!this.configForm.id && def) {
        this.configForm.smtpHost = def.host
        this.configForm.smtpPort = def.port
        this.configForm.sslEnabled = def.ssl
        this.configForm.starttlsEnabled = def.starttls
      }
    },
    openConfigForm(row) {
      if (row) {
        const config = row.config || {}
        this.configForm = {
          id: row.id,
          provider: row.provider || 'SMTP',
          providerName: row.providerName || '',
          enabled: row.enabled == null ? 1 : row.enabled,
          priority: row.priority == null ? 10 : row.priority,
          fromEmail: row.fromEmail || '',
          fromName: row.fromName || '',
          dedupeMinutes: row.dedupeMinutes || 10,
          smtpHost: config.smtpHost || '',
          smtpPort: config.smtpPort || '',
          username: config.username || '',
          password: config.password || '',
          sslEnabled: String(config.sslEnabled) === 'true' || config.sslEnabled === true,
          starttlsEnabled: String(config.starttlsEnabled) === 'true' || config.starttlsEnabled === true,
          connectionTimeout: Number(config.connectionTimeout) || 10000,
          writeTimeout: Number(config.writeTimeout) || 10000,
          remark: row.remark || ''
        }
      } else {
        this.configForm = this.emptyConfigForm()
      }
      this.configDrawer = true
    },
    saveConfig() {
      if (!this.configForm.provider) {
        this.$message.error('请选择邮箱类型')
        return
      }
      if (!this.configForm.smtpHost) {
        this.$message.error('请填写 SMTP Host')
        return
      }
      const config = {
        smtpHost: this.configForm.smtpHost,
        smtpPort: String(this.configForm.smtpPort || ''),
        username: this.configForm.username,
        password: this.configForm.password,
        sslEnabled: this.configForm.sslEnabled ? 'true' : 'false',
        starttlsEnabled: this.configForm.starttlsEnabled ? 'true' : 'false',
        connectionTimeout: String(this.configForm.connectionTimeout || 10000),
        writeTimeout: String(this.configForm.writeTimeout || 10000)
      }
      const payload = {
        id: this.configForm.id,
        provider: this.configForm.provider,
        providerName: this.configForm.providerName,
        enabled: this.configForm.enabled,
        priority: this.configForm.priority,
        fromEmail: this.configForm.fromEmail,
        fromName: this.configForm.fromName,
        dedupeMinutes: this.configForm.dedupeMinutes,
        remark: this.configForm.remark,
        config
      }
      this.saving = true
      saveEmailConfig(payload).then(res => {
        if (res && Number(res.code) === 200) {
          this.$message.success(res.msg || '保存成功')
          this.configDrawer = false
          this.loadConfigs()
        } else {
          this.$message.error((res && res.msg) || '保存失败')
        }
      }).catch(() => {}).finally(() => { this.saving = false })
    },
    removeConfig(row) {
      this.$confirm(`确定删除邮箱配置「${row.providerName || row.provider}」？`, '删除确认', { type: 'warning' }).then(() => {
        deleteEmailConfig(row.id).then(res => {
          if (res && Number(res.code) === 200) {
            this.$message.success('删除成功')
            this.loadConfigs()
          } else {
            this.$message.error((res && res.msg) || '删除失败')
          }
        })
      }).catch(() => {})
    },
    openRecipientForm(row) {
      if (row) {
        this.recipientForm = {
          id: row.id,
          notifyType: row.notifyType || 'ADMIN_LOGIN',
          email: row.email || '',
          recipientName: row.recipientName || '',
          enabled: row.enabled == null ? 1 : row.enabled,
          remark: row.remark || ''
        }
      } else {
        this.recipientForm = this.emptyRecipientForm()
      }
      this.recipientDrawer = true
    },
    saveRecipient() {
      if (!this.recipientForm.email) {
        this.$message.error('请填写收件人邮箱')
        return
      }
      this.saving = true
      const payload = Object.assign({}, this.recipientForm)
      saveEmailRecipient(payload).then(res => {
        if (res && Number(res.code) === 200) {
          this.$message.success(res.msg || '保存成功')
          this.recipientDrawer = false
          this.loadRecipients()
        } else {
          this.$message.error((res && res.msg) || '保存失败')
        }
      }).catch(() => {}).finally(() => { this.saving = false })
    },
    removeRecipient(row) {
      this.$confirm(`确定删除收件人「${row.email}」？`, '删除确认', { type: 'warning' }).then(() => {
        deleteEmailRecipient(row.id).then(res => {
          if (res && Number(res.code) === 200) {
            this.$message.success('删除成功')
            this.loadRecipients()
          } else {
            this.$message.error((res && res.msg) || '删除失败')
          }
        })
      }).catch(() => {})
    }
  }
}
</script>

<style scoped>
.page-alert {
  margin-bottom: 16px;
}
.section-card {
  margin-bottom: 16px;
}
.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.section-title {
  font-weight: 600;
  color: #303133;
}
.inner-alert {
  margin-bottom: 12px;
}
.muted {
  color: #909399;
  font-size: 12px;
}
.drawer-body {
  padding: 0 24px;
}
</style>
