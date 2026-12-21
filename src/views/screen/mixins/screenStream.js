import { getToken } from '@/utils/auth'

/**
 * 大屏增量推送（SSE）客户端。
 *
 * 为什么不用原生 EventSource：它不能自定义请求头，而网关/服务用 Authorization 鉴权。
 * 这里用 fetch + ReadableStream 手动读 SSE 帧，能带 token，也能 abort。
 *
 * 失败不影响大屏：各屏的定时轮询一直在跑，这里只是"更快的一层"。
 * 断线按指数退避重连（3s → 6s → 12s → 30s 封顶）。
 */
function parseEvent(chunk) {
  let event = 'message'
  const data = []
  chunk.split('\n').forEach(line => {
    if (line.startsWith('event:')) {
      event = line.slice(6).trim()
    } else if (line.startsWith('data:')) {
      data.push(line.slice(5).trim())
    }
  })
  if (!data.length) {
    return null
  }
  const raw = data.join('\n')
  try {
    return { event, data: JSON.parse(raw) }
  } catch (e) {
    return { event, data: raw }
  }
}

export default {
  data() {
    return {
      _streamAbort: null,
      _streamTimer: null,
      _streamRetry: 0,
      streamConnected: false
    }
  },
  beforeDestroy() {
    this.closeScreenStream()
  },
  methods: {
    /**
     * @param {string} code 屏 code
     * @param {(event: string, data: any) => void} onEvent
     */
    startScreenStream(code, onEvent) {
      if (typeof window === 'undefined' || typeof window.fetch !== 'function' || !window.TextDecoder) {
        return
      }
      const token = getToken()
      if (!token) {
        return
      }
      // 截图/自动化环境用 ?stream=0 关掉长连接，否则页面永远有一条 pending 请求
      if (/:?\?|&stream=0(?:&|$)/.test((window.location && window.location.search) || '')) {
        return
      }
      this.closeScreenStream()
      const controller = window.AbortController ? new window.AbortController() : null
      this._streamAbort = controller
      const url = `${process.env.VUE_APP_BASE_API}/api/web/visual/screen/${code}/stream`
      const options = { headers: { Authorization: token }}
      if (controller) {
        options.signal = controller.signal
      }
      window
        .fetch(url, options)
        .then(res => {
          if (!res.ok || !res.body) {
            throw new Error(`SSE ${res.status}`)
          }
          this.streamConnected = true
          this._streamRetry = 0
          const reader = res.body.getReader()
          const decoder = new window.TextDecoder()
          let buffer = ''
          const pump = () =>
            reader.read().then(({ value, done }) => {
              if (done) {
                throw new Error('SSE closed')
              }
              buffer += decoder.decode(value, { stream: true })
              let index = buffer.indexOf('\n\n')
              while (index >= 0) {
                const chunk = buffer.slice(0, index)
                buffer = buffer.slice(index + 2)
                const evt = parseEvent(chunk)
                if (evt) {
                  onEvent(evt.event, evt.data)
                }
                index = buffer.indexOf('\n\n')
              }
              return pump()
            })
          return pump()
        })
        .catch(err => {
          this.streamConnected = false
          if (err && err.name === 'AbortError') {
            return
          }
          // 断了就退避重连；这期间由各屏轮询兜底
          const delay = Math.min(30000, 3000 * Math.pow(2, this._streamRetry++))
          this._streamTimer = setTimeout(() => {
            if (!this.destroyed) {
              this.startScreenStream(code, onEvent)
            }
          }, delay)
        })
    },
    closeScreenStream() {
      if (this._streamTimer) {
        clearTimeout(this._streamTimer)
        this._streamTimer = null
      }
      if (this._streamAbort) {
        try {
          this._streamAbort.abort()
        } catch (e) {
          // ignore
        }
        this._streamAbort = null
      }
      this.streamConnected = false
    }
  }
}
