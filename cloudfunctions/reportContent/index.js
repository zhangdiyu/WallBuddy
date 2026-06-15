const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')
const {
  ok, fail, BizError, getOpenId, recordAudit, rateLimit,
  contentAudit, REPORT_DESC_MAX
} = shared

const VALID_TARGET = ['post', 'user']
const VALID_REASON = ['spam', 'fraud', 'unsafe', 'harassment', 'other']

exports.main = async (event) => {
  try {
    const openId = getOpenId()
    await rateLimit(openId, 'reportContent')
    if (VALID_TARGET.indexOf(event.targetType) < 0) throw new BizError('INVALID_TARGET', '举报对象无效')
    if (!event.targetId) throw new BizError('INVALID_TARGET_ID', '缺少 targetId')
    if (VALID_REASON.indexOf(event.reasonCode) < 0) throw new BizError('INVALID_REASON', '请选择举报原因')
    const description = String(event.description || '').slice(0, REPORT_DESC_MAX)
    const evidenceFileIds = Array.isArray(event.evidenceFileIds)
      ? event.evidenceFileIds.slice(0, 3) : []

    if (description) {
      const audit = await contentAudit.checkText(description, openId)
      if (!audit.passed) throw new BizError('REPORT_REJECTED', '描述内容未通过审核')
    }

    const db = cloud.database()
    const dup = await db.collection('reports').where({
      reporterOpenId: openId,
      targetType: event.targetType,
      targetId: event.targetId,
      status: db.command.in(['pending', 'resolved'])
    }).limit(1).get()
    if (dup.data.length > 0) throw new BizError('DUPLICATE_REPORT', '已举报过该对象')

    const created = await db.collection('reports').add({
      data: {
        reporterOpenId: openId,
        targetType: event.targetType,
        targetId: event.targetId,
        reasonCode: event.reasonCode,
        description,
        evidenceFileIds,
        status: 'pending',
        createdAt: db.serverDate()
      }
    })
    await recordAudit(openId, 'reportContent', { reportId: created._id, targetType: event.targetType })
    return ok({ reportId: created._id })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('reportContent error', err)
    return fail('REPORT_FAIL', err.message || '举报失败')
  }
}
