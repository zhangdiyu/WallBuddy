const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')
const { ok, fail, BizError, getOpenId, recordAudit } = shared

exports.main = async (event) => {
  try {
    const openId = getOpenId()
    if (!event.applicationId) throw new BizError('INVALID_ID', '缺少 applicationId')
    const db = cloud.database()
    const _ = db.command

    const cur = await db.collection('applications').doc(event.applicationId).get().catch(() => ({ data: null }))
    const app = cur.data
    if (!app) throw new BizError('APP_NOT_FOUND', '申请不存在')
    if (app.applicantOpenId !== openId) throw new BizError('FORBIDDEN', '不能取消他人申请')
    if (app.status !== 'pending') throw new BizError('STATUS_LOCKED', '当前状态不可取消')

    const now = db.serverDate()
    await db.collection('applications').doc(event.applicationId).update({
      data: { status: 'cancelled', updatedAt: now }
    })
    await db.collection('posts').doc(app.postId).update({
      data: { applicationCount: _.inc(-1), updatedAt: now }
    })
    await recordAudit(openId, 'cancelApplication', { applicationId: event.applicationId })
    return ok({ applicationId: event.applicationId })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('cancelApplication error', err)
    return fail('CANCEL_APP_FAIL', err.message || '取消失败')
  }
}
