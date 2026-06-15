const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')

const {
  ok, fail, BizError, getOpenId, recordAudit,
  ensureLen, ensureDate, ensureTime, ensurePartnerCount, ensurePriceAmount,
  contentAudit, combineShanghaiDateTime, expiresAtFromEventDate,
  GYM_MAX, NOTE_MAX, PRICE_DESC_MAX
} = shared

exports.main = async (event) => {
  try {
    const openId = getOpenId()
    if (!event.postId) throw new BizError('INVALID_POST_ID', '缺少 postId')
    const db = cloud.database()
    const posts = db.collection('posts')
    const now = db.serverDate()

    const cur = await posts.doc(event.postId).get().catch(() => ({ data: null }))
    const post = cur.data
    if (!post) throw new BizError('POST_NOT_FOUND', '约攀不存在')
    if (post.ownerOpenId !== openId) throw new BizError('FORBIDDEN', '不能修改他人发布')
    if (['cancelled', 'expired', 'deleted', 'rejected'].indexOf(post.status) >= 0) {
      throw new BizError('STATUS_LOCKED', '当前状态不允许修改')
    }

    const update = { updatedAt: now }
    let needReaudit = false
    let needRecomputeExpiry = false

    if (event.gymName !== undefined) {
      update.gymName = ensureLen(event.gymName, 2, GYM_MAX, 'INVALID_GYM', '岩馆名称长度不合法')
      needReaudit = true
    }
    if (event.note !== undefined) {
      update.note = String(event.note || '').slice(0, NOTE_MAX)
      needReaudit = true
    }
    if (event.partnerCount !== undefined) {
      update.partnerCount = ensurePartnerCount(event.partnerCount)
      if (post.acceptedCount && update.partnerCount < post.acceptedCount) {
        throw new BizError('PARTNER_COUNT_TOO_LOW', '已组队人数大于新名额')
      }
    }
    if (event.priceAmount !== undefined && post.mode === 'paid_belay') {
      update.priceAmount = ensurePriceAmount(event.priceAmount)
    }
    if (event.priceDescription !== undefined && post.mode === 'paid_belay') {
      update.priceDescription = ensureLen(event.priceDescription, 2, PRICE_DESC_MAX,
        'INVALID_PRICE_DESC', '请填写费用说明')
      needReaudit = true
    }
    if (event.eventDate !== undefined) {
      update.eventDate = ensureDate(event.eventDate)
      needRecomputeExpiry = true
    }
    if (event.eventTime !== undefined) {
      update.eventTime = ensureTime(event.eventTime)
      needRecomputeExpiry = true
    }
    if (needRecomputeExpiry) {
      const date = update.eventDate || post.eventDate
      const time = update.eventTime || (post.eventTime || '00:00')
      const eventAt = combineShanghaiDateTime(date, time)
      const expiresAt = expiresAtFromEventDate(date)
      if (!eventAt || !expiresAt) throw new BizError('INVALID_EVENT_AT', '日期时间错误')
      if (expiresAt.getTime() <= Date.now()) throw new BizError('PAST_EVENT', '不能改到过去时间')
      update.eventAt = eventAt
      update.expiresAt = expiresAt
    }

    if (needReaudit) {
      const text = `${update.gymName || post.gymName} ${update.note || post.note} ${update.priceDescription || post.priceDescription}`
      const audit = await contentAudit.checkText(text, openId)
      if (audit.passed) {
        update.contentAuditStatus = 'passed'
        update.status = post.status === 'reviewing' ? 'published' : post.status
      } else {
        update.contentAuditStatus = 'pending_review'
        update.status = 'reviewing'
      }
    }

    await posts.doc(event.postId).update({ data: update })
    await recordAudit(openId, 'updatePost', { postId: event.postId, keys: Object.keys(update) })
    return ok({ postId: event.postId })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('updatePost error', err)
    return fail('UPDATE_POST_FAIL', err.message || '修改失败')
  }
}
