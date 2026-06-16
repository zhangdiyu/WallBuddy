const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')
const { ok, fail, BizError, getOpenId } = shared

const PAGE_SIZE = 12

function shapeListPost(post) {
  return {
    postId: post._id,
    ownerOpenId: post.ownerOpenId,
    author: post.authorSnapshot || { nickname: '岩友', avatarFileId: '' },
    mode: post.mode,
    climbTypes: post.climbTypes || (post.climbType ? [post.climbType] : []),
    eventDate: post.eventDate,
    eventTime: post.eventTime || '',
    eventAt: post.eventAt,
    cityCode: post.cityCode,
    cityName: post.cityName,
    gymName: post.gymName,
    gradeMin: post.gradeMin,
    gradeMax: post.gradeMax,
    belayLevel: post.belayLevel,
    partnerCount: post.partnerCount,
    acceptedCount: post.acceptedCount || 0,
    priceAmount: post.priceAmount || 0,
    priceDescription: post.priceDescription || '',
    note: post.note || '',
    createdAt: post.createdAt
  }
}

exports.main = async (event) => {
  try {
    const openId = getOpenId()
    const db = cloud.database()
    const _ = db.command
    const filters = event.filters || {}
    const now = new Date()

    const conditions = [
      { status: 'published' },
      { expiresAt: _.gt(now) }
    ]
    if (filters.cityCode && filters.cityCode !== 'all') conditions.push({ cityCode: filters.cityCode })
    // climbTypes 是数组字段；查询单值时云数据库会判断元素是否包含
    if (filters.climbType && filters.climbType !== 'all') conditions.push({ climbTypes: filters.climbType })
    if (filters.mode === 'paid_belay') conditions.push({ mode: 'paid_belay' })
    if (filters.mode === 'partner') conditions.push({ mode: 'partner' })
    if (filters.eventDate) conditions.push({ eventDate: filters.eventDate })

    // 模糊搜索：关键词匹配岩馆、城市、备注、昵称
    if (filters.keyword) {
      const kw = filters.keyword.trim()
      if (kw) {
        const regex = db.RegExp({ regexp: kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), options: 'i' })
        conditions.push(_.or([
          { gymName: regex },
          { cityName: regex },
          { note: regex },
          { 'authorSnapshot.nickname': regex }
        ]))
      }
    }

    if (filters.gradeBucket && filters.gradeBucket !== 'all') {
      // 简单的难度桶筛选，按 gradeMin 字符串前缀匹配
      const map = {
        beginner: ['5.7', '5.8', '5.9'],
        intermediate: ['5.10'],
        advanced: ['5.11'],
        expert: ['5.12', '5.13']
      }
      const bucket = map[filters.gradeBucket]
      if (bucket) {
        conditions.push({
          gradeMin: _.in(
            bucket.flatMap(prefix => prefix === '5.10' || prefix === '5.11' || prefix === '5.12'
              ? [`${prefix}a`, `${prefix}b`, `${prefix}c`, `${prefix}d`, prefix]
              : [prefix])
          )
        })
      }
    }

    // 拉黑用户的发布隐藏
    const blockedBy = await db.collection('blocks').where({
      $or: [{ ownerOpenId: openId }, { blockedOpenId: openId }]
    }).limit(200).get()
    const blockedOpenIds = new Set()
    blockedBy.data.forEach(b => {
      blockedOpenIds.add(b.ownerOpenId === openId ? b.blockedOpenId : b.ownerOpenId)
    })
    if (blockedOpenIds.size > 0) {
      conditions.push({ ownerOpenId: _.nin(Array.from(blockedOpenIds)) })
    }

    const where = _.and(conditions)

    let q = db.collection('posts').where(where).orderBy('eventAt', 'asc').orderBy('_id', 'asc').limit(PAGE_SIZE)
    // 游标分页：传入上一页最后一条的 eventAt 与 _id
    if (event.cursor && event.cursor.eventAt && event.cursor._id) {
      const cursorEventAt = new Date(event.cursor.eventAt)
      q = db.collection('posts').where(_.and([
        where,
        _.or([
          { eventAt: _.gt(cursorEventAt) },
          { eventAt: cursorEventAt, _id: _.gt(event.cursor._id) }
        ])
      ])).orderBy('eventAt', 'asc').orderBy('_id', 'asc').limit(PAGE_SIZE)
    }

    const result = await q.get()
    const posts = result.data.map(shapeListPost)
    const last = result.data[result.data.length - 1]
    const nextCursor = result.data.length === PAGE_SIZE && last
      ? { eventAt: last.eventAt, _id: last._id }
      : null

    return ok({ posts, nextCursor })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('listPosts error', err)
    return fail('LIST_POSTS_FAIL', err.message || '加载失败')
  }
}
