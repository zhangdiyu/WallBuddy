const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')
const {
  ok, fail, BizError, getOpenId, recordAudit, rateLimit,
  contentAudit, APPLICATION_MESSAGE_MAX
} = shared

exports.main = async (event) => {
  try {
    const openId = getOpenId()
    await rateLimit(openId, 'applyToPost')
    if (!event.postId) throw new BizError('INVALID_POST_ID', '缺少 postId')
    const db = cloud.database()
    const _ = db.command
    const now = db.serverDate()

    const message = String(event.message || '').slice(0, APPLICATION_MESSAGE_MAX)

    const cur = await db.collection('posts').doc(event.postId).get().catch(() => ({ data: null }))
    const post = cur.data
    if (!post) throw new BizError('POST_NOT_FOUND', '约攀不存在')
    if (post.status !== 'published') throw new BizError('POST_NOT_OPEN', '当前状态不接受申请')
    if (post.expiresAt && post.expiresAt.getTime && post.expiresAt.getTime() <= Date.now()) {
      throw new BizError('POST_EXPIRED', '约攀已过期')
    }
    if (post.ownerOpenId === openId) throw new BizError('SELF_APPLY', '不能申请自己的发布')
    if ((post.acceptedCount || 0) >= post.partnerCount) {
      throw new BizError('POST_FULL', '名额已满')
    }

    // 拉黑双向校验
    const blocks = await db.collection('blocks').where({
      $or: [
        { ownerOpenId: openId, blockedOpenId: post.ownerOpenId },
        { ownerOpenId: post.ownerOpenId, blockedOpenId: openId }
      ]
    }).limit(1).get()
    if (blocks.data.length > 0) throw new BizError('BLOCKED', '无法申请此约攀')

    // 同人同贴的有效申请去重
    const existing = await db.collection('applications').where({
      postId: event.postId,
      applicantOpenId: openId,
      status: _.in(['pending', 'accepted'])
    }).limit(1).get()
    if (existing.data.length > 0) {
      throw new BizError('DUPLICATE_APPLICATION', '已存在有效申请')
    }

    if (message) {
      const audit = await contentAudit.checkText(message, openId)
      if (!audit.passed) throw new BizError('MESSAGE_REJECTED', '留言未通过审核')
    }

    const created = await db.collection('applications').add({
      data: {
        postId: event.postId,
        applicantOpenId: openId,
        ownerOpenId: post.ownerOpenId,
        message,
        status: 'pending',
        contactReleasedAt: null,
        createdAt: now,
        updatedAt: now
      }
    })

    await db.collection('posts').doc(event.postId).update({
      data: { applicationCount: _.inc(1), updatedAt: now }
    })

    await recordAudit(openId, 'applyToPost', { postId: event.postId, applicationId: created._id })
    return ok({ applicationId: created._id })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('applyToPost error', err)
    return fail('APPLY_FAIL', err.message || '申请失败')
  }
}
