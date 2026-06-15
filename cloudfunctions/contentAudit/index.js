// 内容审核云函数：业务侧调用，复用 shared.contentAudit
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')
const { ok, fail, BizError, getOpenId, contentAudit } = shared

exports.main = async (event) => {
  try {
    const openId = getOpenId()
    if (event.type === 'image' && event.fileId) {
      const r = await contentAudit.checkImage(event.fileId, openId)
      return ok({ passed: r.passed })
    }
    if (event.type === 'text' && event.content) {
      const r = await contentAudit.checkText(event.content, openId)
      return ok({ passed: r.passed })
    }
    throw new BizError('INVALID_AUDIT', '审核参数无效')
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('contentAudit error', err)
    return fail('AUDIT_FAIL', err.message || '审核失败')
  }
}
