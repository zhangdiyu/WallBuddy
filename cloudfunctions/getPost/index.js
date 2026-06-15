const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')
const { ok, fail, BizError, getOpenId } = shared

// 详情：自己/已组队/任意用户能看到的字段不同
function shapePost(post, viewerOpenId, applicationStatus) {
  const isOwner = post.ownerOpenId === viewerOpenId
  const isMatched = applicationStatus === 'accepted'
  return {
    postId: post._id,
    ownerOpenId: post.ownerOpenId,
    isOwner,
    author: post.authorSnapshot || { nickname: '岩友', avatarFileId: '' },
    mode: post.mode,
    climbTypes: post.climbTypes || (post.climbType ? [post.climbType] : []),
    eventDate: post.eventDate,
    eventTime: post.eventTime || '',
    eventAt: post.eventAt,
    expiresAt: post.expiresAt,
    cityCode: post.cityCode,
    cityName: post.cityName,
    gymName: post.gymName,
    gradeMin: post.gradeMin,
    gradeMax: post.gradeMax,
    belayLevel: post.belayLevel,
    partnerCount: post.partnerCount,
    acceptedCount: post.acceptedCount || 0,
    applicationCount: post.applicationCount || 0,
    priceAmount: post.priceAmount || 0,
    priceUnit: post.priceUnit || '',
    priceDescription: post.priceDescription || '',
    note: post.note || '',
    status: post.status,
    contentAuditStatus: post.contentAuditStatus,
    createdAt: post.createdAt,
    canSeeContact: isMatched || isOwner,
    viewerApplicationStatus: applicationStatus || null
  }
}

exports.main = async (event) => {
  try {
    const openId = getOpenId()
    if (!event.postId) throw new BizError('INVALID_POST_ID', '缺少 postId')
    const db = cloud.database()
    const cur = await db.collection('posts').doc(event.postId).get().catch(() => ({ data: null }))
    const post = cur.data
    if (!post) throw new BizError('POST_NOT_FOUND', '约攀不存在')
    if (post.status === 'deleted') throw new BizError('POST_DELETED', '约攀已被删除')

    // 拉黑双向过滤
    const blocks = await db.collection('blocks').where({
      $or: [
        { ownerOpenId: openId, blockedOpenId: post.ownerOpenId },
        { ownerOpenId: post.ownerOpenId, blockedOpenId: openId }
      ]
    }).limit(1).get()
    if (blocks.data.length > 0 && post.ownerOpenId !== openId) {
      throw new BizError('BLOCKED', '无法访问此约攀')
    }

    // 查看者的申请状态
    let applicationStatus = null
    const myAppRes = await db.collection('applications')
      .where({ postId: event.postId, applicantOpenId: openId })
      .orderBy('createdAt', 'desc').limit(1).get()
    if (myAppRes.data.length) applicationStatus = myAppRes.data[0].status

    return ok({ post: shapePost(post, openId, applicationStatus) })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('getPost error', err)
    return fail('GET_POST_FAIL', err.message || '加载失败')
  }
}
