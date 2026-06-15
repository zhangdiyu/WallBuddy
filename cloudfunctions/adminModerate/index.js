// 管理员处理：仅 ADMIN_OPENIDS 白名单可调
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')
const { ok, fail, BizError, getOpenId, ensureAdmin, recordAudit } = shared

const ACTIONS = {
  removePost: { coll: 'posts', status: 'deleted' },
  rejectPost: { coll: 'posts', status: 'rejected' },
  resolveReport: { coll: 'reports', status: 'resolved' },
  dismissReport: { coll: 'reports', status: 'dismissed' },
  suspendUser: { coll: 'users', status: 'suspended', byOpenId: true }
}

exports.main = async (event) => {
  try {
    const openId = getOpenId()
    ensureAdmin(openId)
    const cfg = ACTIONS[event.action]
    if (!cfg) throw new BizError('INVALID_ACTION', '操作无效')
    if (!event.targetId) throw new BizError('INVALID_TARGET', '缺少 targetId')
    const db = cloud.database()
    const now = db.serverDate()
    const data = { status: cfg.status, updatedAt: now, handledAt: now }
    if (cfg.byOpenId) {
      await db.collection(cfg.coll).where({ _openid: event.targetId }).update({ data })
    } else {
      await db.collection(cfg.coll).doc(event.targetId).update({ data })
    }
    await recordAudit(openId, 'adminModerate', { action: event.action, targetId: event.targetId })
    return ok({ done: true })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('adminModerate error', err)
    return fail('ADMIN_FAIL', err.message || '操作失败')
  }
}
