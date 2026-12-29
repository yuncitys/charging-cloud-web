<template>
  <div class="app-container message-config-page">
    <el-alert
      class="page-alert"
      type="info"
      :closable="false"
      show-icon
      title="三步开启管理员登录邮件提醒"
      description="第一步，在「邮箱服务商配置」中添加并启用一个用于发信的邮箱；第二步，在「通知收件人」中添加并启用需要接收提醒的邮箱；第三步，管理员登录后台时，系统会自动发送提醒邮件。同一账号在同一网络地址下短时间内重复登录，只会发送一次，避免重复打扰。"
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
            <span class="effective-status">生效中</span>
            <span class="effective-name">{{ effectiveConfig.providerName || effectiveConfig.provider }}</span>
            <span class="muted">{{ effectiveConfig.provider }}</span>
            <span v-if="effectiveConfig.fallback" class="cell-sub">使用平台统一配置</span>
          </div>
          <div class="effective-meta">
            <span>发件人：{{ effectiveFrom }}</span>
            <span>发信服务器：{{ effectiveSmtp }}</span>
            <span>优先级：{{ effectiveConfig.priority }}</span>
            <span>防重复提醒：{{ effectiveConfig.dedupeMinutes }} 分钟内同一账号同一网络地址只发一次</span>
          </div>
          <div class="muted">管理员登录后台后，系统会使用这个邮箱给下方已启用的收件人发送提醒；多个邮箱同时启用时，只使用优先级数字最小的那一个。</div>
        </div>
      </div>
      <el-alert
        v-else
        type="warning"
        :closable="false"
        show-icon
        :title="effectiveAlertTitle"
        :description="effectiveAlertDesc"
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
      <div class="section-hint">可以添加多个发信邮箱，系统会自动使用优先级数字最小的已启用邮箱。若不清楚如何填写，可参考新增窗口中的配置提示。</div>

      <el-table
        id="configTableBox"
        v-loading="configLoading"
        :data="configList"
        element-loading-text="加载中..."
        fit
        highlight-current-row
        row-key="id"
        :row-class-name="configRowClass"
        style="width: 100%;"
      >
        <el-table-column label="邮箱服务商 / 状态" min-width="240">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.providerName || scope.row.provider }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>类型</em>{{ scope.row.provider || '-' }}</span>
              <span class="cell-meta__item">
                <em>状态</em>
                <span :class="scope.row.enabled === 1 ? '' : 'text-warning'">{{ scope.row.enabled === 1 ? '已启用' : '已停用' }}</span>
              </span>
              <span class="cell-meta__item"><em>优先级</em>{{ scope.row.priority == null ? '-' : scope.row.priority }}</span>
              <span v-if="isEffectiveConfig(scope.row)" class="cell-meta__item"><em>标记</em>当前生效</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="发件人" min-width="210">
          <template slot-scope="scope">
            <div class="cell-normal">{{ scope.row.fromEmail || '-' }}</div>
            <div class="cell-sub">{{ scope.row.fromName || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="发信服务器 / 防重复" min-width="230">
          <template slot-scope="scope">
            <div class="cell-normal">{{ configText(scope.row, 'smtpHost', '-') }}:{{ configText(scope.row, 'smtpPort', '-') }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>防重复</em>{{ scope.row.dedupeMinutes || 10 }} 分钟</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="更新时间" width="170" align="center">
          <template slot-scope="scope">
            <span class="cell-sub">{{ formatTime(scope.row.updateTime) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="270" align="right" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button size="mini" @click="openConfigDetail(scope.row)">详情</el-button>
              <el-button v-if="can(':message:email:edit')" size="mini" type="primary" @click="openConfigForm(scope.row)">编辑</el-button>
              <el-button
                v-if="can(':message:email:edit')"
                size="mini"
                :loading="configTogglingId === scope.row.id"
                @click="toggleConfigEnabled(scope.row)"
              >{{ scope.row.enabled === 1 ? '停用' : '启用' }}</el-button>
              <el-button v-if="can(':message:email:edit')" size="mini" type="danger" @click="removeConfig(scope.row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-message" />
            <p>暂无发信邮箱，点击右上角「新增邮箱服务商」开始配置</p>
          </div>
        </template>
      </el-table>
    </el-card>

    <el-card shadow="never" class="section-card">
      <div slot="header" class="section-header">
        <div>
          <span class="section-title">通知收件人</span>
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
        id="recipientTableBox"
        v-loading="recipientLoading"
        :data="recipientList"
        element-loading-text="加载中..."
        fit
        highlight-current-row
        row-key="id"
        style="width: 100%;"
      >
        <el-table-column label="收件人 / 状态" min-width="280">
          <template slot-scope="scope">
            <div class="cell-main">{{ scope.row.email || '-' }}</div>
            <div class="cell-meta">
              <span class="cell-meta__item"><em>名称</em>{{ scope.row.recipientName || '-' }}</span>
              <span class="cell-meta__item"><em>通知类型</em>{{ notifyTypeLabel(scope.row.notifyType) }}</span>
              <span class="cell-meta__item">
                <em>状态</em>
                <span :class="scope.row.enabled === 1 ? '' : 'text-warning'">{{ scope.row.enabled === 1 ? '已启用' : '已停用' }}</span>
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="备注" min-width="220" show-overflow-tooltip>
          <template slot-scope="scope">
            <span class="cell-normal">{{ scope.row.remark || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="更新时间" width="170" align="center">
          <template slot-scope="scope">
            <span class="cell-sub">{{ formatTime(scope.row.updateTime) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="270" align="right" fixed="right">
          <template slot-scope="scope">
            <div class="op-actions">
              <el-button size="mini" @click="openRecipientDetail(scope.row)">详情</el-button>
              <el-button v-if="can(':message:email:edit')" size="mini" type="primary" @click="openRecipientForm(scope.row)">编辑</el-button>
              <el-button
                v-if="can(':message:email:edit')"
                size="mini"
                :loading="recipientTogglingId === scope.row.id"
                @click="toggleRecipientEnabled(scope.row)"
              >{{ scope.row.enabled === 1 ? '停用' : '启用' }}</el-button>
              <el-button v-if="can(':message:email:edit')" size="mini" type="danger" @click="removeRecipient(scope.row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
        <template slot="empty">
          <div class="empty-block">
            <i class="el-icon-user" />
            <p>暂无收件人，点击右上角「新增收件人」添加需要接收通知的邮箱</p>
          </div>
        </template>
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
          :title="configForm.id ? '修改说明' : '填写说明'"
          :description="configForm.id ? '修改后保存即可；密码不想修改时留空或保持一串星号，不会覆盖原密码。' : '带 * 的为必填项。保存后还需要在列表中点击「启用」，这个邮箱才会用于发送提醒。'"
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

          <div class="form-section-title"><span>3</span> 发信服务器（SMTP）</div>
          <el-alert class="provider-tip" type="info" :closable="false" show-icon title="配置提示" :description="providerTip" />
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="SMTP 服务器地址" prop="smtpHost">
                <el-input v-model.trim="configForm.smtpHost" placeholder="如：smtp.exmail.qq.com（可向邮箱服务商获取）" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="SMTP 端口" prop="smtpPort">
                <el-input v-model.trim="configForm.smtpPort" placeholder="常用 465（SSL）或 587（STARTTLS）" />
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

          <div class="form-section-title"><span>4</span> 发送与防重复提醒</div>
          <el-form-item label="重复登录合并时间（分钟）" prop="dedupeMinutes">
            <el-input-number v-model="configForm.dedupeMinutes" :min="1" :max="1440" controls-position="right" />
            <span class="inline-hint">同一账号在同一网络地址下，这段时间内重复登录只发送一封，建议 5～10 分钟</span>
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
              <el-option label="后台登录提醒" value="ADMIN_LOGIN" />
            </el-select>
            <div class="form-tip">目前用于管理员登录后台时的提醒，后续新增其他通知类型会出现在这里。</div>
          </el-form-item>
          <el-form-item label="启用状态">
            <el-switch v-model="recipientForm.enabled" :active-value="1" :inactive-value="0" />
            <span class="inline-hint">{{ recipientForm.enabled === 1 ? '保存后会接收所选通知' : '仅保存，不接收通知' }}</span>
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
          <div class="cell-meta">
            <span v-if="isEffectiveConfig(configDetail)" class="cell-meta__item"><em>标记</em>当前生效</span>
            <span class="cell-meta__item"><em>状态</em>{{ configDetail.enabled === 1 ? '已启用' : '已停用' }}</span>
          </div>
        </div>
        <div class="detail-card">
          <div class="detail-card-title">基础信息</div>
          <div class="detail-grid">
            <div class="detail-item">
              <span class="detail-label">归属范围</span>
              <span class="detail-value">{{ tenantLabel(configDetail.tenantId) }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">优先级</span>
              <span class="detail-value">{{ configDetail.priority }}（数字越小越优先）</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">发件人邮箱</span>
              <span class="detail-value">{{ configDetail.fromEmail || '-' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">发件人名称</span>
              <span class="detail-value">{{ configDetail.fromName || '-' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">防重复提醒间隔</span>
              <span class="detail-value">{{ configDetail.dedupeMinutes || 10 }} 分钟（同一账号同一网络地址内只发一封）</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">更新时间</span>
              <span class="detail-value">{{ formatTime(configDetail.updateTime) }}</span>
            </div>
            <div class="detail-item detail-item--full">
              <span class="detail-label">备注</span>
              <span class="detail-value">{{ configDetail.remark || '-' }}</span>
            </div>
          </div>
        </div>
        <div class="detail-card">
          <div class="detail-card-title">发信服务器</div>
          <div class="detail-grid">
            <div class="detail-item">
              <span class="detail-label">服务器地址</span>
              <span class="detail-value">{{ configText(configDetail, 'smtpHost', '-') }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">端口</span>
              <span class="detail-value">{{ configText(configDetail, 'smtpPort', '-') }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">登录账号</span>
              <span class="detail-value">{{ configText(configDetail, 'username', '-') }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">密码 / 授权码</span>
              <span class="detail-value">{{ configText(configDetail, 'password', '未设置') }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">加密方式</span>
              <span class="detail-value">{{ configEncryptText(configDetail) }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">连接超时 / 发送超时</span>
              <span class="detail-value">{{ configText(configDetail, 'connectionTimeout', '10000') }} / {{ configText(configDetail, 'writeTimeout', '10000') }} 毫秒</span>
            </div>
          </div>
        </div>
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
          <div class="cell-meta">
            <span class="cell-meta__item"><em>状态</em>{{ recipientDetail.enabled === 1 ? '已启用' : '已停用' }}</span>
          </div>
        </div>
        <div class="detail-card">
          <div class="detail-card-title">收件人信息</div>
          <div class="detail-grid">
            <div class="detail-item detail-item--full">
              <span class="detail-label">收件人邮箱</span>
              <span class="detail-value">{{ recipientDetail.email || '-' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">收件人名称</span>
              <span class="detail-value">{{ recipientDetail.recipientName || '-' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">通知类型</span>
              <span class="detail-value">{{ notifyTypeLabel(recipientDetail.notifyType) }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">归属范围</span>
              <span class="detail-value">{{ tenantLabel(recipientDetail.tenantId) }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">更新时间</span>
              <span class="detail-value">{{ formatTime(recipientDetail.updateTime) }}</span>
            </div>
            <div class="detail-item detail-item--full">
              <span class="detail-label">备注</span>
              <span class="detail-value">{{ recipientDetail.remark || '-' }}</span>
            </div>
          </div>
        </div>
        <div class="detail-card">
          <div class="detail-card-title">发信说明</div>
          <div class="detail-card-text">{{ recipientUsageText }}</div>
        </div>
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
import { parseTime } from '@/utils/index'

const PROVIDER_DEFAULTS = {
  SMTP: { host: '', port: '465', ssl: true, starttls: false },
  QQ_MAIL: { host: 'smtp.qq.com', port: '465', ssl: true, starttls: false },
  NETEASE_MAIL: { host: 'smtp.163.com', port: '465', ssl: true, starttls: false },
  ALIYUN_MAIL: { host: 'smtp.aliyun.com', port: '465', ssl: true, starttls: false },
  TENCENT_EXMAIL: { host: 'smtp.exmail.qq.com', port: '465', ssl: true, starttls: false },
  OTHER_SMTP: { host: '', port: '465', ssl: true, starttls: false }
}

const PROVIDER_TIPS = {
  SMTP: '请向邮箱服务商确认发信服务器地址、端口和授权码。常用配置：端口 465 开启 SSL，或端口 587 开启 STARTTLS。',
  QQ_MAIL: 'QQ 邮箱：服务器地址一般填 smtp.qq.com，端口填 465 并开启 SSL；密码处填写 QQ 邮箱生成的「授权码」，不是 QQ 登录密码。',
  NETEASE_MAIL: '网易邮箱：服务器地址一般填 smtp.163.com，端口填 465 并开启 SSL；密码处填写邮箱授权码或客户端专用密码。',
  ALIYUN_MAIL: '阿里云邮箱：服务器地址一般填 smtp.aliyun.com，端口填 465 并开启 SSL；密码处填写邮箱密码或客户端专用密码。',
  TENCENT_EXMAIL: '腾讯企业邮：服务器地址一般填 smtp.exmail.qq.com，端口填 465 并开启 SSL；密码处填写邮箱密码或客户端专用密码。',
  OTHER_SMTP: '其他邮箱：请向邮箱服务商确认发信服务器地址、端口、加密方式和授权码。常用配置：端口 465 开启 SSL，或端口 587 开启 STARTTLS。'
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
        smtpHost: [{ required: true, message: '请填写 SMTP 服务器地址', trigger: 'blur' }],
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
    effectiveAlertTitle() {
      const reason = (this.effectiveConfig && this.effectiveConfig.reason) || ''
      return reason.indexOf('停用') >= 0 ? '当前发信邮箱都已停用' : '还没有添加发信邮箱'
    },
    effectiveAlertDesc() {
      const reason = (this.effectiveConfig && this.effectiveConfig.reason) || ''
      if (reason.indexOf('停用') >= 0) {
        return '请在下方「邮箱服务商配置」中启用一个邮箱；如果使用的是平台统一配置，请联系平台管理员启用。'
      }
      return '请先在下方「邮箱服务商配置」中添加并启用一个邮箱，否则管理员登录后台时不会发送提醒邮件。'
    },
    recipientAlertTitle() {
      if (this.effectiveConfig.configured) {
        return `当前发信邮箱：${this.effectiveConfig.providerName || this.effectiveConfig.provider}`
      }
      return '暂时没有可用的发信邮箱'
    },
    recipientAlertDesc() {
      if (this.effectiveConfig.configured) {
        const source = this.effectiveConfig.fallback ? '当前使用的是平台统一配置的发信邮箱。' : ''
        return `下方已启用的收件人都会通过这个邮箱接收通知，不需要逐个绑定发信邮箱。${source}平台统一设置的收件人与本单位的收件人会合并发送；如果没有任何已启用的收件人，则不会发送提醒。`
      }
      return '请先在上方「邮箱服务商配置」中添加并启用一个发信邮箱，否则即使添加了收件人也不会发送提醒。'
    },
    recipientUsageText() {
      if (!this.effectiveConfig.configured) {
        return '当前还没有可用的发信邮箱，请先添加并启用一个发信邮箱，否则系统不会向该收件人发送提醒。'
      }
      const name = this.effectiveConfig.providerName || this.effectiveConfig.provider
      const from = this.effectiveConfig.fromEmail ? `，发件人为 ${this.effectiveConfig.fromEmail}` : ''
      if (this.recipientDetail.enabled !== 1) {
        return `该收件人当前已停用，暂不会收到通知。启用后，系统会使用「${name}」作为发信邮箱${from}，向 ${this.recipientDetail.email || '该收件人'} 发送通知。所有收件人共用当前生效的发信邮箱，不需要单独设置。`
      }
      return `发送提醒时，系统会使用「${name}」作为发信邮箱${from}，向 ${this.recipientDetail.email || '该收件人'} 发送通知。所有收件人共用当前生效的发信邮箱，不需要单独设置。`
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
    formatTime(value) {
      return value ? (parseTime(value) || '-') : '-'
    },
    tenantLabel(tenantId) {
      if (tenantId == null || tenantId === '') return '-'
      return tenantId === '0' ? '平台统一配置' : '本单位配置'
    },
    configText(row, key, fallback) {
      return row && row.config && row.config[key] ? row.config[key] : fallback
    },
    configEncryptText(row) {
      const config = (row && row.config) || {}
      const parse = value => {
        if (value === true || value === 'true' || value === '1') return true
        if (value === false || value === 'false' || value === '0') return false
        return null
      }
      const ssl = parse(config.sslEnabled)
      const starttls = parse(config.starttlsEnabled)
      if (ssl === null && starttls === null) return '-'
      if (ssl === true && starttls === true) return 'SSL + STARTTLS'
      if (ssl === true) return 'SSL 加密'
      if (starttls === true) return 'STARTTLS 加密'
      return '不加密'
    },
    notifyTypeLabel(type) {
      if (type === 'ADMIN_LOGIN') return '后台登录提醒'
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
        this.$message.warning('这个邮箱还缺少发件人邮箱、服务器地址或端口，请先点击「编辑」补充完整后再启用')
        return
      }
      const name = row.providerName || row.provider
      let message = `确定启用「${name}」吗？如果它的优先级数字最小，就会成为当前使用的发信邮箱。`
      if (next === 0) {
        message = this.isEffectiveConfig(row)
          ? `「${name}」是当前正在使用的发信邮箱，停用后会自动改用其他已启用的邮箱；如果没有其他可用邮箱，管理员登录时将不再发送提醒。确定停用吗？`
          : `确定停用「${name}」吗？停用后该邮箱不再用于发送提醒。`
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
      const extra = this.isEffectiveConfig(row) ? '该邮箱当前正在使用，删除后会自动改用其他已启用的邮箱；如果没有其他可用邮箱，登录提醒将暂停发送。' : ''
      this.$confirm(`确定删除「${name}」吗？${extra}`, '删除确认', { type: 'warning' }).then(() => {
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
        ? `确定启用收件人「${row.email}」吗？启用后会收到所选类型的通知。`
        : `确定停用收件人「${row.email}」吗？停用后该邮箱不再收到通知。`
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
      this.$confirm(`确定删除收件人「${row.email}」吗？删除后该邮箱将不再收到通知。`, '删除确认', { type: 'warning' }).then(() => {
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
.effective-status {
  color: #07b161;
  font-size: 13px;
  font-weight: 600;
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
.detail-card {
  margin-bottom: 14px;
  padding: 14px 16px 16px;
  background: #f7f8fa;
  border: 1px solid #eef0f4;
  border-radius: 8px;
}
.detail-card-title {
  margin-bottom: 12px;
  color: #303133;
  font-size: 14px;
  font-weight: 600;
}
.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 12px;
}
.detail-item {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 10px 12px;
  background: #fff;
  border: 1px solid #edf0f5;
  border-radius: 6px;
}
.detail-item--full {
  grid-column: 1 / -1;
}
.detail-label {
  margin-bottom: 4px;
  color: #909399;
  font-size: 12px;
}
.detail-value {
  color: #303133;
  font-size: 13px;
  line-height: 20px;
  word-break: break-all;
}
.detail-card-text {
  color: #606266;
  font-size: 13px;
  line-height: 22px;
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
