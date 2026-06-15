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

    const where = {
      ownerOpenId: openId,
      status: _.neq('deleted')
    }

    let q = db.collection('posts').where(where).orderBy('createdAt', 'desc').limit(PAGE_SIZE)
    if (event.cursor && event.cursor.createdAt && event.cursor._id) {
      const cursorAt = new Date(event.cursor.createdAt)
      q = db.collection('posts').where(_.and([
        where,
        _.or([
          { createdAt: _.lt(cursorAt) },
          { createdAt: cursorAt, _id: _.lt(event.cursor._id) }
        ])
      ])).orderBy('createdAt', 'desc').orderBy('_id', 'desc').limit(PAGE_SIZE)
    }
    const result = await q.get()
    const last = result.data[result.data.length - 1]
    const nextCursor = result.data.length === PAGE_SIZE && last
      ? { createdAt: last.createdAt, _id: last._id }
      : null

    return ok({ posts: result.data, nextCursor })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('listMyPosts error', err)
    return fail('LIST_MY_POSTS_FAIL', err.message || '加载失败')
  }
}
