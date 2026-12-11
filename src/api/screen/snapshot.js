import axios from 'axios'
import { getToken } from '@/utils/auth'

/**
 * 大屏快照取数（一屏一次请求 + ETag 304 + 前端 5s 去重）。
 *
 * 为什么不复用 utils/request：
 * - 共享拦截器把 body 直接返回，拿不到 HTTP 状态码，无法区分 304；
 * - 大屏希望 404/500 静默降级到演示数据，不弹全局红条。
 * 所以这里用独立实例，只做三件事：带 token、接受 304、把同参数请求合并。
 */
const http = axios.create({
  baseURL: process.env.VUE_APP_BASE_API,
  timeout: 20000,
  validateStatus: status => status < 400
})

http.interceptors.request.use(config => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = token
  }
  return config
})

/** 前端侧去重 TTL：一次刷新会并发取多个分块，5s 内共用同一份快照 */
const CLIENT_TTL = 5000
const cache = new Map()
const pending = new Map()

function keyOf(code, path, params) {
  return `${code}/${path}?${JSON.stringify(params || {})}`
}

/**
 * @param {string} code 屏 code（station|merchant|ops|finance）
 * @param {object} params 查询参数（range / stationId …）
 * @param {string} path snapshot|live
 * @returns {Promise<object>} ResultUtil 结构
 */
export function fetchSnapshot(code, params, path = 'snapshot') {
  const key = keyOf(code, path, params)
  const hit = cache.get(key)
  const now = Date.now()
  if (hit && now < hit.expiresAt) {
    return Promise.resolve(hit.body)
  }
  if (pending.has(key)) {
    return pending.get(key)
  }
  const headers = {}
  if (hit && hit.etag) {
    headers['If-None-Match'] = hit.etag
  }
  const task = http
    .get(`/api/web/visual/screen/${code}/${path}`, { params: params || {}, headers })
    .then(res => {
      if (res.status === 304 && hit) {
        // 服务端判定内容未变化：复用本地缓存，省一次反序列化
        hit.expiresAt = Date.now() + CLIENT_TTL
        return hit.body
      }
      const body = res.data
      cache.set(key, {
        etag: res.headers && res.headers.etag,
        body,
        expiresAt: Date.now() + CLIENT_TTL
      })
      return body
    })
    .finally(() => {
      pending.delete(key)
    })
  pending.set(key, task)
  return task
}

/**
 * 从快照里取一个分块。
 * 取不到（接口未就绪 / 该块进了 missing）返回 null，调用方据此回落演示数据。
 */
export function pick(body, key) {
  if (!body || body.code !== 200 || !body.data) {
    return null
  }
  const data = body.data.data
  if (!data || data[key] === undefined || data[key] === null) {
    return null
  }
  return data[key]
}

/** 快照里"还没接数据"的分块清单（用于顶栏降级标注） */
export function missingOf(body) {
  if (!body || !body.data || !Array.isArray(body.data.missing)) {
    return []
  }
  return body.data.missing
}

/** 手动失效（切区间 / 切站点时用，避免拿到旧参数下的缓存） */
export function invalidate(code) {
  cache.forEach((_, key) => {
    if (key.startsWith(`${code}/`)) {
      cache.delete(key)
    }
  })
}

/**
 * 把某个分块包装成旧的"单接口返回"形状，便于各屏 loadOrDemo 直接复用。
 */
export function snapshotField(code, field, params, path) {
  return fetchSnapshot(code, params, path).then(body => ({
    code: 200,
    data: pick(body, field)
  }))
}

/**
 * 统一取数：接口不可用或该分块未接时退回演示数据
 * 返回 { data, demo }
 */
export function loadOrDemo(task, demo) {
  return task()
    .then(res => {
      const payload = res && res.code === 200 ? res.data : null
      return payload ? { data: payload, demo: false } : { data: demo, demo: true }
    })
    .catch(() => ({ data: demo, demo: true }))
}
