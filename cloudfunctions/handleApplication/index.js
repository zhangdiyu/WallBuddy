const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')
const { ok, fail, BizError, getOpenId, recordAudit } = shared

// 接受/拒绝。事务保证名额不超卖。
exports.main = async (event) => {
  try {
    const openId = getOpenId()
    if (!event.applicationId) throw new BizError('INVALID_ID', '缺少 applicationId')
    if (['accept', 'reject'].indexOf(event.action) < 0) {
      throw new BizError('INVALID_ACTION', '操作无效')
    }
    const db = cloud.database()
    const _ = db.command

    const result = await db.runTransaction(async transaction => {
      const appRes = await transaction.collection('applications').doc(event.applicationId).get().catch(() => null)
      if (!appRes || !appRes.data) throw new BizError('APP_NOT_FOUND', '申请不存在')
      const app = appRes.data
      if (app.ownerOpenId !== openId) throw new BizError('FORBIDDEN', '只能处理自己发布的申请')
      if (app.status !== 'pending') throw new BizError('STATUS_LOCKED', '该申请已被处理')

      const postRes = await transaction.collection('posts').doc(app.postId).get().catch(() => null)
      if (!postRes || !postRes.data) throw new BizError('POST_NOT_FOUND', '约攀不存在')
      const post = postRes.data
      if (post.status !== 'published' && post.status !== 'full') {
        throw new BizError('POST_NOT_OPEN', '约攀状态不可处理申请')
      }

      const now = db.serverDate()
      if (event.action === 'accept') {
        const accepted = post.acceptedCount || 0
        if (accepted >= post.partnerCount) {
          throw new BizError('POST_FULL', '名额已满')
        }
        const newAccepted = accepted + 1
        const newStatus = newAccepted >= post.partnerCount ? 'full' : post.status

        await transaction.collection('applications').doc(app._id).update({
          data: { status: 'accepted', contactReleasedAt: now, updatedAt: now }
        })
        await transaction.collection('posts').doc(post._id).update({
          data: { acceptedCount: _.inc(1), status: newStatus, updatedAt: now }
        })
        return { status: 'accepted', postStatus: newStatus }
      }

      // reject
      await transaction.collection('applications').doc(app._id).update({
        data: { status: 'rejected', updatedAt: now }
      })
      return { status: 'rejected', postStatus: post.status }
    })

    await recordAudit(openId, 'handleApplication', { applicationId: event.applicationId, action: event.action })
    return ok(result)
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('handleApplication error', err)
    return fail('HANDLE_APP_FAIL', err.message || '处理失败')
  }
}
