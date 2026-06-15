// 共享：标准响应封装
function ok(data) {
  return { success: true, data: data === undefined ? null : data }
}

function fail(code, message, detail) {
  return {
    success: false,
    code: code || 'BIZ_ERROR',
    message: message || '操作失败',
    detail: detail || null
  }
}

class BizError extends Error {
  constructor(code, message, detail) {
    super(message || code)
    this.code = code
    this.detail = detail
  }
}

module.exports = { ok, fail, BizError }
