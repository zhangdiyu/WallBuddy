const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')
const { ok, fail, BizError, getOpenId, recordAudit } = shared

exports.main = async (event) => {
  try {
    const openId = getOpenId()
    if (!event.targetOpenId) throw new BizError('INVALID_ID', '缺少 targetOpenId')
    if (event.targetOpenId === openId) throw new BizError('INVALID_TARGET', '不能拉黑自己')
    const db = cloud.database()
    const exist = await db.collection('blocks').where({
      ownerOpenId: openId, blockedOpenId: event.targetOpenId
    }).limit(1).get()
    if (exist.data.length === 0) {
      await db.collection('blocks').add({
        data: {
          ownerOpenId: openId,
          blockedOpenId: event.targetOpenId,
          createdAt: db.serverDate()
        }
      })
    }
    await recordAudit(openId, 'blockUser', { targetOpenId: event.targetOpenId })
    return ok({ blocked: true })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('blockUser error', err)
    return fail('BLOCK_FAIL', err.message || '操作失败')
  }
}
