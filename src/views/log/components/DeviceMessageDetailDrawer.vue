<template>
  <el-drawer
    :visible="visible"
    title="报文明细"
    size="760px"
    direction="rtl"
    append-to-body
    @close="onClose"
  >
    <div v-loading="loading" class="msg-detail">
      <template v-if="detail">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="报文时间">{{ detail.createTime || '-' }}</el-descriptions-item>
          <el-descriptions-item label="设备号">{{ detail.deviceCode || '-' }}</el-descriptions-item>
          <el-descriptions-item label="站点">{{ detail.networkName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="协议">{{ protocolLabel(detail.protocol) }}</el-descriptions-item>
          <el-descriptions-item label="方向">{{ optionLabel(DIRECTION_OPTIONS, detail.direction) }}</el-descriptions-item>
          <el-descriptions-item label="命令">
            {{ detail.msgNo || '-' }}{{ detail.msgName ? ' · ' + detail.msgName : '' }}
          </el-descriptions-item>
          <el-descriptions-item label="报文等级">{{ optionLabel(MSG_CLASS_OPTIONS, detail.msgClass) }}</el-descriptions-item>
          <el-descriptions-item label="序号">{{ detail.seqNo || '-' }}</el-descriptions-item>
          <el-descriptions-item label="解析状态">
            <span :class="{ 'msg-detail__error': Number(detail.parseStatus) === 1 }">
              {{ optionLabel(PARSE_STATUS_OPTIONS, detail.parseStatus) }}
            </span>
          </el-descriptions-item>
          <el-descriptions-item label="下发结果">
            <span :class="{ 'msg-detail__error': deliveryFailed(detail) }">
              {{ optionLabel(DELIVERY_STATUS_OPTIONS, detail.deliveryStatus) }}
            </span>
          </el-descriptions-item>
          <el-descriptions-item label="traceId" :span="2">{{ detail.traceId || '-' }}</el-descriptions-item>
          <el-descriptions-item v-if="detail.parseError" label="解析错误" :span="2">
            <span class="msg-detail__error">{{ detail.parseError }}</span>
          </el-descriptions-item>
          <el-descriptions-item v-if="detail.errorMsg" label="下发异常" :span="2">
            <span class="msg-detail__error">{{ detail.errorMsg }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="报文长度">{{ detail.payloadLen }} 字节</el-descriptions-item>
          <el-descriptions-item label="落库截断">{{ Number(detail.truncated) === 1 ? '是' : '否' }}</el-descriptions-item>
          <el-descriptions-item v-if="detail.payloadSha256" label="原始报文 SHA256" :span="2">
            {{ detail.payloadSha256 }}
          </el-descriptions-item>
        </el-descriptions>

        <div class="msg-detail__section">
          <div class="msg-detail__section-title">
            <span>原始报文（设备上报 / 平台下发原文）</span>
            <el-button size="mini" type="primary" icon="el-icon-document-copy" @click="copyText(formattedPayload)">复制</el-button>
          </div>
          <pre class="msg-detail__pre">{{ formattedPayload }}</pre>
        </div>

        <div class="msg-detail__section">
          <div class="msg-detail__section-title">
            <span>解析摘要</span>
            <el-button size="mini" type="primary" icon="el-icon-document-copy" @click="copyText(formattedSummary)">复制</el-button>
          </div>
          <pre class="msg-detail__pre">{{ formattedSummary }}</pre>
        </div>

        <div class="msg-detail__section">
          <div class="msg-detail__section-title">
            <span>关联报文（同 traceId，前后 5 分钟，最多 20 条）</span>
          </div>
          <el-table :data="detail.related || []" size="mini" border style="width: 100%;">
            <el-table-column label="时间" prop="createTime" width="150" align="center" />
            <el-table-column label="方向" width="60" align="center">
              <template slot-scope="scope">
                {{ optionLabel(DIRECTION_OPTIONS, scope.row.direction) }}
              </template>
            </el-table-column>
            <el-table-column label="命令" width="140" align="center">
              <template slot-scope="scope">
                {{ scope.row.msgNo }}{{ scope.row.msgName ? ' · ' + scope.row.msgName : '' }}
              </template>
            </el-table-column>
            <el-table-column label="序号" prop="seqNo" width="80" align="center" />
            <el-table-column label="解析" width="80" align="center">
              <template slot-scope="scope">
                <span :class="{ 'msg-detail__error': Number(scope.row.parseStatus) === 1 }">
                  {{ optionLabel(PARSE_STATUS_OPTIONS, scope.row.parseStatus) }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="摘要" prop="parsedSummary" min-width="160" :show-overflow-tooltip="true" />
          </el-table>
        </div>
      </template>
      <div v-else-if="!loading" class="msg-detail__empty">暂无数据</div>
    </div>
  </el-drawer>
</template>

<script>
import { getInfo } from '@/api/log/deviceMessageLog'
import {
  DIRECTION_OPTIONS,
  MSG_CLASS_OPTIONS,
  PARSE_STATUS_OPTIONS,
  DELIVERY_STATUS_OPTIONS,
  optionLabel,
  protocolLabel,
  formatPayload,
  formatSummary
} from '../constants/deviceMessageLog'

export default {
  name: 'DeviceMessageDetailDrawer',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    row: {
      type: Object,
      default: null
    }
  },
  data() {
    return {
      loading: false,
      detail: null,
      DIRECTION_OPTIONS,
      MSG_CLASS_OPTIONS,
      PARSE_STATUS_OPTIONS,
      DELIVERY_STATUS_OPTIONS
    }
  },
  computed: {
    formattedPayload() {
      if (!this.detail) return ''
      return formatPayload(this.detail.payload, this.detail.payloadEncoding)
    },
    formattedSummary() {
      if (!this.detail) return ''
      return formatSummary(this.detail.parsedSummary)
    }
  },
  watch: {
    visible(val) {
      if (val && this.row) {
        this.loadDetail(this.row)
      }
      if (!val) {
        this.detail = null
      }
    }
  },
  methods: {
    optionLabel,
    protocolLabel,
    deliveryFailed(row) {
      return row && row.deliveryStatus !== null && row.deliveryStatus !== undefined && Number(row.deliveryStatus) === 2
    },
    loadDetail(row) {
      if (!row || !row.id || !row.createTime) {
        return
      }
      this.loading = true
      this.detail = null
      getInfo({ id: row.id, createTime: row.createTime }).then(res => {
        if (Number(res.code) === 200) {
          this.detail = res.data
        } else {
          this.$message.error(res.msg || '查询明细失败')
        }
      }).catch(() => {}).finally(() => {
        this.loading = false
      })
    },
    copyText(text) {
      const content = text || ''
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(content).then(() => {
          this.$message.success('已复制')
        }).catch(() => this.fallbackCopy(content))
      } else {
        this.fallbackCopy(content)
      }
    },
    fallbackCopy(content) {
      const textarea = document.createElement('textarea')
      textarea.value = content
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      try {
        document.execCommand('copy')
        this.$message.success('已复制')
      } catch (e) {
        this.$message.error('复制失败，请手动选择复制')
      }
      document.body.removeChild(textarea)
    },
    onClose() {
      this.$emit('update:visible', false)
      this.$emit('close')
    }
  }
}
</script>

<style lang="scss" scoped>
.msg-detail {
  padding: 0 20px 24px;
  min-height: 200px;

  &__section {
    margin-top: 18px;
  }

  &__section-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 14px;
    font-weight: 600;
    color: #333;
    margin-bottom: 8px;
  }

  &__pre {
    margin: 0;
    padding: 12px;
    max-height: 260px;
    overflow: auto;
    background: #f7f8fa;
    border: 1px solid #ebeef5;
    border-radius: 2px;
    font-family: Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 1.6;
    word-break: break-all;
    white-space: pre-wrap;
    color: #333;
  }

  &__error {
    color: #f56c6c;
  }

  &__empty {
    padding: 40px 0;
    text-align: center;
    color: #909399;
  }
}
</style>
