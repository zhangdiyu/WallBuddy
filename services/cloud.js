// 统一的云函数调用层：超时、重试、错误归一化、登录态。
// 业务模块只用 invoke()，不直接 wx.cloud.callFunction。

const DEFAULT_TIMEOUT = 12000
const RETRYABLE_NETWORK_ERRORS = ['request:fail', 'TIMEOUT']

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// 业务错误：服务端 success=false 时抛出
class BusinessError extends Error {
  constructor(code, message, detail) {
    super(message || code)
    this.name = 'BusinessError'
    this.code = code || 'UNKNOWN'
    this.detail = detail || null
  }
}

function isInitialized() {
  return Boolean(getApp() && getApp().globalData && getApp().globalData.cloudReady)
}

async function ensureCloud() {
  // 等待 app.onLaunch 中的 wx.cloud.init 完成
  for (let i = 0; i < 50; i += 1) {
    if (isInitialized()) return
    await delay(60)
  }
  throw new BusinessError('CLOUD_NOT_READY', '云开发未初始化，请稍后重试')
}

function timeoutPromise(ms) {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new BusinessError('TIMEOUT', '网络较慢，请稍后再试')), ms)
  })
}

// 真正调用云函数
async function rawInvoke(name, data) {
  const result = await wx.cloud.callFunction({ name, data: data || {} })
  if (!result || !result.result) {
    throw new BusinessError('EMPTY_RESPONSE', '服务无响应')
  }
  const res = result.result
  if (res.success === false) {
    throw new BusinessError(res.code || 'BIZ_ERROR', res.message || '操作失败', res.detail)
  }
  return res.data === undefined ? res : res.data
}

async function invoke(name, data, options) {
  await ensureCloud()
  const opt = options || {}
  const timeout = opt.timeout || DEFAULT_TIMEOUT
  const retries = typeof opt.retries === 'number' ? opt.retries : 1
  let lastErr
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await Promise.race([rawInvoke(name, data), timeoutPromise(timeout)])
    } catch (err) {
      lastErr = err
      const code = err && err.code
      const retryable = RETRYABLE_NETWORK_ERRORS.includes(code)
      if (!retryable || attempt === retries) break
      await delay(500 * (attempt + 1))
    }
  }
  throw lastErr || new BusinessError('UNKNOWN', '操作失败')
}

function showError(err) {
  const message = (err && err.message) || '操作失败，请稍后再试'
  wx.showToast({ title: message.length > 14 ? message.slice(0, 14) + '…' : message, icon: 'none' })
}

module.exports = {
  invoke,
  showError,
  BusinessError
}
