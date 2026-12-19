<template>
  <el-card class="simulator-log" shadow="never">
    <div slot="header" class="simulator-log__header">
      <span>交互日志（设备号：{{ deviceCode || '-' }}，{{ filteredLogs.length }}/{{ logs.length }}）</span>
      <div>
        <el-button size="mini" :disabled="!filteredLogs.length" @click="clearLogs">清空</el-button>
        <el-button size="mini" :disabled="!filteredLogs.length" @click="exportLogs">导出</el-button>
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
      <el-input v-model="keyword" size="mini" clearable placeholder="搜索内容/说明" style="width: 120px" />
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
      <el-checkbox v-model="autoScroll" class="simulator-log__autoscroll">自动滚动</el-checkbox>
    </div>
    <div ref="logBox" class="simulator-log__box">
      <div v-for="(item, index) in filteredLogs" :key="index" class="simulator-log__item">
        <div v-if="item.type === 1" class="simulator-log__server">
          <div class="simulator-log__meta">
            服务器端 {{ item.createTime }}
            <el-tag v-if="item.commandCode" size="mini" type="info" class="simulator-log__cmd">{{ item.commandName }}</el-tag>
          </div>
          <div class="simulator-log__content">{{ item.commandContent }}</div>
          <div class="simulator-log__remarks">
            <template v-if="item.remarksName">
              <div>{{ item.remarksName }}</div>
              <pre class="simulator-log__json">{{ item.remarksText }}</pre>
            </template>
            <template v-else>{{ item.remarksText }}</template>
          </div>
          <details v-if="item.decodedLines && item.decodedLines.length" class="simulator-log__decoded">
            <summary>字段解码（{{ item.decodedLines.length }}）</summary>
            <div v-for="(line, lineIndex) in item.decodedLines" :key="lineIndex">{{ line }}</div>
          </details>
        </div>
        <div v-else class="simulator-log__device">
          <div class="simulator-log__meta">
            设备端 {{ item.createTime }}
            <el-tag v-if="item.commandCode" size="mini" type="info" class="simulator-log__cmd">{{ item.commandName }}</el-tag>
          </div>
          <div class="simulator-log__content">{{ item.commandContent }}</div>
          <div class="simulator-log__remarks">
            <template v-if="item.remarksName">
              <div>{{ item.remarksName }}</div>
              <pre class="simulator-log__json">{{ item.remarksText }}</pre>
            </template>
            <template v-else>{{ item.remarksText }}</template>
          </div>
          <details v-if="item.decodedLines && item.decodedLines.length" class="simulator-log__decoded">
            <summary>字段解码（{{ item.decodedLines.length }}）</summary>
            <div v-for="(line, lineIndex) in item.decodedLines" :key="lineIndex">{{ line }}</div>
          </details>
        </div>
      </div>
      <div v-if="!filteredLogs.length" class="simulator-log__empty">暂无交互日志</div>
    </div>
  </el-card>
</template>

<script>
import { filterLogs, formatLogExport } from '../chargingPileSimulatorHelpers'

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
      exportFormat: 'txt',
      autoScroll: true
    }
  },
  computed: {
    filteredLogs() {
      return filterLogs(this.logs, {
        direction: this.direction,
        command: this.command,
        keyword: this.keyword,
        timeRange: this.timeRange
      })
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
    }
  },
  watch: {
    logs() {
      if (this.autoScroll) {
        this.$nextTick(() => this.scrollToBottom())
      }
    }
  },
  methods: {
    scrollToBottom() {
      if (!this.$refs.logBox) {
        return
      }
      this.$refs.logBox.scrollTop = this.$refs.logBox.scrollHeight
    },
    clearLogs() {
      this.$emit('clear')
    },
    exportLogs() {
      if (!this.filteredLogs.length) {
        return
      }
      const content = formatLogExport(this.filteredLogs, this.exportFormat)
      const mimeMap = { json: 'application/json', csv: 'text/csv', txt: 'text/plain' }
      const ext = this.exportFormat || 'txt'
      const blob = new Blob([content], { type: (mimeMap[ext] || 'text/plain') + ';charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `simulator-log-${this.deviceCode || 'device'}.${ext}`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    }
  }
}
</script>

<style lang="scss" scoped>
.simulator-log {
  ::v-deep .el-card__body {
    padding: 12px;
  }
  &__filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-bottom: 8px;
  }
  &__autoscroll {
    margin-left: auto;
  }
  &__cmd {
    margin-left: 6px;
  }
  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  &__box {
    height: 540px;
    overflow-y: auto;
    padding: 10px;
    background-color: #f5f5f5;
    border: 1px solid #dcdfe6;
    border-radius: 5px;
  }
  &__item {
    margin-bottom: 12px;
    font-size: 13px;
  }
  &__server {
    text-align: right;
    padding-right: 10px;
  }
  &__device {
    text-align: left;
    padding-left: 10px;
  }
  &__meta {
    color: #666;
    margin-bottom: 4px;
  }
  &__content {
    color: #303133;
    word-break: break-all;
    line-height: 1.5;
  }
  &__remarks {
    color: #909399;
    margin-top: 4px;
    white-space: pre-wrap;
    word-break: break-all;
  }
  &__json {
    margin: 6px 0 0;
    font-size: 12px;
    color: #606266;
    white-space: pre-wrap;
    word-break: break-all;
  }
  &__empty {
    color: #909399;
    text-align: center;
    padding-top: 30px;
  }
  &__decoded {
    margin-top: 6px;
    padding: 6px 8px;
    background: #eef5ff;
    border-radius: 3px;
    color: #606266;
    font-size: 12px;
    line-height: 1.6;
    summary {
      cursor: pointer;
      color: #409eff;
    }
  }
}
</style>
