// 时间工具：业务日期统一按 Asia/Shanghai 处理。
// 客户端不直接信任本地时区，重要的过期判断由云函数完成。

const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000
const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

// 把 YYYY-MM-DD 解析成北京时间当天 00:00 的 Date 对象
function parseShanghaiDate(yyyyMmDd) {
  if (!yyyyMmDd) return null
  // toISOString 返回 UTC，所以这里用 +08:00 显式标注
  const d = new Date(`${yyyyMmDd}T00:00:00+08:00`)
  return Number.isNaN(d.getTime()) ? null : d
}

// 给定北京时间日期，返回对应"次日 00:00"的 Date，用于 expiresAt
function nextDayShanghai(yyyyMmDd) {
  const base = parseShanghaiDate(yyyyMmDd)
  if (!base) return null
  return new Date(base.getTime() + 24 * 60 * 60 * 1000)
}

function formatDateLabel(yyyyMmDd) {
  const date = parseShanghaiDate(yyyyMmDd)
  if (!date) return ''
  const local = new Date(date.getTime() + SHANGHAI_OFFSET_MS - new Date().getTimezoneOffset() * 60 * 1000)
  // 优先按本地展示；用 UTC 字段读取避免移动端时区差异
  const utc = new Date(date.getTime())
  const m = utc.getUTCMonth() + 1
  const d = utc.getUTCDate()
  const w = WEEKDAYS[utc.getUTCDay()]
  return `${m}月${d}日 ${w}`
}

function todayShanghai() {
  const nowUtc = Date.now()
  const shanghai = new Date(nowUtc + SHANGHAI_OFFSET_MS)
  const y = shanghai.getUTCFullYear()
  const m = String(shanghai.getUTCMonth() + 1).padStart(2, '0')
  const d = String(shanghai.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function relativeLabel(isoOrDate) {
  if (!isoOrDate) return ''
  const date = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate)
  if (Number.isNaN(date.getTime())) return ''
  const diffMs = Date.now() - date.getTime()
  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour
  if (diffMs < minute) return '刚刚'
  if (diffMs < hour) return `${Math.floor(diffMs / minute)} 分钟前`
  if (diffMs < day) return `${Math.floor(diffMs / hour)} 小时前`
  if (diffMs < 7 * day) return `${Math.floor(diffMs / day)} 天前`
  const m = date.getMonth() + 1
  const d = date.getDate()
  return `${m}月${d}日`
}

// 判断给定日期是否已过期（北京时间次日 00:00 起）
function isExpired(yyyyMmDd) {
  const expiresAt = nextDayShanghai(yyyyMmDd)
  if (!expiresAt) return true
  return Date.now() >= expiresAt.getTime()
}

module.exports = {
  parseShanghaiDate,
  nextDayShanghai,
  formatDateLabel,
  todayShanghai,
  relativeLabel,
  isExpired,
  WEEKDAYS
}
