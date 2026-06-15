const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')
const { ok, fail, BizError, getOpenId, recordAudit } = shared

exports.main = async () => {
  try {
    const openId = getOpenId()
    const db = cloud.database()
    const _ = db.command
    const now = db.serverDate()

    // 1. 标记账号注销
    await db.collection('users').where({ _openid: openId }).update({
      data: { status: 'deleted', deletedAt: now, updatedAt: now, contactMethod: '' }
    })

    // 2. 隐藏其发布
    await db.collection('posts').where({
      ownerOpenId: openId,
      status: _.in(['published', 'reviewing', 'full', 'draft'])
    }).update({
      data: { status: 'deleted', deletedAt: now, updatedAt: now }
    })

    // 3. 处理待处理申请
    await db.collection('applications').where({
      applicantOpenId: openId,
      status: 'pending'
    }).update({
      data: { status: 'cancelled', updatedAt: now }
    })

    await recordAudit(openId, 'deleteAccount', {})
    return ok({ done: true })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('deleteAccount error', err)
    return fail('DELETE_ACCOUNT_FAIL', err.message || '注销失败')
  }
}
