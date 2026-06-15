const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')
const { ok, fail, BizError, getOpenId } = shared

const PAGE_SIZE = 12

exports.main = async (event) => {
  try {
    const openId = getOpenId()
    const db = cloud.database()
    const _ = db.command

    let q = db.collection('applications')
      .where({ applicantOpenId: openId })
      .orderBy('createdAt', 'desc')
      .limit(PAGE_SIZE)

    if (event.cursor && event.cursor.createdAt && event.cursor._id) {
      const cursorAt = new Date(event.cursor.createdAt)
      q = db.collection('applications').where(_.and([
        { applicantOpenId: openId },
        _.or([
          { createdAt: _.lt(cursorAt) },
          { createdAt: cursorAt, _id: _.lt(event.cursor._id) }
        ])
      ])).orderBy('createdAt', 'desc').orderBy('_id', 'desc').limit(PAGE_SIZE)
    }

    const apps = (await q.get()).data
    if (apps.length === 0) return ok({ applications: [], nextCursor: null })

    // 关联拉一次发布快照
    const postIds = Array.from(new Set(apps.map(a => a.postId)))
    const postsRes = await db.collection('posts').where({ _id: _.in(postIds) }).get()
    const postsMap = new Map(postsRes.data.map(p => [p._id, p]))

    const list = apps.map(app => {
      const post = postsMap.get(app.postId) || null
      return {
        applicationId: app._id,
        postId: app.postId,
        status: app.status,
        message: app.message,
        createdAt: app.createdAt,
        updatedAt: app.updatedAt,
        post: post ? {
          gymName: post.gymName,
          eventDate: post.eventDate,
          eventTime: post.eventTime || '',
          climbTypes: post.climbTypes || (post.climbType ? [post.climbType] : []),
          mode: post.mode,
          cityName: post.cityName,
          gradeMin: post.gradeMin,
          gradeMax: post.gradeMax,
          status: post.status,
          author: post.authorSnapshot
        } : null
      }
    })

    const last = apps[apps.length - 1]
    const nextCursor = apps.length === PAGE_SIZE && last
      ? { createdAt: last.createdAt, _id: last._id } : null
    return ok({ applications: list, nextCursor })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('listMyApplications error', err)
    return fail('LIST_APPS_FAIL', err.message || '加载失败')
  }
}
