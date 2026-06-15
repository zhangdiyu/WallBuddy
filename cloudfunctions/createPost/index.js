const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')

const {
  ok, fail, BizError, getOpenId, recordAudit, rateLimit,
  ensureLen, ensureEnum, ensureDate, ensureTime,
  ensurePartnerCount, ensurePriceAmount, contentAudit,
  combineShanghaiDateTime, expiresAtFromEventDate,
  GYM_MAX, NOTE_MAX, PRICE_DESC_MAX,
  VALID_MODES, VALID_CLIMB_TYPES, VALID_BELAY, VALID_CITY_CODES
} = shared

exports.main = async (event) => {
  try {
    const openId = getOpenId()
    await rateLimit(openId, 'createPost')
    const db = cloud.database()
    const now = db.serverDate()

    const mode = ensureEnum(event.mode, VALID_MODES, 'INVALID_MODE', '类型无效')
    // climbTypes：可多选数组，至少一个有效值
    const climbTypes = Array.isArray(event.climbTypes)
      ? event.climbTypes.filter(v => VALID_CLIMB_TYPES.indexOf(v) >= 0)
      : []
    if (climbTypes.length === 0) {
      throw new BizError('INVALID_CLIMB_TYPE', '请至少选择一种攀爬类型')
    }
    const belayLevel = ensureEnum(event.belayLevel, VALID_BELAY, 'INVALID_BELAY', '保护等级无效')
    const cityCode = ensureEnum(event.cityCode, VALID_CITY_CODES, 'INVALID_CITY', '城市无效')
    const eventDate = ensureDate(event.eventDate)
    const eventTime = ensureTime(event.eventTime)
    const gymName = ensureLen(event.gymName, 2, GYM_MAX, 'INVALID_GYM', '岩馆名称长度不合法')
    const partnerCount = ensurePartnerCount(event.partnerCount)
    const note = (event.note || '').slice(0, NOTE_MAX)
    const gradeMin = String(event.gradeMin || '').slice(0, 12)
    const gradeMax = String(event.gradeMax || '').slice(0, 12)
    if (!gradeMin || !gradeMax) throw new BizError('INVALID_GRADE', '请选择难度区间')

    let priceAmount = 0
    let priceDescription = ''
    if (mode === 'paid_belay') {
      priceAmount = ensurePriceAmount(event.priceAmount)
      priceDescription = ensureLen(event.priceDescription, 2, PRICE_DESC_MAX,
        'INVALID_PRICE_DESC', '请填写费用说明')
    }

    const eventAt = combineShanghaiDateTime(eventDate, eventTime)
    if (!eventAt) throw new BizError('INVALID_EVENT_AT', '日期时间格式错误')
    const expiresAt = expiresAtFromEventDate(eventDate)
    if (!expiresAt) throw new BizError('INVALID_EXPIRES', '过期时间计算失败')
    if (expiresAt.getTime() <= Date.now()) {
      throw new BizError('PAST_EVENT', '不能发布过去的约攀')
    }

    const noteAudit = await contentAudit.checkText(`${gymName} ${note} ${priceDescription}`, openId)
    const contentAuditStatus = noteAudit.passed ? 'passed' : 'pending_review'

    // 取作者快照
    const userRes = await db.collection('users').where({ _openid: openId }).limit(1).get()
    const user = userRes.data[0] || {}

    const doc = {
      ownerOpenId: openId,
      authorSnapshot: {
        nickname: user.nickname || '岩友',
        avatarFileId: user.avatarFileId || ''
      },
      mode,
      climbTypes,
      eventDate,
      eventAt,
      expiresAt,
      cityCode,
      cityName: event.cityName || cityCode,
      gymName,
      gradeMin,
      gradeMax,
      gradeSystem: 'YDS',
      belayLevel,
      partnerCount,
      priceAmount,
      priceUnit: priceAmount > 0 ? (event.priceUnit || 'session') : '',
      priceDescription,
      note,
      status: contentAuditStatus === 'passed' ? 'published' : 'reviewing',
      applicationCount: 0,
      acceptedCount: 0,
      contentAuditStatus,
      createdAt: now,
      updatedAt: now
    }

    const created = await db.collection('posts').add({ data: doc })
    await recordAudit(openId, 'createPost', { postId: created._id, mode })
    return ok({ postId: created._id, status: doc.status })
  } catch (err) {
    if (err instanceof BizError) return fail(err.code, err.message, err.detail)
    console.error('createPost error', err)
    return fail('CREATE_POST_FAIL', err.message || '发布失败')
  }
}
