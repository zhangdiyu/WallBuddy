const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')
const { ok, fail, BizError, getOpenId, recordAudit } = shared

exports.main = async (event) => {
  try {
    const openId = getOpenId()
    if (!event.targetOpenId) throw new BizError('INVALID_ID', '缺少 targetOpenId')
    const db = cloud.database()
    await db.collection('blocks').where({
      ownerOpenId: openId, blockedOpenId: event.targetOpenId
    }).remove()
    await recordAudit(openId, 'unblockUser', { targetOpenId: event.targetOpenId })
    return ok({ blocked: false })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('unblockUser error', err)
    return fail('UNBLOCK_FAIL', err.message || '操作失败')
  }
}
