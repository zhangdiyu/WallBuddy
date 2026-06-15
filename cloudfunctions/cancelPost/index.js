const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')
const { ok, fail, BizError, getOpenId, recordAudit } = shared

exports.main = async (event) => {
  try {
    const openId = getOpenId()
    if (!event.postId) throw new BizError('INVALID_POST_ID', '缺少 postId')
    const db = cloud.database()
    const cur = await db.collection('posts').doc(event.postId).get().catch(() => ({ data: null }))
    const post = cur.data
    if (!post) throw new BizError('POST_NOT_FOUND', '约攀不存在')
    if (post.ownerOpenId !== openId) throw new BizError('FORBIDDEN', '不能取消他人发布')
    if (['cancelled', 'expired', 'deleted'].indexOf(post.status) >= 0) {
      throw new BizError('STATUS_LOCKED', '当前状态不允许取消')
    }
    const now = db.serverDate()
    await db.collection('posts').doc(event.postId).update({
      data: { status: 'cancelled', cancelledAt: now, updatedAt: now }
    })
    await db.collection('applications').where({
      postId: event.postId, status: 'pending'
    }).update({ data: { status: 'cancelled', updatedAt: now } })
    await recordAudit(openId, 'cancelPost', { postId: event.postId })
    return ok({ postId: event.postId })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('cancelPost error', err)
    return fail('CANCEL_POST_FAIL', err.message || '取消失败')
  }
}
