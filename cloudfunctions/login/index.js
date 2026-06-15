const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')

const { ok, fail, BizError, getOpenId, recordAudit, ensureLen, NICKNAME_MAX } = shared

exports.main = async (event) => {
  try {
    const openId = getOpenId()
    const db = cloud.database()
    const users = db.collection('users')
    const now = db.serverDate()

    const existing = await users.where({ _openid: openId }).limit(1).get()
    let userDoc

    if (existing.data.length === 0) {
      const initial = {
        _openid: openId,
        nickname: '岩友' + openId.slice(-4),
        avatarFileId: '',
        city: '',
        cityCode: '',
        climbTypes: [],
        gradeMin: '',
        gradeMax: '',
        belayLevel: 'reviewing',
        belayDeclaration: '',
        contactMethod: '',
        agreementVersion: '',
        privacyVersion: '',
        status: 'active',
        createdAt: now,
        updatedAt: now,
        lastLoginAt: now
      }
      const created = await users.add({ data: initial })
      userDoc = { _id: created._id, ...initial }
      await recordAudit(openId, 'login.create', {})
    } else {
      userDoc = existing.data[0]
      await users.doc(userDoc._id).update({
        data: { lastLoginAt: now, updatedAt: now }
      })
      await recordAudit(openId, 'login.update', {})
    }

    return ok({
      user: {
        userId: userDoc._id,
        openId,
        nickname: userDoc.nickname,
        avatarFileId: userDoc.avatarFileId,
        city: userDoc.city || '',
        cityCode: userDoc.cityCode || '',
        climbTypes: userDoc.climbTypes || [],
        gradeMin: userDoc.gradeMin || '',
        gradeMax: userDoc.gradeMax || '',
        belayLevel: userDoc.belayLevel || 'reviewing',
        agreementVersion: userDoc.agreementVersion || '',
        privacyVersion: userDoc.privacyVersion || '',
        status: userDoc.status
      }
    })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('login error', err)
    return fail('LOGIN_FAIL', err.message || '登录失败')
  }
}
