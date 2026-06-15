const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')
const { ok, fail, BizError, getOpenId, recordAudit } = shared

// 已组队的双方才能拿到对方联系方式
exports.main = async (event) => {
  try {
    const openId = getOpenId()
    if (!event.applicationId) throw new BizError('INVALID_ID', '缺少 applicationId')
    const db = cloud.database()

    const appRes = await db.collection('applications').doc(event.applicationId).get().catch(() => ({ data: null }))
    const app = appRes.data
    if (!app) throw new BizError('APP_NOT_FOUND', '申请不存在')
    if (app.status !== 'accepted') throw new BizError('NOT_MATCHED', '尚未组队成功')
    if (app.applicantOpenId !== openId && app.ownerOpenId !== openId) {
      throw new BizError('FORBIDDEN', '无权查看')
    }

    const counterpartOpenId = app.applicantOpenId === openId ? app.ownerOpenId : app.applicantOpenId
    const userRes = await db.collection('users').where({ _openid: counterpartOpenId }).limit(1).get()
    const user = userRes.data[0]
    if (!user) throw new BizError('USER_NOT_FOUND', '对方信息不可用')

    await recordAudit(openId, 'getMatchedContact', { applicationId: event.applicationId })

    return ok({
      applicationId: event.applicationId,
      counterpart: {
        nickname: user.nickname,
        avatarFileId: user.avatarFileId || '',
        contactMethod: user.contactMethod || '',
        belayLevel: user.belayLevel,
        gradeMin: user.gradeMin || '',
        gradeMax: user.gradeMax || ''
      }
    })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('getMatchedContact error', err)
    return fail('GET_CONTACT_FAIL', err.message || '获取失败')
  }
}
