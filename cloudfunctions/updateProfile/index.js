const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')

const {
  ok, fail, BizError, getOpenId, recordAudit, rateLimit,
  ensureLen, ensureEnum, contentAudit,
  NICKNAME_MIN, NICKNAME_MAX, VALID_BELAY, VALID_CITY_CODES
} = shared

exports.main = async (event) => {
  try {
    const openId = getOpenId()
    await rateLimit(openId, 'updateProfile')
    const db = cloud.database()
    const users = db.collection('users')

    const update = {}
    if (event.nickname !== undefined) {
      const nickname = ensureLen(event.nickname, NICKNAME_MIN, NICKNAME_MAX,
        'INVALID_NICKNAME', `昵称需要 ${NICKNAME_MIN}-${NICKNAME_MAX} 字`)
      const audit = await contentAudit.checkText(nickname, openId)
      if (!audit.passed) throw new BizError('NICKNAME_REJECTED', '昵称未通过内容审核')
      update.nickname = nickname
    }
    if (event.avatarFileId !== undefined) {
      update.avatarFileId = String(event.avatarFileId || '')
    }
    if (event.cityCode !== undefined) {
      ensureEnum(event.cityCode, VALID_CITY_CODES, 'INVALID_CITY', '城市无效')
      update.cityCode = event.cityCode
      update.city = event.city || event.cityCode
    }
    if (Array.isArray(event.climbTypes)) {
      update.climbTypes = event.climbTypes.filter(v => v === 'top_rope' || v === 'lead')
    }
    if (event.gradeMin !== undefined) update.gradeMin = String(event.gradeMin || '')
    if (event.gradeMax !== undefined) update.gradeMax = String(event.gradeMax || '')
    if (event.belayLevel !== undefined) {
      ensureEnum(event.belayLevel, VALID_BELAY, 'INVALID_BELAY', '保护等级无效')
      update.belayLevel = event.belayLevel
    }
    if (event.belayDeclaration !== undefined) {
      update.belayDeclaration = String(event.belayDeclaration || '').slice(0, 100)
    }
    if (event.contactMethod !== undefined) {
      const contact = String(event.contactMethod || '').slice(0, 60)
      // 联系方式不调用文本审核（含微信号常被误判），但也不公开存储
      update.contactMethod = contact
    }
    if (event.agreementVersion) update.agreementVersion = String(event.agreementVersion)
    if (event.privacyVersion) update.privacyVersion = String(event.privacyVersion)

    update.updatedAt = db.serverDate()

    const existing = await users.where({ _openid: openId }).limit(1).get()
    if (existing.data.length === 0) {
      throw new BizError('USER_NOT_FOUND', '用户不存在，请重新登录')
    }
    const userDoc = existing.data[0]
    await users.doc(userDoc._id).update({ data: update })
    await recordAudit(openId, 'updateProfile', { keys: Object.keys(update) })

    const fresh = await users.doc(userDoc._id).get()
    return ok({ user: fresh.data })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('updateProfile error', err)
    return fail('UPDATE_PROFILE_FAIL', err.message || '更新失败')
  }
}
