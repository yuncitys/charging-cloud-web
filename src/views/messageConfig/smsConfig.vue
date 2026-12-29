<template>
  <div class="app-container message-config-page">
    <el-alert
      class="page-alert"
      type="info"
      :closable="false"
      show-icon
      title="短信服务商配置"
      description="短信服务商配置已独立到 t_sms_channel_config，支持后续接入电信/移动/联通/阿里云等多家服务商；同一租户可配置多个服务商，按优先级从小到大选用启用的服务商，模板配置中按服务商关联对应模板。"
    />

    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent="handleFilter">
        <el-form-item label="服务商">
          <el-input
            v-model.trim="filter.keyword"
            clearable
            placeholder="请输入服务商名称/编码"
            style="width: 200px;"
            @keyup.enter.native="handleFilter"
            @clear="handleFilter"
          />
        </el-form-item>
        <el-form-item class="filter-actions">
          <el-button type="primary" icon="el-icon-search" @click="handleFilter">查询</el-button>
          <el-button icon="el-icon-refresh-left" @click="resetFilter">重置</el-button>
          <el-button v-if="can(':message:channel:edit')" type="primary" icon="el-icon-plus" @click="openForm()">新增短信服务商</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table
      id="tableBox"
      v-loading="loading"
      :data="filteredList"
      element-loading-text="加载中..."
      fit
      highlight-current-row
      style="width: 100%;"
    >
      <el-table-column label="服务商 / 签名" min-width="230">
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.providerName || scope.row.provider }}</div>
          <div class="cell-meta cell-meta--stack">
            <span class="cell-meta__item"><em>编码</em>{{ scope.row.provider || '-' }}</span>
            <span class="cell-meta__item"><em>默认签名</em>{{ scope.row.signName || '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="接入配置" min-width="260">
        <template slot-scope="scope">
          <div class="cell-meta cell-meta--stack">
            <span class="cell-meta__item"><em>AccessKeyId</em>{{ (scope.row.config && scope.row.config.accessKeyId) || '-' }}</span>
            <span class="cell-meta__item"><em>Endpoint</em>{{ (scope.row.config && scope.row.config.endpoint) || 'dysmsapi.aliyuncs.com' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="优先级" width="90" align="center">
        <template slot-scope="scope">
          <span class="cell-normal">{{ scope.row.priority == null ? '-' : scope.row.priority }}</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90" align="center">
        <template slot-scope="scope">
          <span :class="['cell-normal', scope.row.enabled === 1 ? '' : 'text-warning']">
            {{ scope.row.enabled === 1 ? '启用' : '禁用' }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="更新时间" width="170" align="center">
        <template slot-scope="scope">
          <span class="cell-sub">{{ formatTime(scope.row.updateTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160" align="right" fixed="right">
        <template slot-scope="scope">
          <div class="op-actions">
            <el-button v-if="can(':message:channel:edit')" size="mini" type="primary" @click="openForm(scope.row)">编辑</el-button>
            <el-button v-if="can(':message:channel:edit')" size="mini" type="danger" @click="remove(scope.row)">删除</el-button>
          </div>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-chat-dot-square" />
          <p>暂无短信服务商</p>
        </div>
      </template>
    </el-table>

    <el-drawer :title="form.id ? '编辑短信服务商' : '新增短信服务商'" :visible.sync="drawer" size="560px" append-to-body>
      <div class="drawer-body">
        <el-form :model="form" label-width="120px" size="small">
          <el-form-item label="服务商">
            <el-select v-model="form.provider" filterable allow-create default-first-option style="width: 100%;">
              <el-option label="阿里云短信（ALIYUN）" value="ALIYUN" />
              <el-option label="腾讯云短信（TENCENT）" value="TENCENT" />
              <el-option label="华为云短信（HUAWEI）" value="HUAWEI" />
              <el-option label="移动云短信（CMCC）" value="CMCC" />
              <el-option label="联通短信（CUCC）" value="CUCC" />
              <el-option label="电信短信（CTCC）" value="CTCC" />
            </el-select>
          </el-form-item>
          <el-form-item label="服务商名称">
            <el-input v-model.trim="form.providerName" placeholder="如：阿里云短信" />
          </el-form-item>
          <el-form-item label="启用">
            <el-switch v-model="form.enabled" :active-value="1" :inactive-value="0" />
          </el-form-item>
          <el-form-item label="优先级">
            <el-input-number v-model="form.priority" :min="1" :max="999" />
            <span class="muted" style="margin-left: 8px;">越小越优先</span>
          </el-form-item>
          <el-form-item label="默认短信签名">
            <el-input v-model.trim="form.signName" />
          </el-form-item>
          <el-form-item label="AccessKeyId">
            <el-input v-model.trim="form.accessKeyId" placeholder="阿里云 AccessKeyId；其他服务商可用扩展 JSON" />
          </el-form-item>
          <el-form-item label="AccessKeySecret">
            <el-input v-model.trim="form.accessKeySecret" placeholder="已脱敏，留空/保持******表示不修改" />
          </el-form-item>
          <el-form-item label="Endpoint">
            <el-input v-model.trim="form.endpoint" placeholder="dysmsapi.aliyuncs.com" />
          </el-form-item>
          <el-form-item label="其他配置JSON">
            <el-input v-model="form.extraConfigJson" type="textarea" :rows="4" placeholder="可选，JSON 对象，用于其他服务商扩展字段" />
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
  </div>
</template>

<script>
import { getSmsConfigs, saveSmsConfig, deleteSmsConfig } from '@/api/message/messageConfig'
import { parseTime } from '@/utils/index'

export default {
  name: 'MessageConfigSms',
  data() {
    return {
      filter: { keyword: '' },
      list: [],
      loading: false,
      drawer: false,
      form: this.emptyForm()
    }
  },
  computed: {
    filteredList() {
      const keyword = (this.filter.keyword || '').trim().toLowerCase()
      if (!keyword) return this.list
      return (this.list || []).filter(row => {
        return [row.providerName, row.provider, row.signName].some(value => {
          return String(value || '').toLowerCase().indexOf(keyword) !== -1
        })
      })
    }
  },
  created() {
    this.loadList()
  },
  methods: {
    can(perm) {
      return this.btnAuthen && this.btnAuthen.permsVerifAuthention(perm)
    },
    formatTime(value) {
      return value ? (parseTime(value) || '-') : '-'
    },
    handleFilter() {
      this.loadList()
    },
    resetFilter() {
      this.filter = { keyword: '' }
      this.loadList()
    },
    emptyForm() {
      return {
        id: null,
        provider: 'ALIYUN',
        providerName: '阿里云短信',
        enabled: 1,
        priority: 10,
        signName: '',
        accessKeyId: '',
        accessKeySecret: '',
        endpoint: 'dysmsapi.aliyuncs.com',
        extraConfigJson: '',
        remark: ''
      }
    },
    loadList() {
      this.loading = true
      getSmsConfigs().then(res => {
        this.list = res && Number(res.code) === 200 ? (res.data || []) : []
      }).catch(() => {}).finally(() => { this.loading = false })
    },
    openForm(row) {
      if (row) {
        const config = row.config || {}
        const commonKeys = ['accessKeyId', 'accessKeySecret', 'endpoint']
        const extra = {}
        Object.keys(config).forEach(k => {
          if (commonKeys.indexOf(k) === -1) extra[k] = config[k]
        })
        this.form = {
          id: row.id,
          provider: row.provider || 'ALIYUN',
          providerName: row.providerName || '',
          enabled: row.enabled == null ? 1 : row.enabled,
          priority: row.priority == null ? 10 : row.priority,
          signName: row.signName || '',
          accessKeyId: config.accessKeyId || '',
          accessKeySecret: config.accessKeySecret || '',
          endpoint: config.endpoint || '',
          extraConfigJson: Object.keys(extra).length ? JSON.stringify(extra, null, 2) : '',
          remark: row.remark || ''
        }
      } else {
        this.form = this.emptyForm()
      }
      this.drawer = true
    },
    save() {
      if (!this.form.provider) {
        this.$message.error('请选择服务商')
        return
      }
      let extra = {}
      if (this.form.extraConfigJson) {
        try {
          extra = JSON.parse(this.form.extraConfigJson)
          if (!extra || typeof extra !== 'object' || Array.isArray(extra)) {
            throw new Error('必须为 JSON 对象')
          }
        } catch (e) {
          this.$message.error('其他配置不是合法 JSON 对象：' + e.message)
          return
        }
      }
      const config = Object.assign({}, extra, {
        accessKeyId: this.form.accessKeyId,
        accessKeySecret: this.form.accessKeySecret,
        endpoint: this.form.endpoint
      })
      const payload = {
        id: this.form.id,
        provider: this.form.provider,
        providerName: this.form.providerName,
        enabled: this.form.enabled,
        priority: this.form.priority,
        signName: this.form.signName,
        remark: this.form.remark,
        config
      }
      saveSmsConfig(payload).then(res => {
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
      this.$confirm(`确定删除短信服务商「${row.providerName || row.provider}」？`, '删除确认', { type: 'warning' }).then(() => {
        deleteSmsConfig(row.id).then(res => {
          if (res && Number(res.code) === 200) {
            this.$message.success('删除成功')
            this.loadList()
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
.muted {
  color: #909399;
  font-size: 12px;
}
.drawer-body {
  padding: 0 24px;
}
</style>
