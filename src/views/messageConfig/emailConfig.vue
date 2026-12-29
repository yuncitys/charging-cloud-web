<template>
  <div class="app-container message-config-page">
    <el-alert
      class="page-alert"
      type="info"
      :closable="false"
      show-icon
      title="三步完成后台登录邮件通知"
      description="① 在「邮箱服务商配置」中新增并启用一个邮箱（同一租户可配多个，优先级数字最小的启用配置生效）→ ② 在「后台登录通知收件人」中添加并启用收件邮箱 → ③ 管理员登录后台时自动发送登录提醒。同一账号+IP 在合并窗口内只发送一封。"
    />

    <el-card shadow="never" class="effective-card">
      <div slot="header" class="section-header">
        <span class="section-title"><i class="el-icon-s-promotion" /> 当前生效邮箱服务商</span>
        <el-button size="small" icon="el-icon-refresh" :loading="effectiveLoading" @click="loadAll">刷新</el-button>
      </div>
      <div v-if="effectiveLoading" class="muted"><i class="el-icon-loading" /> 正在检测当前生效配置...</div>
      <div v-else-if="effectiveConfig.configured" class="effective-body">
        <div class="effective-main">
          <div class="effective-line">
            <el-tag type="success" size="mini" effect="dark">生效中</el-tag>
            <span class="effective-name">{{ effectiveConfig.providerName || effectiveConfig.provider }}</span>
            <span class="muted">{{ effectiveConfig.provider }}</span>
            <el-tag v-if="effectiveConfig.fallback" type="warning" size="mini">继承平台默认（tenant=0）</el-tag>
          </div>
          <div class="effective-meta">
            <span>发件人：{{ effectiveFrom }}</span>
            <span>SMTP：{{ effectiveSmtp }}</span>
            <span>优先级：{{ effectiveConfig.priority }}</span>
            <span>合并窗口：{{ effectiveConfig.dedupeMinutes }} 分钟</span>
          </div>
          <div class="muted">后台登录成功后，登录通知会使用此邮箱服务商发送给下方已启用的收件人；多个启用配置时只使用优先级数字最小的一条。</div>
        </div>
      </div>
      <el-alert
        v-else
        type="warning"
        :closable="false"
        show-icon
        :title="effectiveConfig.reason || '当前没有生效的邮箱服务商配置'"
        description="请先在下方「邮箱服务商配置」中新增并启用一个邮箱配置，否则后台登录不会发送通知邮件。"
      />
    </el-card>

    <el-card shadow="never" class="section-card">
      <div slot="header" class="section-header">
        <div>
          <span class="section-title">邮箱服务商配置</span>
          <span class="section-count">共 {{ configList.length }} 个</span>
        </div>
        <div>
          <el-button v-if="can(':message:email:edit')" size="small" type="primary" icon="el-icon-plus" @click="openConfigForm()">新增邮箱服务商</el-button>
          <el-button size="small" icon="el-icon-refresh" @click="loadConfigs">刷新</el-button>
        </div>
      </div>
      <div class="section-hint">支持配置多个邮箱类型（均走 SMTP）；启用多个时，按「优先级数字最小」自动选用一条作为当前生效配置。</div>

      <el-table
        v-loading="configLoading"
        :data="configList"
        fit
        highlight-current-row
        row-key="id"
        :row-class-name="configRowClass"
        empty-text="暂无邮箱服务商，点击右上角「新增邮箱服务商」开始配置"
        style="width: 100%;"
      >
        <el-table-column label="邮箱服务商" min-width="210">
          <template slot-scope="scope">
            <div class="name-line">
              <span class="name-text">{{ scope.row.providerName || scope.row.provider }}</span>
              <el-tag v-if="isEffectiveConfig(scope.row)" type="success" size="mini" effect="dark">当前生效</el-tag>
            </div>
            <span class="muted">{{ scope.row.provider }}</span>
          </template>
        </el-table-column>
        <el-table-column label="启用状态" width="95" align="center">
          <template slot-scope="scope">
            <el-tag :type="scope.row.enabled === 1 ? 'success' : 'info'" size="mini">
              {{ scope.row.enabled === 1 ? '已启用' : '已停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="priority" label="优先级" width="85" align="center" />
        <el-table-column label="发件人" min-width="200" show-overflow-tooltip>
          <template slot-scope="scope">
            <div>{{ scope.row.fromEmail || '-' }}</div>
            <span v-if="scope.row.fromName" class="muted">{{ scope.row.fromName }}</span>
          </template>
        </el-table-column>
        <el-table-column label="SMTP" min-width="175" show-overflow-tooltip>
          <template slot-scope="scope">
            {{ configText(scope.row, 'smtpHost', '-') }}:{{ configText(scope.row, 'smtpPort', '-') }}
          </template>
        </el-table-column>
        <el-table-column label="合并窗口" width="95" align="center">
          <template slot-scope="scope">{{ scope.row.dedupeMinutes || 10 }} 分钟</template>
        </el-table-column>
        <el-table-column prop="updateTime" label="更新时间" width="165" align="center" />
        <el-table-column label="操作" width="285" align="center" fixed="right">
          <template slot-scope="scope">
            <el-button size="mini" @click="openConfigDetail(scope.row)">详情</el-button>
            <el-button v-if="can(':message:email:edit')" size="mini" type="primary" @click="openConfigForm(scope.row)">编辑</el-button>
            <el-button
              v-if="can(':message:email:edit')"
              size="mini"
              :type="scope.row.enabled === 1 ? 'warning' : 'success'"
              :loading="configTogglingId === scope.row.id"
              @click="toggleConfigEnabled(scope.row)"
            >{{ scope.row.enabled === 1 ? '停用' : '启用' }}</el-button>
            <el-button v-if="can(':message:email:edit')" size="mini" type="danger" plain @click="removeConfig(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card shadow="never" class="section-card">
      <div slot="header" class="section-header">
        <div>
          <span class="section-title">后台登录通知收件人</span>
          <span class="section-count">共 {{ recipientList.length }} 个</span>
        </div>
        <div>
          <el-button v-if="can(':message:email:edit')" size="small" type="primary" icon="el-icon-plus" @click="openRecipientForm()">新增收件人</el-button>
          <el-button size="small" icon="el-icon-refresh" @click="loadRecipients">刷新</el-button>
        </div>
      </div>

      <el-alert
        class="inner-alert"
        :type="effectiveConfig.configured ? 'info' : 'warning'"
        :closable="false"
        show-icon
        :title="recipientAlertTitle"
        :description="recipientAlertDesc"
      />

      <el-table
        v-loading="recipientLoading"
        :data="recipientList"
        fit
        highlight-current-row
        row-key="id"
        empty-text="暂无收件人，点击右上角「新增收件人」添加接收登录通知的邮箱"
        style="width: 100%;"
      >
        <el-table-column prop="email" label="收件人邮箱" min-width="230" show-overflow-tooltip />
        <el-table-column prop="recipientName" label="名称" width="130" show-overflow-tooltip />
        <el-table-column label="通知类型" width="150">
          <template slot-scope="scope">{{ notifyTypeLabel(scope.row.notifyType) }}</template>
        </el-table-column>
        <el-table-column label="启用状态" width="95" align="center">
          <template slot-scope="scope">
            <el-tag :type="scope.row.enabled === 1 ? 'success' : 'info'" size="mini">
              {{ scope.row.enabled === 1 ? '已启用' : '已停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" min-width="150" show-overflow-tooltip />
        <el-table-column prop="updateTime" label="更新时间" width="165" align="center" />
        <el-table-column label="操作" width="285" align="center" fixed="right">
          <template slot-scope="scope">
            <el-button size="mini" @click="openRecipientDetail(scope.row)">详情</el-button>
            <el-button v-if="can(':message:email:edit')" size="mini" type="primary" @click="openRecipientForm(scope.row)">编辑</el-button>
            <el-button
              v-if="can(':message:email:edit')"
              size="mini"
              :type="scope.row.enabled === 1 ? 'warning' : 'success'"
              :loading="recipientTogglingId === scope.row.id"
              @click="toggleRecipientEnabled(scope.row)"
            >{{ scope.row.enabled === 1 ? '停用' : '启用' }}</el-button>
            <el-button v-if="can(':message:email:edit')" size="mini" type="danger" plain @click="removeRecipient(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 邮箱服务商新增/编辑抽屉 -->
    <el-drawer :title="configForm.id ? '编辑邮箱服务商' : '新增邮箱服务商'" :visible.sync="configDrawer" size="640px" append-to-body>
      <div class="drawer-body">
        <el-alert
          class="inner-alert"
          type="info"
          :closable="false"
          show-icon
          :title="configForm.id ? '修改保存后立即按最新配置生效；密码留空或保持 ****** 表示不修改。' : '带 * 的为必填项；保存后可在列表中点击「启用」使其参与发信。'"
        />
        <el-form ref="configForm" :model="configForm" :rules="configRules" label-position="top" size="small">
          <div class="form-section-title"><span>1</span> 基本信息</div>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="邮箱类型" prop="provider">
                <el-select v-model="configForm.provider" filterable allow-create default-first-option style="width: 100%;" @change="onProviderChange">
                  <el-option label="通用 SMTP（SMTP）" value="SMTP" />
                  <el-option label="QQ 邮箱（QQ_MAIL）" value="QQ_MAIL" />
                  <el-option label="网易邮箱（NETEASE_MAIL）" value="NETEASE_MAIL" />
                  <el-option label="阿里云邮箱（ALIYUN_MAIL）" value="ALIYUN_MAIL" />
                  <el-option label="腾讯企业邮（TENCENT_EXMAIL）" value="TENCENT_EXMAIL" />
                  <el-option label="其他（OTHER_SMTP）" value="OTHER_SMTP" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="服务商名称" prop="providerName">
                <el-input v-model.trim="configForm.providerName" placeholder="如：腾讯企业邮" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="启用状态">
                <el-switch v-model="configForm.enabled" :active-value="1" :inactive-value="0" />
                <span class="inline-hint">{{ configForm.enabled === 1 ? '参与生效选择' : '仅保存，不参与发信' }}</span>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="优先级">
                <el-input-number v-model="configForm.priority" :min="1" :max="999" controls-position="right" />
                <span class="inline-hint">数字越小越优先</span>
              </el-form-item>
            </el-col>
          </el-row>

          <div class="form-section-title"><span>2</span> 发件人信息</div>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="发件人邮箱" prop="fromEmail">
                <el-input v-model.trim="configForm.fromEmail" placeholder="如：noreply@example.com" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="发件人名称" prop="fromName">
                <el-input v-model.trim="configForm.fromName" placeholder="如：充电云平台" />
              </el-form-item>
            </el-col>
          </el-row>

          <div class="form-section-title"><span>3</span> SMTP 连接</div>
          <el-alert class="provider-tip" type="info" :closable="false" show-icon :title="providerTip" />
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="SMTP Host" prop="smtpHost">
                <el-input v-model.trim="configForm.smtpHost" placeholder="如：smtp.exmail.qq.com" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="SMTP 端口" prop="smtpPort">
                <el-input v-model.trim="configForm.smtpPort" placeholder="SSL 常用 465，STARTTLS 常用 587" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="SMTP 用户名" prop="username">
                <el-input v-model.trim="configForm.username" placeholder="通常填写发件人邮箱" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="SMTP 密码 / 授权码" prop="password">
                <el-input v-model.trim="configForm.password" type="password" show-password :placeholder="configForm.id ? '留空或保持 ****** 表示不修改' : '一般填写邮箱授权码，不是登录密码'" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="SSL 加密">
                <el-switch v-model="configForm.sslEnabled" />
                <span class="inline-hint">端口 465 通常开启</span>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="STARTTLS 加密">
                <el-switch v-model="configForm.starttlsEnabled" />
                <span class="inline-hint">端口 587 通常开启</span>
              </el-form-item>
            </el-col>
          </el-row>
          <el-form-item label="高级设置（一般无需修改）">
            <el-collapse v-model="configAdvancedOpen">
              <el-collapse-item name="advanced">
                <template slot="title"><span class="muted">连接超时 / 写超时 / 备注</span></template>
                <el-row :gutter="16">
                  <el-col :span="12">
                    <el-form-item label="连接超时（毫秒）">
                      <el-input-number v-model="configForm.connectionTimeout" :min="1000" :max="60000" :step="1000" controls-position="right" />
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="写超时（毫秒）">
                      <el-input-number v-model="configForm.writeTimeout" :min="1000" :max="60000" :step="1000" controls-position="right" />
                    </el-form-item>
                  </el-col>
                </el-row>
                <el-form-item label="备注">
                  <el-input v-model.trim="configForm.remark" type="textarea" :rows="2" placeholder="如：用于平台管理员登录提醒" />
                </el-form-item>
              </el-collapse-item>
            </el-collapse>
          </el-form-item>

          <div class="form-section-title"><span>4</span> 发送与防刷</div>
          <el-form-item label="同账号 + IP 合并窗口（分钟）" prop="dedupeMinutes">
            <el-input-number v-model="configForm.dedupeMinutes" :min="1" :max="1440" controls-position="right" />
            <span class="inline-hint">同一账号同一 IP 在窗口内重复登录只发送一封，建议 5～10 分钟</span>
          </el-form-item>

          <div class="form-actions">
            <el-button @click="configDrawer = false">取消</el-button>
            <el-button type="primary" :loading="saving" @click="saveConfig">保存配置</el-button>
          </div>
        </el-form>
      </div>
    </el-drawer>

    <!-- 收件人新增/编辑抽屉 -->
    <el-drawer :title="recipientForm.id ? '编辑收件人' : '新增收件人'" :visible.sync="recipientDrawer" size="520px" append-to-body>
      <div class="drawer-body">
        <el-alert
          class="inner-alert"
          :type="effectiveConfig.configured ? 'info' : 'warning'"
          :closable="false"
          show-icon
          :title="recipientAlertTitle"
          :description="recipientAlertDesc"
        />
        <el-form ref="recipientForm" :model="recipientForm" :rules="recipientRules" label-position="top" size="small">
          <el-form-item label="收件人邮箱" prop="email">
            <el-input v-model.trim="recipientForm.email" placeholder="如：admin@example.com（多个收件人请分别添加）" />
          </el-form-item>
          <el-form-item label="收件人名称" prop="recipientName">
            <el-input v-model.trim="recipientForm.recipientName" placeholder="如：平台管理员" />
          </el-form-item>
          <el-form-item label="通知类型" prop="notifyType">
            <el-select v-model="recipientForm.notifyType" style="width: 100%;">
              <el-option label="后台登录通知（ADMIN_LOGIN）" value="ADMIN_LOGIN" />
            </el-select>
            <div class="form-tip">目前仅支持后台登录通知；后续新增通知类型会在此处选择。</div>
          </el-form-item>
          <el-form-item label="启用状态">
            <el-switch v-model="recipientForm.enabled" :active-value="1" :inactive-value="0" />
            <span class="inline-hint">{{ recipientForm.enabled === 1 ? '保存后接收登录通知' : '仅保存，不接收通知' }}</span>
          </el-form-item>
          <el-form-item label="备注" prop="remark">
            <el-input v-model.trim="recipientForm.remark" type="textarea" :rows="2" placeholder="可选，如：负责平台安全审计" />
          </el-form-item>
          <div class="form-actions">
            <el-button @click="recipientDrawer = false">取消</el-button>
            <el-button type="primary" :loading="saving" @click="saveRecipient">保存收件人</el-button>
          </div>
        </el-form>
      </div>
    </el-drawer>

    <!-- 邮箱服务商详情抽屉 -->
    <el-drawer title="邮箱服务商详情" :visible.sync="configDetailDrawer" size="620px" append-to-body>
      <div class="drawer-body">
        <div class="detail-head">
          <div>
            <span class="detail-title">{{ configDetail.providerName || configDetail.provider }}</span>
            <span class="muted">{{ configDetail.provider }}</span>
          </div>
          <div>
            <el-tag v-if="isEffectiveConfig(configDetail)" type="success" size="mini" effect="dark">当前生效</el-tag>
            <el-tag :type="configDetail.enabled === 1 ? 'success' : 'info'" size="mini" style="margin-left: 6px;">
              {{ configDetail.enabled === 1 ? '已启用' : '已停用' }}
            </el-tag>
          </div>
        </div>
        <el-descriptions :column="1" border size="small">
          <el-descriptions-item label="租户归属">{{ tenantLabel(configDetail.tenantId) }}</el-descriptions-item>
          <el-descriptions-item label="优先级">{{ configDetail.priority }}（数字越小越优先）</el-descriptions-item>
          <el-descriptions-item label="发件人邮箱">{{ configDetail.fromEmail || '-' }}</el-descriptions-item>
          <el-descriptions-item label="发件人名称">{{ configDetail.fromName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="SMTP Host">{{ configText(configDetail, 'smtpHost', '-') }}</el-descriptions-item>
          <el-descriptions-item label="SMTP 端口">{{ configText(configDetail, 'smtpPort', '-') }}</el-descriptions-item>
          <el-descriptions-item label="SMTP 用户名">{{ configText(configDetail, 'username', '-') }}</el-descriptions-item>
          <el-descriptions-item label="SMTP 密码 / 授权码">{{ configText(configDetail, 'password', '未设置') }}</el-descriptions-item>
          <el-descriptions-item label="SSL 加密">{{ configBoolText(configDetail, 'sslEnabled') }}</el-descriptions-item>
          <el-descriptions-item label="STARTTLS 加密">{{ configBoolText(configDetail, 'starttlsEnabled') }}</el-descriptions-item>
          <el-descriptions-item label="连接超时">{{ configText(configDetail, 'connectionTimeout', '10000') }} 毫秒</el-descriptions-item>
          <el-descriptions-item label="写超时">{{ configText(configDetail, 'writeTimeout', '10000') }} 毫秒</el-descriptions-item>
          <el-descriptions-item label="同账号+IP合并窗口">{{ configDetail.dedupeMinutes || 10 }} 分钟</el-descriptions-item>
          <el-descriptions-item label="备注">{{ configDetail.remark || '-' }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ configDetail.updateTime || '-' }}</el-descriptions-item>
        </el-descriptions>
        <div class="detail-actions">
          <el-button v-if="can(':message:email:edit')" size="small" type="primary" @click="editConfigFromDetail">编辑此配置</el-button>
          <el-button size="small" @click="configDetailDrawer = false">关闭</el-button>
        </div>
      </div>
    </el-drawer>

    <!-- 收件人详情抽屉 -->
    <el-drawer title="收件人详情" :visible.sync="recipientDetailDrawer" size="520px" append-to-body>
      <div class="drawer-body">
        <div class="detail-head">
          <div>
            <span class="detail-title">{{ recipientDetail.email }}</span>
            <span class="muted">{{ recipientDetail.recipientName || '-' }}</span>
          </div>
          <div>
            <el-tag :type="recipientDetail.enabled === 1 ? 'success' : 'info'" size="mini">
              {{ recipientDetail.enabled === 1 ? '已启用' : '已停用' }}
            </el-tag>
          </div>
        </div>
        <el-descriptions :column="1" border size="small">
          <el-descriptions-item label="租户归属">{{ tenantLabel(recipientDetail.tenantId) }}</el-descriptions-item>
          <el-descriptions-item label="通知类型">{{ notifyTypeLabel(recipientDetail.notifyType) }}</el-descriptions-item>
          <el-descriptions-item label="收件人邮箱">{{ recipientDetail.email || '-' }}</el-descriptions-item>
          <el-descriptions-item label="收件人名称">{{ recipientDetail.recipientName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="备注">{{ recipientDetail.remark || '-' }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ recipientDetail.updateTime || '-' }}</el-descriptions-item>
          <el-descriptions-item label="发信邮箱服务商">{{ effectiveSenderLabel }}</el-descriptions-item>
        </el-descriptions>
        <el-alert
          class="detail-tip"
          :type="effectiveConfig.configured ? 'info' : 'warning'"
          :closable="false"
          show-icon
          :title="recipientAlertDesc"
        />
        <div class="detail-actions">
          <el-button v-if="can(':message:email:edit')" size="small" type="primary" @click="editRecipientFromDetail">编辑此收件人</el-button>
          <el-button size="small" @click="recipientDetailDrawer = false">关闭</el-button>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import {
  getEmailConfigs,
  getEffectiveEmailConfig,
  saveEmailConfig,
  updateEmailConfigEnabled,
  deleteEmailConfig,
  getEmailRecipients,
  saveEmailRecipient,
  updateEmailRecipientEnabled,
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

const PROVIDER_TIPS = {
  SMTP: '通用 SMTP：填写邮箱服务商提供的 SMTP Host、端口和账号授权码；SSL 常用 465，STARTTLS 常用 587。',
  QQ_MAIL: 'QQ 邮箱：SMTP Host 一般为 smtp.qq.com，端口 465 开启 SSL，密码处填写 QQ 邮箱授权码（不是 QQ 登录密码）。',
  NETEASE_MAIL: '网易邮箱：SMTP Host 一般为 smtp.163.com，端口 465 开启 SSL，密码处填写邮箱授权码或客户端专用密码。',
  ALIYUN_MAIL: '阿里云邮箱：SMTP Host 一般为 smtp.aliyun.com，端口 465 开启 SSL，密码处填写邮箱密码或客户端专用密码。',
  TENCENT_EXMAIL: '腾讯企业邮：SMTP Host 一般为 smtp.exmail.qq.com，端口 465 开启 SSL，密码处填写邮箱密码或客户端专用密码。',
  OTHER_SMTP: '其他邮箱：请向邮箱服务商确认 SMTP Host、端口、加密方式及授权码；SSL 常用 465，STARTTLS 常用 587。'
}

function validatePort(rule, value, callback) {
  if (!value) {
    callback(new Error('请填写 SMTP 端口'))
    return
  }
  const port = Number(value)
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    callback(new Error('端口需为 1～65535 的整数'))
    return
  }
  callback()
}

export default {
  name: 'MessageConfigEmail',
  data() {
    return {
      configList: [],
      configLoading: false,
      effectiveConfig: { configured: false, config: {}},
      effectiveLoading: false,
      configDrawer: false,
      configAdvancedOpen: [],
      configTogglingId: null,
      configDetailDrawer: false,
      configDetail: {},
      configForm: this.emptyConfigForm(),
      configRules: {
        provider: [{ required: true, message: '请选择邮箱类型', trigger: 'change' }],
        fromEmail: [
          { required: true, message: '请填写发件人邮箱', trigger: 'blur' },
          { type: 'email', message: '发件人邮箱格式不正确', trigger: 'blur' }
        ],
        smtpHost: [{ required: true, message: '请填写 SMTP Host', trigger: 'blur' }],
        smtpPort: [
          { required: true, message: '请填写 SMTP 端口', trigger: 'blur' },
          { validator: validatePort, trigger: 'blur' }
        ]
      },
      recipientList: [],
      recipientLoading: false,
      recipientDrawer: false,
      recipientTogglingId: null,
      recipientDetailDrawer: false,
      recipientDetail: {},
      recipientForm: this.emptyRecipientForm(),
      recipientRules: {
        email: [
          { required: true, message: '请填写收件人邮箱', trigger: 'blur' },
          { type: 'email', message: '收件人邮箱格式不正确', trigger: 'blur' }
        ],
        notifyType: [{ required: true, message: '请选择通知类型', trigger: 'change' }]
      },
      saving: false
    }
  },
  computed: {
    isEffectiveConfigRow() {
      return (row) => this.isEffectiveConfig(row)
    },
    effectiveFrom() {
      const e = this.effectiveConfig || {}
      if (!e.fromEmail) return '-'
      return e.fromName ? `${e.fromName} <${e.fromEmail}>` : e.fromEmail
    },
    effectiveSmtp() {
      const config = (this.effectiveConfig && this.effectiveConfig.config) || {}
      return `${config.smtpHost || '-'}:${config.smtpPort || '-'}`
    },
    effectiveSenderLabel() {
      if (!this.effectiveConfig.configured) return '暂无生效邮箱配置'
      const name = this.effectiveConfig.providerName || this.effectiveConfig.provider
      const from = this.effectiveConfig.fromEmail ? `，发件人 ${this.effectiveConfig.fromEmail}` : ''
      return `${name}（${this.effectiveConfig.provider}${from}）`
    },
    recipientAlertTitle() {
      if (this.effectiveConfig.configured) {
        return `当前发信配置：${this.effectiveConfig.providerName || this.effectiveConfig.provider}（${this.effectiveConfig.provider}）`
      }
      return this.effectiveConfig.reason || '当前没有生效的邮箱服务商配置'
    },
    recipientAlertDesc() {
      if (this.effectiveConfig.configured) {
        const source = this.effectiveConfig.fallback ? '继承平台默认（tenant=0）配置' : '当前租户配置'
        return `所有收件人共用上方当前生效邮箱配置发送，收件人不单独绑定服务商；当前为${source}。平台默认（tenant=0）收件人与当前租户收件人会合并去重发送，未配置任何收件人时不会发送登录邮件。`
      }
      return '请先在上方「邮箱服务商配置」中新增并启用一个邮箱配置；否则即使添加了收件人，后台登录也不会发送通知邮件。平台默认（tenant=0）收件人与当前租户收件人会合并去重发送。'
    },
    providerTip() {
      return PROVIDER_TIPS[this.configForm.provider] || '请填写邮箱服务商提供的 SMTP 连接信息；密码处一般填写授权码，不是邮箱登录密码。'
    }
  },
  created() {
    this.loadAll()
  },
  methods: {
    can(perm) {
      return this.btnAuthen && this.btnAuthen.permsVerifAuthention(perm)
    },
    tenantLabel(tenantId) {
      if (tenantId == null || tenantId === '') return '-'
      return tenantId === '0' ? '平台默认（tenant=0）' : `当前租户（${tenantId}）`
    },
    configText(row, key, fallback) {
      return row && row.config && row.config[key] ? row.config[key] : fallback
    },
    configBoolText(row, key) {
      const value = row && row.config ? row.config[key] : ''
      if (value === true || value === 'true' || value === '1') return '开启'
      if (value === false || value === 'false' || value === '0') return '关闭'
      return '-'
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
    loadAll() {
      this.loadEffectiveConfig()
      this.loadConfigs()
      this.loadRecipients()
    },
    loadEffectiveConfig() {
      this.effectiveLoading = true
      getEffectiveEmailConfig().then(res => {
        if (res && Number(res.code) === 200 && res.data) {
          this.effectiveConfig = res.data
        } else {
          this.effectiveConfig = { configured: false, config: {}}
        }
      }).catch(() => {}).finally(() => { this.effectiveLoading = false })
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
    loadAllConfigState() {
      this.loadConfigs()
      this.loadEffectiveConfig()
    },
    isEffectiveConfig(row) {
      return !!(row && this.effectiveConfig && this.effectiveConfig.configured && this.effectiveConfig.id === row.id)
    },
    configRowClass({ row }) {
      return this.isEffectiveConfig(row) ? 'effective-row' : ''
    },
    isConfigComplete(row) {
      const config = (row && row.config) || {}
      return !!(row && row.fromEmail && config.smtpHost && config.smtpPort)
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
          enabled: row.enabled == null ? 0 : row.enabled,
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
      this.configAdvancedOpen = []
      this.configDrawer = true
      this.$nextTick(() => {
        if (this.$refs.configForm) this.$refs.configForm.clearValidate()
      })
    },
    saveConfig() {
      this.$refs.configForm.validate(valid => {
        if (!valid) return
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
            this.loadAllConfigState()
          } else {
            this.$message.error((res && res.msg) || '保存失败')
          }
        }).catch(() => {}).finally(() => { this.saving = false })
      })
    },
    toggleConfigEnabled(row) {
      const next = row.enabled === 1 ? 0 : 1
      if (next === 1 && !this.isConfigComplete(row)) {
        this.$message.warning('该配置还缺少发件人邮箱 / SMTP Host / 端口，请先点击「编辑」完善后再启用')
        return
      }
      const name = row.providerName || row.provider
      let message = `确定启用邮箱配置「${name}」？启用后若其优先级数字最小，将自动成为当前生效配置。`
      if (next === 0) {
        message = this.isEffectiveConfig(row)
          ? `「${name}」是当前生效配置，停用后会自动切换到其他已启用配置；若没有其他可用配置，后台登录将不再发送邮件。确定停用？`
          : `确定停用邮箱配置「${name}」？停用后该配置不再参与发信。`
      }
      this.$confirm(message, `${next === 1 ? '启用' : '停用'}确认`, { type: next === 0 ? 'warning' : 'info' }).then(() => {
        this.configTogglingId = row.id
        updateEmailConfigEnabled(row.id, next).then(res => {
          if (res && Number(res.code) === 200) {
            this.$message.success(next === 1 ? '邮箱配置已启用' : '邮箱配置已停用')
            this.loadAllConfigState()
          } else {
            this.$message.error((res && res.msg) || '操作失败')
          }
        }).catch(() => {}).finally(() => { this.configTogglingId = null })
      }).catch(() => {})
    },
    removeConfig(row) {
      const name = row.providerName || row.provider
      const extra = this.isEffectiveConfig(row) ? '该配置当前正在生效，删除后将自动切换到其他已启用配置，若没有可用配置则登录通知不再发送。' : ''
      this.$confirm(`确定删除邮箱配置「${name}」？${extra}`, '删除确认', { type: 'warning' }).then(() => {
        deleteEmailConfig(row.id).then(res => {
          if (res && Number(res.code) === 200) {
            this.$message.success('删除成功')
            this.loadAllConfigState()
          } else {
            this.$message.error((res && res.msg) || '删除失败')
          }
        })
      }).catch(() => {})
    },
    openConfigDetail(row) {
      this.configDetail = row
      this.configDetailDrawer = true
    },
    editConfigFromDetail() {
      const row = this.configDetail
      this.configDetailDrawer = false
      this.openConfigForm(row)
    },
    openRecipientForm(row) {
      if (row) {
        this.recipientForm = {
          id: row.id,
          notifyType: row.notifyType || 'ADMIN_LOGIN',
          email: row.email || '',
          recipientName: row.recipientName || '',
          enabled: row.enabled == null ? 0 : row.enabled,
          remark: row.remark || ''
        }
      } else {
        this.recipientForm = this.emptyRecipientForm()
      }
      this.recipientDrawer = true
      this.$nextTick(() => {
        if (this.$refs.recipientForm) this.$refs.recipientForm.clearValidate()
      })
    },
    saveRecipient() {
      this.$refs.recipientForm.validate(valid => {
        if (!valid) return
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
      })
    },
    toggleRecipientEnabled(row) {
      const next = row.enabled === 1 ? 0 : 1
      const message = next === 1
        ? `确定启用收件人「${row.email}」？启用后将收到后台登录通知。`
        : `确定停用收件人「${row.email}」？停用后不再收到后台登录通知。`
      this.$confirm(message, `${next === 1 ? '启用' : '停用'}确认`, { type: next === 0 ? 'warning' : 'info' }).then(() => {
        this.recipientTogglingId = row.id
        updateEmailRecipientEnabled(row.id, next).then(res => {
          if (res && Number(res.code) === 200) {
            this.$message.success(next === 1 ? '收件人已启用' : '收件人已停用')
            this.loadRecipients()
          } else {
            this.$message.error((res && res.msg) || '操作失败')
          }
        }).catch(() => {}).finally(() => { this.recipientTogglingId = null })
      }).catch(() => {})
    },
    removeRecipient(row) {
      this.$confirm(`确定删除收件人「${row.email}」？删除后该邮箱将不再收到后台登录通知。`, '删除确认', { type: 'warning' }).then(() => {
        deleteEmailRecipient(row.id).then(res => {
          if (res && Number(res.code) === 200) {
            this.$message.success('删除成功')
            this.loadRecipients()
          } else {
            this.$message.error((res && res.msg) || '删除失败')
          }
        })
      }).catch(() => {})
    },
    openRecipientDetail(row) {
      this.recipientDetail = row
      this.recipientDetailDrawer = true
    },
    editRecipientFromDetail() {
      const row = this.recipientDetail
      this.recipientDetailDrawer = false
      this.openRecipientForm(row)
    }
  }
}
</script>

<style scoped>
.page-alert {
  margin-bottom: 16px;
}
.effective-card {
  margin-bottom: 16px;
  border-left: 4px solid #67c23a;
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
.section-count {
  margin-left: 10px;
  color: #909399;
  font-size: 12px;
}
.section-hint {
  margin: -4px 0 12px;
  color: #909399;
  font-size: 12px;
  line-height: 20px;
}
.effective-body {
  display: flex;
  align-items: flex-start;
}
.effective-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}
.effective-name {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}
.effective-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin-bottom: 8px;
  color: #606266;
  font-size: 13px;
}
.inner-alert {
  margin-bottom: 12px;
}
.name-line {
  display: flex;
  align-items: center;
  gap: 8px;
}
.name-text {
  font-weight: 500;
  color: #303133;
}
.muted {
  color: #909399;
  font-size: 12px;
}
.drawer-body {
  padding: 0 24px 24px;
}
.form-section-title {
  display: flex;
  align-items: center;
  margin: 6px 0 12px;
  padding-bottom: 6px;
  border-bottom: 1px solid #ebeef5;
  font-weight: 600;
  color: #303133;
}
.form-section-title span {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  margin-right: 8px;
  border-radius: 50%;
  background: #409eff;
  color: #fff;
  font-size: 12px;
  font-weight: normal;
}
.provider-tip {
  margin-bottom: 12px;
}
.inline-hint {
  margin-left: 10px;
  color: #909399;
  font-size: 12px;
}
.form-tip {
  margin-top: 4px;
  color: #909399;
  font-size: 12px;
  line-height: 18px;
}
.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid #ebeef5;
}
.form-actions .el-button + .el-button {
  margin-left: 0;
}
.detail-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.detail-title {
  margin-right: 8px;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}
.detail-tip {
  margin-top: 14px;
}
.detail-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 18px;
}
.detail-actions .el-button + .el-button {
  margin-left: 0;
}
.message-config-page >>> .effective-row {
  background-color: #f0f9eb;
}
.message-config-page >>> .el-table .cell {
  line-height: 20px;
}
</style>
