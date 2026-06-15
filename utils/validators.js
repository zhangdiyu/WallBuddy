// 字段校验工具：所有规则与云函数侧保持一致。
// 客户端校验只是为了提示，最终判定以服务端返回为准。

const NICKNAME_MIN = 2
const NICKNAME_MAX = 14
const GYM_MIN = 2
const GYM_MAX = 32
const NOTE_MAX = 200
const PRICE_DESC_MAX = 60
const APPLICATION_MESSAGE_MAX = 120
const REPORT_DESC_MAX = 200
const PRICE_AMOUNT_MAX = 9999

function asTrimmed(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function lenIn(str, min, max) {
  const len = asTrimmed(str).length
  return len >= min && len <= max
}

function isYyyyMmDd(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value || '')
}

function isHhMm(value) {
  return /^\d{2}:\d{2}$/.test(value || '')
}

function isPositiveInt(value) {
  return Number.isInteger(value) && value > 0
}

function validateNickname(value) {
  return lenIn(value, NICKNAME_MIN, NICKNAME_MAX)
    ? null
    : `昵称需要 ${NICKNAME_MIN}-${NICKNAME_MAX} 个字符`
}

function validateGym(value) {
  return lenIn(value, GYM_MIN, GYM_MAX)
    ? null
    : `岩馆名称需要 ${GYM_MIN}-${GYM_MAX} 个字符`
}

function validateNote(value) {
  if (!value) return null
  return value.length <= NOTE_MAX ? null : `补充说明不超过 ${NOTE_MAX} 字`
}

function validatePriceAmount(value) {
  if (value === '' || value == null) return null
  const num = Number(value)
  if (Number.isNaN(num) || num < 0) return '请填写合法的金额'
  if (num > PRICE_AMOUNT_MAX) return '金额过大，请联系平台核实'
  return null
}

function validateApplicationMessage(value) {
  if (!value) return null
  return value.length <= APPLICATION_MESSAGE_MAX
    ? null
    : `留言不超过 ${APPLICATION_MESSAGE_MAX} 字`
}

function validateReportDescription(value) {
  if (!value) return null
  return value.length <= REPORT_DESC_MAX
    ? null
    : `补充说明不超过 ${REPORT_DESC_MAX} 字`
}

function validatePostForm(form) {
  const errors = {}
  if (!isYyyyMmDd(form.eventDate)) errors.eventDate = '请选择约攀日期'
  if (!isHhMm(form.eventTime)) errors.eventTime = '请选择集合时间'
  const gymErr = validateGym(form.gymName)
  if (gymErr) errors.gymName = gymErr
  if (!Array.isArray(form.climbTypes) || form.climbTypes.length === 0) {
    errors.climbTypes = '请至少选择一种攀爬类型'
  }
  if (!form.gradeMin || !form.gradeMax) errors.grade = '请选择难度区间'
  if (!isPositiveInt(form.partnerCount)) errors.partnerCount = '请填写需要的搭子人数'
  if (form.mode === 'paid_belay') {
    const priceErr = validatePriceAmount(form.priceAmount)
    if (priceErr) errors.priceAmount = priceErr
    if (!form.priceDescription || !form.priceDescription.trim()) {
      errors.priceDescription = '请说明费用包含的内容'
    } else if (form.priceDescription.length > PRICE_DESC_MAX) {
      errors.priceDescription = `费用说明不超过 ${PRICE_DESC_MAX} 字`
    }
    if (!form.belayDeclaration || !form.belayDeclaration.trim()) {
      errors.belayDeclaration = '请勾选保护能力声明'
    }
  }
  const noteErr = validateNote(form.note)
  if (noteErr) errors.note = noteErr
  return errors
}

module.exports = {
  NICKNAME_MIN,
  NICKNAME_MAX,
  GYM_MAX,
  NOTE_MAX,
  PRICE_DESC_MAX,
  APPLICATION_MESSAGE_MAX,
  REPORT_DESC_MAX,
  PRICE_AMOUNT_MAX,
  validateNickname,
  validateGym,
  validateNote,
  validatePriceAmount,
  validateApplicationMessage,
  validateReportDescription,
  validatePostForm
}
