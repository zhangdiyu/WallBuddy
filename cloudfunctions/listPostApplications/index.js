const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')
const { ok, fail, BizError, getOpenId } = shared

const PAGE_SIZE = 30

exports.main = async (event) => {
  try {
    const openId = getOpenId()
    if (!event.postId) throw new BizError('INVALID_POST_ID', '缺少 postId')
    const db = cloud.database()
    const _ = db.command

    // 仅发布者可查看
    const postRes = await db.collection('posts').doc(event.postId).get().catch(() => ({ data: null }))
    const post = postRes.data
    if (!post) throw new BizError('POST_NOT_FOUND', '约攀不存在')
    if (post.ownerOpenId !== openId) throw new BizError('FORBIDDEN', '无权查看')

    let q = db.collection('applications').where({ postId: event.postId })
      .orderBy('createdAt', 'asc').limit(PAGE_SIZE)
    if (event.cursor && event.cursor.createdAt && event.cursor._id) {
      const cursorAt = new Date(event.cursor.createdAt)
      q = db.collection('applications').where(_.and([
        { postId: event.postId },
        _.or([
          { createdAt: _.gt(cursorAt) },
          { createdAt: cursorAt, _id: _.gt(event.cursor._id) }
        ])
      ])).orderBy('createdAt', 'asc').orderBy('_id', 'asc').limit(PAGE_SIZE)
    }
    const apps = (await q.get()).data
    if (apps.length === 0) {
      return ok({ applications: [], nextCursor: null, post: { partnerCount: post.partnerCount, acceptedCount: post.acceptedCount || 0, status: post.status } })
    }

    const openIds = Array.from(new Set(apps.map(a => a.applicantOpenId)))
    const usersRes = await db.collection('users').where({ _openid: _.in(openIds) }).get()
    const userMap = new Map(usersRes.data.map(u => [u._openid, u]))

    const list = apps.map(a => {
      const u = userMap.get(a.applicantOpenId) || {}
      return {
        applicationId: a._id,
        message: a.message,
        status: a.status,
        createdAt: a.createdAt,
        applicant: {
          openId: a.applicantOpenId,
          nickname: u.nickname || '岩友',
          avatarFileId: u.avatarFileId || '',
          belayLevel: u.belayLevel || '',
          gradeMin: u.gradeMin || '',
          gradeMax: u.gradeMax || ''
        }
      }
    })
    const last = apps[apps.length - 1]
    const nextCursor = apps.length === PAGE_SIZE && last
      ? { createdAt: last.createdAt, _id: last._id } : null

    return ok({
      applications: list,
      nextCursor,
      post: { partnerCount: post.partnerCount, acceptedCount: post.acceptedCount || 0, status: post.status }
    })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('listPostApplications error', err)
    return fail('LIST_POST_APPS_FAIL', err.message || '加载失败')
  }
}
