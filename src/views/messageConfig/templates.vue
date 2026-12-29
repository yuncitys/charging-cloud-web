<template>
  <div class="app-container message-config-page">
    <el-alert
      class="page-alert"
      type="info"
      :closable="false"
      show-icon
      title="消息模板配置"
      description="配置自动归属当前登录账号所属租户。模板由运营在阿里云短信/微信/支付宝后台创建并审核后，在此填写模板 ID、签名、跳转与字段映射；短信通道按服务商关联模板，发送时使用当前生效的短信服务商模板。"
    />

    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent="handleFilter">
        <el-form-item label="关键词">
          <el-input
            v-model.trim="filter.keyword"
            clearable
            placeholder="请输入模板ID/名称/备注"
            style="width: 200px;"
            @keyup.enter.native="handleFilter"
            @clear="handleFilter"
          />
        </el-form-item>
        <el-form-item label="通道">
          <el-select v-model="filter.channel" clearable placeholder="全部" style="width: 140px;" @change="handleFilter">
            <el-option v-for="c in channels" :key="c.code" :label="c.label" :value="c.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="事件">
          <el-select v-model="filter.eventCode" clearable filterable placeholder="全部" style="width: 220px;" @change="handleFilter">
            <el-option v-for="e in events" :key="e.code" :label="e.label + '（' + e.code + '）'" :value="e.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="启用状态">
          <el-select v-model="filter.enabled" clearable placeholder="全部" style="width: 120px;" @change="handleFilter">
            <el-option label="启用" :value="1" />
            <el-option label="禁用" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button v-if="can(':message:template:edit')" type="primary" icon="el-icon-plus" @click="openForm()">新增模板</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table
      id="tableBox"
      v-loading="loading"
      :data="list"
      element-loading-text="加载中..."
      fit
      highlight-current-row
      style="width: 100%;"
    >
      <el-table-column label="事件 / 通道" min-width="230">
        <template slot-scope="scope">
          <div class="cell-main">{{ eventLabel(scope.row.eventCode) }}</div>
          <div class="cell-meta">
            <span class="cell-meta__item"><em>事件编码</em>{{ scope.row.eventCode || '-' }}</span>
            <span class="cell-meta__item"><em>通道</em>{{ channelLabel(scope.row.channel) }}</span>
            <span v-if="scope.row.channel === 'SMS'" class="cell-meta__item"><em>服务商</em>{{ providerLabel(scope.row.provider) }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="模板 / 配置" min-width="240">
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.title || scope.row.templateId || '-' }}</div>
          <div class="cell-meta">
            <span v-if="scope.row.title" class="cell-meta__item"><em>模板ID</em>{{ scope.row.templateId || '-' }}</span>
            <span v-if="scope.row.signName" class="cell-meta__item"><em>短信签名</em>{{ scope.row.signName }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="跳转页 / 链接" min-width="210" show-overflow-tooltip>
        <template slot-scope="scope">
          <span class="cell-normal">{{ scope.row.pageUrl || '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90" align="center">
        <template slot-scope="scope">
          <span :class="['cell-normal', scope.row.enabled === 0 ? 'text-warning' : '']">
            {{ scope.row.enabled === 0 ? '禁用' : '启用' }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="更新时间" width="170" align="center">
        <template slot-scope="scope">
          <span class="cell-sub">{{ formatTime(scope.row.updateTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="230" align="right" fixed="right">
        <template slot-scope="scope">
          <div class="op-actions">
            <el-button v-if="can(':message:template:edit')" size="mini" type="primary" @click="openForm(scope.row)">编辑</el-button>
            <el-button v-if="can(':message:template:test')" size="mini" @click="openTest(scope.row)">测试</el-button>
            <el-button v-if="can(':message:template:edit')" size="mini" type="danger" @click="remove(scope.row)">删除</el-button>
          </div>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-document" />
          <p>暂无消息模板</p>
        </div>
      </template>
    </el-table>

    <el-drawer :title="form.id ? '编辑消息模板' : '新增消息模板'" :visible.sync="drawer" size="600px" append-to-body>
      <div class="drawer-body">
        <el-form :model="form" label-width="110px" size="small">
          <el-form-item label="通道">
            <el-select v-model="form.channel" style="width: 100%;" @change="onChannelChange">
              <el-option v-for="c in channels" :key="c.code" :label="c.label + '（' + c.code + '）'" :value="c.code" />
            </el-select>
          </el-form-item>
          <el-form-item v-if="form.channel === 'SMS'" label="短信服务商">
            <el-select v-model="form.provider" filterable allow-create default-first-option placeholder="请选择短信服务商" style="width: 100%;">
              <el-option v-for="p in providerOptions" :key="p.provider" :label="providerLabel(p.provider) + '（' + p.provider + '）'" :value="p.provider" />
            </el-select>
          </el-form-item>
          <el-form-item label="事件">
            <el-select v-model="form.eventCode" filterable style="width: 100%;">
              <el-option v-for="e in events" :key="e.code" :label="e.label + '（' + e.code + '）'" :value="e.code" />
            </el-select>
          </el-form-item>
          <el-form-item label="模板ID">
            <el-input v-model.trim="form.templateId" placeholder="阿里云 TemplateCode / 微信模板ID / 支付宝 user_template_id" />
          </el-form-item>
          <el-form-item v-if="form.channel === 'SMS'" label="短信签名">
            <el-input v-model.trim="form.signName" placeholder="留空取短信服务商默认签名" />
          </el-form-item>
          <el-form-item label="配置名称">
            <el-input v-model.trim="form.title" placeholder="后台展示/备注标题" />
          </el-form-item>
          <el-form-item label="跳转页/链接">
            <el-input v-model.trim="form.pageUrl" placeholder="小程序 page 或公众号 URL，可含 {orderCode} 占位符" />
          </el-form-item>
          <el-form-item label="字段映射">
            <el-input
              v-model="form.fieldMapping"
              type="textarea"
              :rows="9"
              placeholder="JSON，如 {&quot;thing1&quot;:{&quot;source&quot;:&quot;stationName&quot;,&quot;maxLength&quot;:20},&quot;amount2&quot;:{&quot;source&quot;:&quot;totalAmount&quot;,&quot;format&quot;:&quot;money&quot;}}；短信变量映射如 {&quot;orderCode&quot;:&quot;orderCode&quot;}"
            />
          </el-form-item>
          <el-form-item label="启用">
            <el-switch v-model="form.enabled" :active-value="1" :inactive-value="0" />
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model.trim="form.remark" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="save">保存</el-button>
            <el-button @click="drawer = false">取消</el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-drawer>

    <el-dialog title="模板测试发送" :visible.sync="testDialog" width="560px" append-to-body>
      <el-form label-width="100px" size="small">
        <el-form-item label="模板">
          <span>{{ testForm.template ? channelLabel(testForm.template.channel) + ' / ' + testForm.template.eventCode : '' }}</span>
        </el-form-item>
        <el-form-item label="测试目标">
          <el-input v-model.trim="testForm.target" placeholder="手机号 / 微信openid / 公众号openid / 支付宝openid" />
        </el-form-item>
        <el-form-item label="事件参数">
          <el-input v-model="testForm.paramsJson" type="textarea" :rows="6" placeholder="可选，JSON 对象；留空使用默认测试数据" />
        </el-form-item>
        <el-form-item v-if="testForm.result" label="发送结果">
          <el-alert
            :title="testForm.result.success ? '发送成功' : '发送未成功'"
            :type="testForm.result.success ? 'success' : 'warning'"
            :closable="false"
            :description="testResultText(testForm.result)"
          />
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button @click="testDialog = false">关闭</el-button>
        <el-button type="primary" :loading="testLoading" @click="submitTest">发送测试</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import {
  getMessageEvents,
  getSmsConfigs,
  getMessageTemplates,
  saveMessageTemplate,
  deleteMessageTemplate,
  testMessageTemplate
} from '@/api/message/messageConfig'
import { parseTime } from '@/utils/index'
import { channelLabel, eventLabel } from './messageHelpers'

export default {
  name: 'MessageConfigTemplates',
  data() {
    return {
      events: [],
      channels: [],
      smsProviders: [],
      filter: { keyword: '', channel: '', eventCode: '', enabled: '' },
      list: [],
      loading: false,
      drawer: false,
      form: this.emptyForm(),
      testDialog: false,
      testLoading: false,
      testForm: { template: null, target: '', paramsJson: '', result: null }
    }
  },
  computed: {
    providerOptions() {
      if (this.smsProviders && this.smsProviders.length) return this.smsProviders
      return [{ provider: 'ALIYUN', providerName: '阿里云短信' }]
    }
  },
  created() {
    this.loadMeta()
    this.loadList()
  },
  methods: {
    can(perm) {
      return this.btnAuthen && this.btnAuthen.permsVerifAuthention(perm)
    },
    emptyForm() {
      return {
        id: null,
        channel: 'SMS',
        provider: 'ALIYUN',
        eventCode: 'CHARGE_START',
        templateId: '',
        signName: '',
        title: '',
        pageUrl: '',
        fieldMapping: '',
        enabled: 1,
        remark: ''
      }
    },
    formatTime(value) {
      return value ? (parseTime(value) || '-') : '-'
    },
    handleFilter() {
      this.loadList()
    },
    resetFilter() {
      this.filter = { keyword: '', channel: '', eventCode: '', enabled: '' }
      this.loadList()
    },
    channelLabel(code) {
      return channelLabel(this.channels, code)
    },
    eventLabel(code) {
      return eventLabel(this.events, code)
    },
    providerLabel(code) {
      if (!code) return '-'
      const hit = this.providerOptions.find(p => p.provider === code)
      if (hit && hit.providerName) return hit.providerName
      return code
    },
    loadMeta() {
      getMessageEvents().then(res => {
        if (res && Number(res.code) === 200 && res.data) {
          this.events = res.data.events || []
          this.channels = res.data.channels || []
        }
      }).catch(() => {})
      getSmsConfigs().then(res => {
        this.smsProviders = res && Number(res.code) === 200 ? (res.data || []) : []
      }).catch(() => {})
    },
    loadList() {
      this.loading = true
      const params = {
        keyword: this.filter.keyword || undefined,
        channel: this.filter.channel || undefined,
        eventCode: this.filter.eventCode || undefined,
        enabled: this.filter.enabled === '' ? undefined : this.filter.enabled
      }
      getMessageTemplates(params).then(res => {
        this.list = res && Number(res.code) === 200 ? (res.data || []) : []
        if (res && Number(res.code) !== 200) this.$message.error(res.msg || '加载失败')
      }).catch(() => {}).finally(() => { this.loading = false })
    },
    onChannelChange(channel) {
      if (channel !== 'SMS') {
        this.form.provider = ''
      } else if (!this.form.provider) {
        this.form.provider = this.providerOptions[0] ? this.providerOptions[0].provider : 'ALIYUN'
      }
    },
    openForm(row) {
      if (row) {
        this.form = Object.assign({}, row, {
          enabled: row.enabled == null ? 1 : row.enabled,
          provider: row.channel === 'SMS' ? (row.provider || 'ALIYUN') : ''
        })
      } else {
        this.form = this.emptyForm()
        this.onChannelChange(this.form.channel)
      }
      this.drawer = true
    },
    save() {
      if (!this.form.templateId) {
        this.$message.error('请填写模板ID')
        return
      }
      if (this.form.channel === 'SMS' && !this.form.provider) {
        this.$message.error('请选择短信服务商')
        return
      }
      if (this.form.fieldMapping) {
        try {
          const parsed = JSON.parse(this.form.fieldMapping)
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            throw new Error('必须为 JSON 对象')
          }
        } catch (e) {
          this.$message.error('字段映射不是合法 JSON 对象：' + e.message)
          return
        }
      }
      const payload = Object.assign({}, this.form)
      delete payload.tenantId
      saveMessageTemplate(payload).then(res => {
        if (res && Number(res.code) === 200) {
          this.$message.success(res.msg || '保存成功')
          this.drawer = false
          this.loadList()
        } else {
          this.$message.error((res && res.msg) || '保存失败')
        }
      }).catch(() => {})
    },
    remove(row) {
      this.$confirm(`确定删除模板「${row.eventCode} / ${row.channel}」？`, '删除确认', { type: 'warning' }).then(() => {
        deleteMessageTemplate(row.id).then(res => {
          if (res && Number(res.code) === 200) {
            this.$message.success('删除成功')
            this.loadList()
          } else {
            this.$message.error((res && res.msg) || '删除失败')
          }
        })
      }).catch(() => {})
    },
    openTest(row) {
      this.testForm = { template: row, target: '', paramsJson: '', result: null }
      this.testDialog = true
    },
    submitTest() {
      if (!this.testForm.target) {
        this.$message.error('请填写测试目标')
        return
      }
      let params
      if (this.testForm.paramsJson) {
        try {
          params = JSON.parse(this.testForm.paramsJson)
        } catch (e) {
          this.$message.error('事件参数不是合法 JSON')
          return
        }
      }
      this.testLoading = true
      testMessageTemplate(this.testForm.template.id, { target: this.testForm.target, params }).then(res => {
        this.testForm.result = (res && res.data) || { success: false, errorMsg: (res && res.msg) || '发送失败' }
        if (res && Number(res.code) !== 200) {
          this.$message.error(res.msg || '发送失败')
        }
      }).catch(() => {}).finally(() => { this.testLoading = false })
    },
    testResultText(result) {
      if (!result) return ''
      const lines = []
      if (result.skipReason) lines.push('跳过原因：' + result.skipReason)
      if (result.errorCode || result.errorMsg) lines.push('错误：' + [result.errorCode, result.errorMsg].filter(v => v).join(' - '))
      if (result.providerMsgId) lines.push('渠道消息ID：' + result.providerMsgId)
      if (result.renderedParams) lines.push('渲染参数：' + JSON.stringify(result.renderedParams))
      return lines.join('；')
    }
  }
}
</script>

<style scoped>
.page-alert {
  margin-bottom: 16px;
}
.drawer-body {
  padding: 0 24px;
}
</style>
