// 共享：服务端字段校验，禁止信任客户端
const { BizError } = require('./response')

const NICKNAME_MIN = 2
const NICKNAME_MAX = 14
const GYM_MAX = 32
const NOTE_MAX = 200
const PRICE_DESC_MAX = 60
const APPLICATION_MESSAGE_MAX = 120
const REPORT_DESC_MAX = 200
const PARTNER_MAX = 5
const PRICE_AMOUNT_MAX = 9999

const VALID_MODES = ['partner', 'paid_belay']
const VALID_CLIMB_TYPES = ['top_rope', 'lead']
const VALID_BELAY = ['learning', 'reviewing', 'mutual', 'guide']
const VALID_CITY_CODES = ['shanghai', 'hangzhou', 'beijing', 'shenzhen', 'guangzhou', 'chengdu']

function trim(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function assert(cond, code, message) {
  if (!cond) throw new BizError(code, message)
}

function ensureLen(value, min, max, code, message) {
  const v = trim(value)
  assert(v.length >= min && v.length <= max, code, message)
  return v
}

function ensureEnum(value, list, code, message) {
  assert(list.indexOf(value) >= 0, code, message)
  return value
}

function ensureDate(value) {
  assert(/^\d{4}-\d{2}-\d{2}$/.test(value || ''), 'INVALID_DATE', '日期格式错误')
  return value
}

function ensureTime(value) {
  assert(/^\d{2}:\d{2}$/.test(value || ''), 'INVALID_TIME', '时间格式错误')
  return value
}

function ensurePartnerCount(value) {
  const num = Number(value)
  assert(Number.isInteger(num) && num > 0 && num <= PARTNER_MAX,
    'INVALID_PARTNER_COUNT', '搭子人数无效')
  return num
}

function ensurePriceAmount(value) {
  if (value === '' || value == null) return 0
  const num = Number(value)
  assert(!Number.isNaN(num) && num >= 0 && num <= PRICE_AMOUNT_MAX,
    'INVALID_PRICE', '金额无效')
  return num
}

module.exports = {
  trim,
  assert,
  ensureLen,
  ensureEnum,
  ensureDate,
  ensureTime,
  ensurePartnerCount,
  ensurePriceAmount,
  VALID_MODES,
  VALID_CLIMB_TYPES,
  VALID_BELAY,
  VALID_CITY_CODES,
  NICKNAME_MIN,
  NICKNAME_MAX,
  GYM_MAX,
  NOTE_MAX,
  PRICE_DESC_MAX,
  APPLICATION_MESSAGE_MAX,
  REPORT_DESC_MAX
}
