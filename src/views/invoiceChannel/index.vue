<template>
  <div class="app-container">
    <el-alert
      class="page-alert"
      type="info"
      :closable="false"
      show-icon
      title="开票渠道配置"
      description="这里是平台对接开票服务商的配置（服务地址、平台编码、密钥）。每个渠道配一套凭据，多个商户可以共用同一个渠道；新增入驻商户时不用再配渠道，只要给商户选好渠道、填好税率即可。"
    />

    <div class="filter-container list-filter">
      <el-form :inline="true" size="small" class="filter-form" @submit.native.prevent>
        <el-form-item>
          <el-button v-if="btnAuthen.permsVerifAuthention(':invoiceChannel:save')" type="primary" icon="el-icon-plus" @click="openForm()">新增渠道</el-button>
          <el-button icon="el-icon-key" @click="$router.push('/finance/invoiceLoginConfig')">渠道登录授权</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':invoiceChannel:save')" icon="el-icon-refresh" @click="handleReencrypt">批量升级凭据</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-table v-loading="listLoading" :data="list" element-loading-text="加载中..." fit highlight-current-row style="width: 100%;">
      <el-table-column label="渠道 / 类型" min-width="210">
        <template slot-scope="scope">
          <div class="cell-main">{{ scope.row.channelName || '-' }}</div>
          <div class="cell-meta">
            <span class="cell-meta__item"><em>类型</em>{{ providerText(scope.row.providerType) }}</span>
            <span class="cell-meta__item"><em>平台编码</em>{{ scope.row.platformCode || '-' }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="授权模式 / 凭据" min-width="210">
        <template slot="header">
          授权模式 / 凭据
          <el-tooltip effect="dark" placement="top" content="凭据直连（票通）：平台账号凭据可直接开票；需企业授权（数电）：需在「渠道登录授权」为每个销方税号完成一次登录/授权。凭据为渠道接入密钥，保存后加密入库，列表只展示脱敏串；编辑时留空表示不修改。">
            <i class="el-icon-warning-outline hint-icon" />
          </el-tooltip>
        </template>
        <template slot-scope="scope">
          <div class="cell-normal">{{ scope.row.authMode === 2 ? '需企业授权' : '凭据直连' }}</div>
          <div class="cell-sub">{{ scope.row.credentialMask || '-' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="支持纳税人" min-width="180">
        <template slot="header">
          支持纳税人
          <el-tooltip effect="dark" placement="top" content="该渠道可服务的纳税人性质；商户档案的纳税人性质必须在范围内，否则建档时会被拒绝。">
            <i class="el-icon-warning-outline hint-icon" />
          </el-tooltip>
        </template>
        <template slot-scope="scope">
          <span class="cell-normal">{{ taxpayerText(scope.row.supportTaxpayerTypes) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="默认" width="80" align="center">
        <template slot-scope="scope">
          <span v-if="scope.row.isDefault === 1" class="cell-normal">默认</span>
          <span v-else class="cell-sub">-</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90" align="center">
        <template slot-scope="scope">
          <span class="cell-normal">
            {{ scope.row.status === 0 ? '启用' : '停用' }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="240" align="right" fixed="right">
        <template slot-scope="scope">
          <div class="op-actions">
            <el-button v-if="btnAuthen.permsVerifAuthention(':invoiceChannel:save')" type="primary" size="mini" @click="openForm(scope.row)">编辑</el-button>
            <el-button v-if="btnAuthen.permsVerifAuthention(':invoiceChannel:view')" size="mini" @click="handleCheck(scope.row)">自检</el-button>
            <el-button
              v-if="btnAuthen.permsVerifAuthention(':invoiceChannel:toggle')"
              :type="scope.row.status === 0 ? 'danger' : 'success'"
              size="mini"
              @click="handleToggle(scope.row)"
            >{{ scope.row.status === 0 ? '停用' : '启用' }}</el-button>
          </div>
        </template>
      </el-table-column>
      <template slot="empty">
        <div class="empty-block">
          <i class="el-icon-document" />
          <p>暂无开票渠道</p>
        </div>
      </template>
    </el-table>

    <div class="pagination-container">
      <el-pagination
        :current-page="listQuery.page"
        :page-sizes="[10,20,30,50]"
        :page-size="listQuery.limit"
        :total="total"
        background
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <el-drawer :title="form.id ? '编辑渠道' : '新增渠道'" :visible.sync="drawerVisible" direction="rtl" size="46%" append-to-body>
      <div style="padding: 0 24px;">
        <el-form ref="form" :model="form" :rules="rules" label-width="130px" size="small">
          <el-form-item label="渠道名称" prop="channelName">
            <el-input v-model="form.channelName" placeholder="如：票通-平台主账号" />
          </el-form-item>
          <el-form-item label="渠道类型" prop="providerType">
            <el-select v-model="form.providerType" style="width: 100%">
              <el-option :value="4" label="票通" />
              <el-option :value="3" label="旺企数电" />
              <el-option :value="1" label="诺诺（未接入）" :disabled="true" />
              <el-option :value="2" label="旺企税控（未接入）" :disabled="true" />
            </el-select>
          </el-form-item>
          <el-form-item label="授权模式">
            <el-radio-group v-model="form.authMode">
              <el-radio :label="1">凭据直连</el-radio>
              <el-radio :label="2">需企业授权（数电）</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="平台编码">
            <el-input v-model="form.platformCode" placeholder="票通 OpenApi platformCode" />
          </el-form-item>
          <el-form-item label="平台简称">
            <el-input v-model="form.platformAlias" placeholder="用于发票流水号前缀" />
          </el-form-item>
          <el-form-item label="API 地址">
            <el-input v-model="form.apiUrl" placeholder="留空取 Nacos invoice.pt.url.*" />
          </el-form-item>
          <el-form-item label="回调地址">
            <el-input v-model="form.callbackUrl" />
          </el-form-item>
          <el-form-item label="渠道凭据">
            <template slot="label">
              渠道凭据
              <el-tooltip effect="dark" placement="top" content="票通填 JSON：{&quot;password&quot;:&quot;3DES密钥&quot;,&quot;privateKey&quot;:&quot;RSA私钥&quot;}；保存后 AES 加密入库，编辑留空表示不修改。">
                <i class="el-icon-warning-outline hint-icon" />
              </el-tooltip>
            </template>
            <el-input
              v-model="credential"
              type="textarea"
              :rows="4"
              :placeholder="credentialPlaceholder"
            />
          </el-form-item>
          <el-form-item label="支持纳税人">
            <el-checkbox-group v-model="taxpayerSelected">
              <el-checkbox :label="1">小规模纳税人</el-checkbox>
              <el-checkbox :label="2">一般纳税人</el-checkbox>
            </el-checkbox-group>
          </el-form-item>
          <el-form-item label="设为默认">
            <el-switch v-model="form.isDefault" :active-value="1" :inactive-value="0" />
          </el-form-item>
        </el-form>
        <div style="text-align: right;margin-top: 20px;">
          <el-button @click="drawerVisible = false">取消</el-button>
          <el-button v-if="btnAuthen.permsVerifAuthention(':invoiceChannel:save')" type="primary" @click="handleSave">保存</el-button>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import { channelPage, channelSave, channelToggle, channelCheck, channelReencrypt } from '@/api/merchant/invoiceProfile'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'invoiceChannel',
  data() {
    return {
      listLoading: false,
      list: [],
      total: 0,
      listQuery: { page: 1, limit: 10 },
      drawerVisible: false,
      credential: '',
      taxpayerSelected: [],
      form: {},
      rules: {
        channelName: [{ required: true, message: '请输入渠道名称', trigger: 'blur' }],
        providerType: [{ required: true, message: '请选择渠道类型', trigger: 'change' }]
      }
    }
  },
  computed: {
    credentialPlaceholder() {
      if (this.form.id) {
        return '留空表示不修改（已保存：' + (this.form.credentialMask || '已加密') + '）'
      }
      return 'JSON：{"password":"3DES密钥","privateKey":"RSA私钥"}'
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.listLoading = true
      channelPage(this.listQuery).then(res => {
        this.list = (res && res.data) || []
        this.total = (res && res.count) || 0
      }).finally(() => { this.listLoading = false })
    },
    handleSizeChange(size) {
      this.listQuery.limit = size
      this.getList()
    },
    handleCurrentChange(page) {
      this.listQuery.page = page
      this.getList()
    },
    openForm(row) {
      this.credential = ''
      if (row) {
        this.form = Object.assign({}, row, { isDefault: row.isDefault || 0, authMode: row.authMode || 1 })
        this.taxpayerSelected = row.supportTaxpayerTypes
          ? String(row.supportTaxpayerTypes).split(',').map(v => Number(v)).filter(v => v)
          : []
      } else {
        this.form = { providerType: 4, authMode: 1, isDefault: 0, status: 0 }
        this.taxpayerSelected = []
      }
      this.drawerVisible = true
    },
    handleSave() {
      this.$refs.form.validate(valid => {
        if (!valid) return
        const payload = Object.assign({}, this.form)
        payload.supportTaxpayerTypes = this.taxpayerSelected.length ? this.taxpayerSelected.join(',') : null
        channelSave(payload, this.credential || null, null).then(res => {
          this.$message.success(res.msg || '保存成功')
          this.drawerVisible = false
          this.getList()
        })
      })
    },
    /** 密钥轮换后：用当前密钥把全部渠道凭据重新加密一遍 */
    handleReencrypt() {
      this.$confirm('将用当前密钥重新加密所有渠道凭据（密钥轮换后使用），确认继续？', '批量升级凭据', { type: 'warning' }).then(() => {
        channelReencrypt().then(res => {
          this.$alert(res.msg || '升级完成', '升级结果', {
            type: (res.data && res.data.failed && res.data.failed.length) ? 'warning' : 'success'
          })
          this.getList()
        })
      }).catch(() => {})
    },
    /** 渠道配置自检：凭据能否解密、必填项是否齐全 */
    handleCheck(row) {
      channelCheck(row.id).then(res => {
        const data = (res && res.data) || {}
        if (data.passed) {
          this.$alert(res.msg || '自检通过', '自检结果', { type: 'success' })
          return
        }
        this.$alert(
          '<div>' + (res.msg || '') + '</div><div style="color:#909399;margin-top:8px;">修复后建议重新保存一次渠道配置。</div>',
          '自检结果',
          { type: 'warning', dangerouslyUseHTMLString: true }
        )
      })
    },
    handleToggle(row) {
      const enable = row.status !== 0
      this.$confirm('确认' + (enable ? '启用' : '停用') + '该渠道？', '提示', { type: 'warning' }).then(() => {
        channelToggle(row.id, enable).then(res => {
          this.$message.success(res.msg || '操作成功')
          this.getList()
        })
      }).catch(() => {})
    },
    /** 支持纳税人：1 小规模、2 一般纳税人；空=不限 */
    taxpayerText(value) {
      if (!value) return '不限'
      const label = { 1: '小规模纳税人', 2: '一般纳税人' }
      return String(value).split(',')
        .map(v => v.trim())
        .filter(v => v)
        .map(v => label[v] || ('未知(' + v + ')'))
        .join('、')
    },
    providerText(type) {
      const map = { 1: '诺诺', 2: '旺企税控', 3: '旺企数电', 4: '票通' }
      return map[type] || '-'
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
