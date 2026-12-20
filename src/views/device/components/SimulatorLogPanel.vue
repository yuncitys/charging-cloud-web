<template>
  <div class="simulator-log-wrap">
    <el-card class="simulator-log" shadow="never">
      <div slot="header" class="simulator-log__header">
        <span>
          交互日志（设备号：{{ deviceCode || '-' }}，{{ shownCount }}/{{ logs.length }}）
          <el-tag v-if="replaying" type="warning" size="mini" style="margin-left: 6px;">
            回放中 {{ replayIndex }}/{{ replaySnapshot.length }}
          </el-tag>
        </span>
        <div>
          <el-button size="mini" :disabled="!baseLogs.length" @click="toggleReplay">
            {{ replaying ? '退出回放' : '回放' }}
          </el-button>
          <el-button size="mini" :disabled="!logs.length" @click="clearLogs">清空</el-button>
          <el-button size="mini" :disabled="!baseLogs.length" @click="exportLogs">导出</el-button>
        </div>
      </div>
      <div class="simulator-log__filters">
        <el-select v-model="direction" size="mini" style="width: 96px">
          <el-option label="全部方向" value="all" />
          <el-option label="服务器端" value="server" />
          <el-option label="设备端" value="device" />
        </el-select>
        <el-select v-model="command" size="mini" clearable placeholder="全部指令" style="width: 150px">
          <el-option
            v-for="opt in commandOptions"
            :key="opt.code"
            :label="opt.name"
            :value="opt.code"
          />
        </el-select>
        <el-select v-model="orderFilter" size="mini" clearable filterable placeholder="全部订单" style="width: 210px">
          <el-option
            v-for="code in orderOptions"
            :key="code"
            :label="formatOrderLabel(code)"
            :value="code"
          />
        </el-select>
        <el-input v-model="keyword" size="mini" clearable placeholder="搜索内容/说明/订单号" style="width: 150px" />
        <el-time-picker
          v-model="timeRange"
          is-range
          size="mini"
          value-format="HH:mm:ss"
          format="HH:mm:ss"
          range-separator="至"
          start-placeholder="开始"
          end-placeholder="结束"
          style="width: 190px"
        />
        <el-select v-model="exportFormat" size="mini" style="width: 82px">
          <el-option label="TXT" value="txt" />
          <el-option label="JSON" value="json" />
          <el-option label="CSV" value="csv" />
        </el-select>
        <el-checkbox v-model="groupByOrder" class="simulator-log__option">按订单分组</el-checkbox>
        <el-checkbox v-model="autoScroll" class="simulator-log__option">自动滚动</el-checkbox>
        <el-button size="mini" icon="el-icon-bottom" title="回到底部" @click="scrollToBottom" />
      </div>
      <div v-if="replaying" class="simulator-log__replay-bar">
        <span>回放进度 {{ replayIndex }}/{{ replaySnapshot.length }}</span>
        <el-progress
          :percentage="replayPercentage"
          :stroke-width="6"
          :show-text="false"
          class="simulator-log__replay-progress"
        />
        <el-button size="mini" type="text" @click="stopReplay">退出回放</el-button>
      </div>
      <div ref="logBox" class="simulator-log__box" @scroll="onLogScroll">
        <div v-if="!filteredLogs.length" class="simulator-log__empty">
          {{ logs.length ? '无匹配日志' : '暂无交互日志' }}
        </div>
        <div v-else>
          <div :style="{ height: topSpacer + 'px' }" />
          <div
            v-for="row in visibleLogs"
            :key="row.index"
            class="simulator-log__item"
            :class="row.item.type === 1 ? 'is-server' : 'is-device'"
            :style="{ height: rowHeight + 'px' }"
            @click="openDetail(row.item)"
          >
            <div class="simulator-log__meta">
              <span class="simulator-log__side">{{ row.item.type === 1 ? '服务器端' : '设备端' }}</span>
              <span>{{ row.item.createTime }}</span>
              <el-tag v-if="row.item.commandCode" size="mini" type="info">
                {{ row.item.commandName || ('0x' + row.item.commandCode) }}
              </el-tag>
              <el-tag v-if="row.item.orderCode" size="mini" type="warning" :title="row.item.orderCode">
                订单 {{ formatOrderLabel(row.item.orderCode) }}
              </el-tag>
              <span v-if="row.item.decodedLines && row.item.decodedLines.length" class="simulator-log__decoded-count">
                解码 {{ row.item.decodedLines.length }} 项
              </span>
              <span class="simulator-log__more">查看详情</span>
            </div>
            <div class="simulator-log__content" v-html="highlight(row.item.commandContent || '')" />
            <div v-if="remarkText(row.item)" class="simulator-log__remarks-line" v-html="highlight(remarkText(row.item))" />
          </div>
          <div :style="{ height: bottomSpacer + 'px' }" />
        </div>
      </div>
      <div class="simulator-log__footer-hint">点击任意日志查看完整内容、备注与字段解码；日志最多保留 2000 条，并自动保存最近记录到本机浏览器。</div>
    </el-card>

    <el-dialog
      :visible.sync="detailVisible"
      title="交互日志详情"
      width="72%"
      custom-class="simulator-log__dialog"
    >
      <div v-if="detailItem" class="simulator-log__detail">
        <div class="simulator-log__detail-meta">
          <el-tag :type="detailItem.type === 1 ? 'info' : 'success'" size="mini">
            {{ detailItem.type === 1 ? '服务器端' : '设备端' }}
          </el-tag>
          <span>{{ detailItem.createTime }}</span>
          <el-tag v-if="detailItem.commandCode" size="mini" type="info">
            {{ detailItem.commandName || ('指令 0x' + detailItem.commandCode) }}
          </el-tag>
          <el-tag v-if="detailItem.orderCode" size="mini" type="warning">{{ detailItem.orderCode }}</el-tag>
        </div>
        <div class="simulator-log__detail-label">原始内容</div>
        <pre class="simulator-log__detail-content" v-html="highlight(detailItem.commandContent || '')" />
        <template v-if="remarkText(detailItem)">
          <div class="simulator-log__detail-label">{{ detailItem.remarksName || '备注' }}</div>
          <pre class="simulator-log__detail-content" v-html="highlight(remarkText(detailItem))" />
        </template>
        <template v-if="detailItem.decodedLines && detailItem.decodedLines.length">
          <div class="simulator-log__detail-label">字段解码（{{ detailItem.decodedLines.length }}）</div>
          <div class="simulator-log__decoded">
            <div v-for="(line, lineIndex) in detailItem.decodedLines" :key="lineIndex" v-html="highlight(line)" />
          </div>
        </template>
      </div>
      <span slot="footer">
        <el-button size="mini" @click="copyDetail">复制内容</el-button>
        <el-button size="mini" type="primary" @click="detailVisible = false">关闭</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import {
  filterLogs,
  formatLogExport,
  extractOrderCode,
  highlightHtml
} from '../chargingPileSimulatorHelpers'

export default {
  name: 'SimulatorLogPanel',
  props: {
    logs: {
      type: Array,
      default: () => []
    },
    deviceCode: {
      type: String,
      default: ''
    }
  },
  data() {
    return {
      direction: 'all',
      command: '',
      keyword: '',
      timeRange: null,
      orderFilter: '',
      groupByOrder: false,
      exportFormat: 'txt',
      autoScroll: true,
      rowHeight: 72,
      viewportHeight: 540,
      overscan: 6,
      scrollTop: 0,
      detailVisible: false,
      detailItem: null,
      replaying: false,
      replayIndex: 0,
      replaySnapshot: [],
      replayTimer: null
    }
  },
  computed: {
    baseLogs() {
      return filterLogs(this.logs, {
        direction: this.direction,
        command: this.command,
        keyword: this.keyword,
        timeRange: this.timeRange,
        orderCode: this.orderFilter,
        groupByOrder: this.groupByOrder
      }).map(item => {
        if (!item) {
          return item
        }
        if (item.orderCode) {
          return item
        }
        const orderCode = extractOrderCode(item)
        return orderCode ? Object.assign({}, item, { orderCode }) : item
      })
    },
    filteredLogs() {
      if (this.replaying) {
        return this.replaySnapshot.slice(0, this.replayIndex)
      }
      return this.baseLogs
    },
    shownCount() {
      return this.filteredLogs.length
    },
    startIndex() {
      const total = this.filteredLogs.length
      if (!total) {
        return 0
      }
      const raw = Math.floor(this.scrollTop / this.rowHeight) - this.overscan
      return Math.max(0, Math.min(raw, Math.max(0, total - 1)))
    },
    endIndex() {
      const total = this.filteredLogs.length
      if (!total) {
        return 0
      }
      const raw = Math.ceil((this.scrollTop + this.viewportHeight) / this.rowHeight) + this.overscan
      return Math.min(total, Math.max(this.startIndex, raw))
    },
    visibleLogs() {
      const start = this.startIndex
      const end = this.endIndex
      return this.filteredLogs.slice(start, end).map((item, offset) => ({
        item,
        index: start + offset
      }))
    },
    replayPercentage() {
      if (!this.replaySnapshot.length) {
        return 0
      }
      return Math.min(100, Math.round((this.replayIndex / this.replaySnapshot.length) * 100))
    },
    topSpacer() {
      return this.startIndex * this.rowHeight
    },
    bottomSpacer() {
      const total = this.filteredLogs.length
      return Math.max(0, total - this.endIndex) * this.rowHeight
    },
    commandOptions() {
      const map = {}
      this.logs.forEach(item => {
        if (item && item.commandCode) {
          map[item.commandCode] = {
            code: item.commandCode,
            name: item.commandName || ('指令 0x' + item.commandCode)
          }
        }
      })
      return Object.keys(map).sort().map(code => map[code])
    },
    orderOptions() {
      const map = {}
      this.logs.forEach(item => {
        if (!item) {
          return
        }
        const code = item.orderCode || extractOrderCode(item)
        if (code) {
          map[code] = true
        }
      })
      return Object.keys(map).sort()
    }
  },
  watch: {
    logs() {
      if (this.autoScroll && !this.replaying) {
        this.scrollToBottom()
      }
    },
    direction() {
      this.onFilterChange()
    },
    command() {
      this.onFilterChange()
    },
    keyword() {
      this.onFilterChange()
    },
    orderFilter() {
      this.onFilterChange()
    },
    groupByOrder() {
      this.onFilterChange()
    },
    timeRange: {
      deep: true,
      handler() {
        this.onFilterChange()
      }
    }
  },
  beforeDestroy() {
    this.stopReplayTimer()
  },
  methods: {
    highlight(value) {
      return highlightHtml(value, this.keyword)
    },
    formatOrderLabel(code) {
      const text = String(code || '')
      if (text.length <= 12) {
        return text
      }
      return text.slice(0, 4) + '…' + text.slice(-8)
    },
    remarkText(item) {
      if (!item) {
        return ''
      }
      if (item.remarksName) {
        return item.remarksName + ': ' + (item.remarksText || '')
      }
      return item.remarksText || ''
    },
    onFilterChange() {
      if (this.replaying) {
        this.stopReplay()
      }
      this.resetScroll()
      if (this.autoScroll) {
        this.scrollToBottom()
      }
    },
    resetScroll() {
      this.scrollTop = 0
      if (this.$refs.logBox) {
        this.$refs.logBox.scrollTop = 0
      }
    },
    onLogScroll(event) {
      if (event && event.target) {
        this.scrollTop = event.target.scrollTop
      }
    },
    scrollToBottom() {
      this.$nextTick(() => {
        const box = this.$refs.logBox
        if (!box) {
          return
        }
        box.scrollTop = box.scrollHeight
        this.scrollTop = box.scrollTop
      })
    },
    openDetail(item) {
      this.detailItem = item
      this.detailVisible = true
    },
    copyDetail() {
      if (!this.detailItem) {
        return
      }
      const item = this.detailItem
      const lines = [
        '[' + (item.createTime || '') + '] ' + (item.type === 1 ? '服务器端' : '设备端'),
        item.commandName ? ('指令: ' + item.commandName + (item.commandCode ? ' (0x' + item.commandCode + ')' : '')) : '',
        item.orderCode ? ('订单: ' + item.orderCode) : '',
        item.commandContent || '',
        this.remarkText(item)
      ].concat(Array.isArray(item.decodedLines) ? item.decodedLines : [])
      const text = lines.filter(Boolean).join('\n')
      const fallback = () => {
        const textarea = document.createElement('textarea')
        textarea.value = text
        document.body.appendChild(textarea)
        textarea.select()
        try {
          document.execCommand('copy')
          this.$message.success('已复制日志内容')
        } catch (e) {
          this.$message.error('复制失败，请手动选择文本复制')
        }
        document.body.removeChild(textarea)
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          this.$message.success('已复制日志内容')
        }).catch(fallback)
      } else {
        fallback()
      }
    },
    toggleReplay() {
      if (this.replaying) {
        this.stopReplay()
        return
      }
      if (!this.baseLogs.length) {
        return
      }
      this.stopReplayTimer()
      this.replaySnapshot = this.baseLogs.slice()
      this.replayIndex = 0
      this.replaying = true
      this.autoScroll = true
      this.resetScroll()
      const total = this.replaySnapshot.length
      const step = Math.max(1, Math.ceil(total / 120))
      this.replayTimer = setInterval(() => {
        if (this.replayIndex >= this.replaySnapshot.length) {
          this.stopReplay()
          return
        }
        this.replayIndex = Math.min(this.replaySnapshot.length, this.replayIndex + step)
        if (this.autoScroll) {
          this.scrollToBottom()
        }
      }, 150)
    },
    stopReplayTimer() {
      if (this.replayTimer) {
        clearInterval(this.replayTimer)
        this.replayTimer = null
      }
    },
    stopReplay() {
      this.stopReplayTimer()
      this.replaying = false
      this.replaySnapshot = []
      this.replayIndex = 0
      this.$nextTick(() => {
        if (this.autoScroll) {
          this.scrollToBottom()
        }
      })
    },
    clearLogs() {
      if (!this.logs.length) {
        return
      }
      this.$confirm('确认清空当前设备的所有交互日志吗？清空后本机缓存的最近日志也会一并清除。', '提示', {
        confirmButtonText: '确定清空',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        if (this.replaying) {
          this.stopReplay()
        }
        this.$emit('clear')
      }).catch(() => {})
    },
    exportLogs() {
      if (!this.baseLogs.length) {
        return
      }
      const content = formatLogExport(this.baseLogs, this.exportFormat)
      const mimeMap = { json: 'application/json', csv: 'text/csv', txt: 'text/plain' }
      const ext = this.exportFormat || 'txt'
      const blob = new Blob([content], { type: (mimeMap[ext] || 'text/plain') + ';charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      const orderSuffix = this.orderFilter ? ('-' + String(this.orderFilter).slice(-8)) : ''
      link.href = url
      link.download = `simulator-log-${this.deviceCode || 'device'}${orderSuffix}.${ext}`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    }
  }
}
</script>

<style lang="scss" scoped>
.simulator-log-wrap {
  ::v-deep .el-card {
    border-radius: 8px;
    border-color: #ebeef5;
  }
}
.simulator-log {
  ::v-deep .el-card__header {
    padding: 12px 14px;
    border-bottom-color: #f0f2f5;
  }
  ::v-deep .el-card__body {
    padding: 12px 14px;
  }
  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 13px;
    font-weight: 500;
    color: #303133;
    > div {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }
  }
  &__filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-bottom: 8px;
    padding: 8px;
    background: #f8f9fb;
    border: 1px solid #f0f2f5;
    border-radius: 6px;
  }
  &__option {
    margin-right: 0;
  }
  &__replay-bar {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 10px;
    margin-bottom: 8px;
    background: #fdf6ec;
    border: 1px solid #faecd8;
    border-radius: 5px;
    color: #e6a23c;
    font-size: 12px;
  }
  &__replay-progress {
    flex: 1;
    ::v-deep .el-progress-bar__outer {
      background-color: #f5e0c2;
    }
    ::v-deep .el-progress-bar__inner {
      background-color: #e6a23c;
    }
  }
  &__box {
    height: 540px;
    overflow-y: auto;
    padding: 6px 8px;
    background-color: #f6f7f9;
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    position: relative;
    box-sizing: border-box;
    &::-webkit-scrollbar {
      width: 6px;
    }
    &::-webkit-scrollbar-thumb {
      background: #c0c4cc;
      border-radius: 3px;
    }
  }
  &__item {
    box-sizing: border-box;
    padding: 6px 10px;
    margin-bottom: 0;
    border-bottom: 1px solid #ebeef5;
    cursor: pointer;
    overflow: hidden;
    transition: background-color 0.15s, box-shadow 0.15s;
    &:hover {
      background-color: #ecf5ff !important;
      box-shadow: inset 0 0 0 1px #c6e2ff;
    }
    &.is-server {
      background-color: #ffffff;
      border-left: 3px solid #409eff;
    }
    &.is-device {
      background-color: #f7fcf8;
      border-left: 3px solid #67c23a;
    }
  }
  &__meta {
    display: flex;
    align-items: center;
    gap: 6px;
    color: #909399;
    font-size: 12px;
    height: 18px;
    line-height: 18px;
    overflow: hidden;
    white-space: nowrap;
  }
  &__side {
    padding: 1px 6px;
    border-radius: 3px;
    font-weight: 500;
    background: #eef5ff;
    color: #409eff;
  }
  .is-device &__side {
    background: #f0f9eb;
    color: #67c23a;
  }
  &__decoded-count {
    color: #409eff;
  }
  &__more {
    margin-left: auto;
    color: #c0c4cc;
  }
  &__content {
    margin-top: 2px;
    color: #303133;
    font-family: SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;
    font-size: 12px;
    line-height: 20px;
    height: 20px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    word-break: break-all;
  }
  &__remarks-line {
    color: #909399;
    font-size: 12px;
    line-height: 18px;
    height: 18px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__meta ::v-deep .el-tag {
    height: 18px;
    line-height: 16px;
    padding: 0 5px;
  }
  &__empty {
    color: #909399;
    text-align: center;
    padding-top: 30px;
  }
  &__footer-hint {
    margin-top: 8px;
    color: #c0c4cc;
    font-size: 12px;
    line-height: 1.5;
  }
  &__detail-meta {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 10px;
    color: #606266;
    font-size: 13px;
  }
  &__detail-label {
    margin-top: 10px;
    margin-bottom: 4px;
    color: #909399;
    font-size: 12px;
  }
  &__detail-content {
    margin: 0;
    padding: 10px;
    background: #f5f7fa;
    border-radius: 4px;
    font-size: 12px;
    line-height: 1.6;
    white-space: pre-wrap;
    word-break: break-all;
    max-height: 220px;
    overflow: auto;
  }
  &__decoded {
    padding: 10px;
    background: #eef5ff;
    border-radius: 4px;
    color: #606266;
    font-size: 12px;
    line-height: 1.7;
    white-space: pre-wrap;
    word-break: break-all;
    max-height: 240px;
    overflow: auto;
  }
}
::v-deep .simulator-log__hl {
  background: #fff2a8;
  color: #c45656;
  padding: 0 1px;
  border-radius: 2px;
}
::v-deep .simulator-log__dialog {
  border-radius: 8px;
  .el-dialog__header {
    padding: 16px 20px;
    border-bottom: 1px solid #f0f2f5;
  }
  .el-dialog__title {
    font-size: 15px;
    font-weight: 600;
    color: #303133;
  }
  .el-dialog__body {
    padding: 16px 20px;
    max-height: 65vh;
    overflow-y: auto;
  }
  .el-dialog__footer {
    padding: 12px 20px;
    border-top: 1px solid #f0f2f5;
  }
}
@media (max-width: 992px) {
  .simulator-log {
    &__box {
      height: 380px;
    }
    &__filters > * {
      flex: 1 1 140px;
    }
    &__filters ::v-deep .el-input,
    &__filters ::v-deep .el-select,
    &__filters ::v-deep .el-date-editor {
      width: 100% !important;
    }
  }
}
</style>
