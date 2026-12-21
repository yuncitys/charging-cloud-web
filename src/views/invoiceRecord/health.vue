<template>
  <div class="app-container invoice-health">
    <el-alert
      class="page-alert"
      type="info"
      :closable="false"
      show-icon
      title="开票体检"
      description="检查上线/日常运营中最容易踩的四类问题：已生效档案缺专票要素、渠道缺失或停用、渠道授权 7 天内到期、开票卡在「开票中」超过 30 分钟。"
    />

    <div class="filter-container">
      <div class="filter-row">
        <el-button type="primary" icon="el-icon-refresh" :loading="loading" @click="load">重新体检</el-button>
        <span v-if="data.generatedAt" class="generated-at">检查时间：{{ data.generatedAt }}</span>
      </div>
    </div>

    <div class="stat-grid">
      <div
        v-for="card in cards"
        :key="card.key"
        class="stat-card"
        :class="['stat-card--' + card.tone, { 'stat-card--active': activeTab === card.key }]"
        @click="activeTab = card.key"
      >
        <div class="stat-card__num">{{ card.count }}</div>
        <div class="stat-card__label">{{ card.label }}</div>
        <div class="stat-card__desc">{{ card.desc }}</div>
      </div>
    </div>

    <div v-loading="loading" class="table-card">
      <el-tabs v-model="activeTab">
        <el-tab-pane label="档案缺要素" name="missingElements" />
        <el-tab-pane label="渠道不可用" name="channelIssues" />
        <el-tab-pane label="授权临期" name="authExpiring" />
        <el-tab-pane label="开票卡单" name="stuckIssuing" />
      </el-tabs>

      <!-- 缺要素 -->
      <el-table v-if="activeTab === 'missingElements' && data.missingElements.length" :data="data.missingElements" size="mini" border>
        <el-table-column prop="merchantName" label="商户" min-width="200" show-overflow-tooltip />
        <el-table-column prop="merchantId" label="商户ID" width="90" align="center" />
        <el-table-column label="票种" width="90" align="center">
          <template slot-scope="scope">{{ scope.row.invoiceType === 2 ? '专票' : '普票+专票' }}</template>
        </el-table-column>
        <el-table-column label="缺失要素" min-width="260">
          <template slot-scope="scope">
            <el-tag v-for="m in scope.row.missing" :key="m" type="danger" size="mini" style="margin-right: 6px;">{{ m }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" align="center">
          <template slot-scope="scope">
            <el-button type="text" size="mini" @click="goProfile(scope.row.merchantId)">去补全</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 渠道 -->
      <el-table v-if="activeTab === 'channelIssues' && data.channelIssues.length" :data="data.channelIssues" size="mini" border>
        <el-table-column prop="merchantName" label="商户" min-width="200" show-overflow-tooltip />
        <el-table-column prop="channelName" label="渠道" min-width="160" show-overflow-tooltip />
        <el-table-column label="状态" width="110" align="center">
          <template slot-scope="scope">
            <el-tag v-if="!scope.row.channelId" type="danger" size="mini">未配置</el-tag>
            <el-tag v-else-if="scope.row.channelStatus === 0" type="success" size="mini">启用</el-tag>
            <el-tag v-else type="info" size="mini">停用</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" align="center">
          <template slot-scope="scope">
            <el-button type="text" size="mini" @click="goProfile(scope.row.merchantId)">去处理</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 授权 -->
      <el-table v-if="activeTab === 'authExpiring' && data.authExpiring.length" :data="data.authExpiring" size="mini" border>
        <el-table-column prop="taxNumber" label="企业税号" min-width="200" show-overflow-tooltip />
        <el-table-column prop="account" label="渠道账号" min-width="160" show-overflow-tooltip />
        <el-table-column label="到期时间" width="180" align="center">
          <template slot-scope="scope">{{ scope.row.authExpireTime }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template slot-scope="scope">
            <el-tag :type="scope.row.expired ? 'danger' : 'warning'" size="mini">{{ scope.row.expired ? '已过期' : '即将到期' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="130" align="center">
          <template>
            <el-button type="text" size="mini" @click="$router.push('/finance/invoiceLoginConfig')">去续期</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 卡单 -->
      <el-table v-if="activeTab === 'stuckIssuing' && data.stuckIssuing.length" :data="data.stuckIssuing" size="mini" border>
        <el-table-column prop="merchantName" label="商户" min-width="200" show-overflow-tooltip />
        <el-table-column prop="invoiceSerialNo" label="开票流水号" min-width="220" show-overflow-tooltip />
        <el-table-column label="金额" width="110" align="right">
          <template slot-scope="scope">{{ fen(scope.row.invoicePrice) }}</template>
        </el-table-column>
        <el-table-column prop="updateTime" label="最后更新" width="180" align="center" />
        <el-table-column label="操作" width="130" align="center">
          <template slot-scope="scope">
            <el-button type="text" size="mini" @click="goDetail(scope.row.id)">看详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div v-if="!loading && !currentRows.length" class="empty-tip">这一类暂时没有问题</div>
    </div>
  </div>
</template>

<script>
import { getInvoiceHealth } from '@/api/invoice'

export default {
  // eslint-disable-next-line vue/name-property-casing, vue/component-definition-name-casing -- 与路由 name 保持一致，keep-alive include 才能命中
  name: 'invoiceHealth',
  data() {
    return {
      loading: false,
      activeTab: 'missingElements',
      data: {
        generatedAt: '',
        counts: {},
        missingElements: [],
        channelIssues: [],
        authExpiring: [],
        stuckIssuing: []
      }
    }
  },
  computed: {
    cards() {
      const counts = this.data.counts || {}
      return [
        { key: 'missingElements', label: '档案缺要素', desc: '已生效但专票要素不全', count: counts.missingElements || 0, tone: 'danger' },
        { key: 'channelIssues', label: '渠道不可用', desc: '未配置或渠道停用', count: counts.channelIssues || 0, tone: 'warning' },
        { key: 'authExpiring', label: '授权临期', desc: '7 天内到期或已过期', count: counts.authExpiring || 0, tone: 'warning' },
        { key: 'stuckIssuing', label: '开票卡单', desc: '开票中超过 30 分钟', count: counts.stuckIssuing || 0, tone: 'info' }
      ]
    },
    currentRows() {
      const value = this.data[this.activeTab]
      return Array.isArray(value) ? value : []
    }
  },
  created() {
    this.load()
  },
  methods: {
    load() {
      this.loading = true
      getInvoiceHealth().then(res => {
        this.loading = false
        if (res && Number(res.code) === 200 && res.data) {
          this.data = Object.assign({}, this.data, res.data)
          // 自动定位到第一个有问题的类别，避免默认空 tab 挡住真正的问题
          const counts = this.data.counts || {}
          const firstProblem = ['missingElements', 'channelIssues', 'authExpiring', 'stuckIssuing']
            .find(key => Number(counts[key]) > 0)
          if (firstProblem) {
            this.activeTab = firstProblem
          }
        } else {
          this.$message.error((res && res.msg) || '体检失败')
        }
      }).catch(() => {
        this.loading = false
        this.$message.error('体检失败，请稍后重试')
      })
    },
    goProfile(merchantId) {
      this.$router.push({
        path: '/finance/merchantInvoiceProfile',
        query: { merchantId: merchantId }
      })
    },
    goDetail(id) {
      this.$router.push(`/finance/invoiceRecordDetail/${id}`)
    },
    fen(value) {
      if (value === null || value === undefined || value === '') return '—'
      const num = Number(value)
      return isNaN(num) ? value : (num / 100).toFixed(2) + ' 元'
    }
  }
}
</script>

<style lang="scss" scoped>
.page-alert {
  margin-bottom: 16px;
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.generated-at {
  color: #909399;
  font-size: 13px;
}

.stat-grid {
  display: flex;
  gap: 16px;
  margin-top: 12px;
}

.stat-card {
  flex: 1;
  cursor: pointer;
  transition: box-shadow 0.2s, transform 0.2s;
  padding: 18px 20px;
  border-radius: 4px;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
  border-left: 4px solid #909399;

  &--danger {
    border-left-color: #f56c6c;
  }

  &--warning {
    border-left-color: #e6a23c;
  }

  &--info {
    border-left-color: #909399;
  }
}

.stat-card--active {
  box-shadow: 0 4px 16px rgba(31, 35, 41, 0.12);
  transform: translateY(-1px);
}

.stat-card__num {
  font-size: 28px;
  font-weight: 600;
  color: #303133;
}

.stat-card__label {
  margin-top: 4px;
  font-size: 14px;
  color: #606266;
}

.stat-card__desc {
  margin-top: 2px;
  font-size: 12px;
  color: #909399;
}

.table-card {
  margin-top: 12px;
  padding: 8px 16px 16px;
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

.table-card ::v-deep .el-tabs__header {
  margin-bottom: 8px;
}

.empty-tip {
  padding: 24px 0 8px;
  color: #909399;
  font-size: 13px;
  text-align: center;
}
</style>
