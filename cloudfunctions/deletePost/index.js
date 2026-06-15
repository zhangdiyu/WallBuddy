const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')
const { ok, fail, BizError, getOpenId, recordAudit } = shared

exports.main = async (event) => {
  try {
    const openId = getOpenId()
    if (!event.postId) throw new BizError('INVALID_POST_ID', '缺少 postId')
    const db = cloud.database()
    const _ = db.command
    const cur = await db.collection('posts').doc(event.postId).get().catch(() => ({ data: null }))
    const post = cur.data
    if (!post) throw new BizError('POST_NOT_FOUND', '约攀不存在')
    if (post.ownerOpenId !== openId) throw new BizError('FORBIDDEN', '不能删除他人发布')

    const now = db.serverDate()
    await db.collection('posts').doc(event.postId).update({
      data: { status: 'deleted', deletedAt: now, updatedAt: now }
    })
    await db.collection('applications').where({
      postId: event.postId, status: 'pending'
    }).update({ data: { status: 'cancelled', updatedAt: now } })

    await recordAudit(openId, 'deletePost', { postId: event.postId })
    return ok({ postId: event.postId })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('deletePost error', err)
    return fail('DELETE_POST_FAIL', err.message || '删除失败')
  }
}
