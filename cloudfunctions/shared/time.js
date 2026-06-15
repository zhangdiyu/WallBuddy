// 共享：时间与过期
const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000

function parseShanghaiDate(yyyyMmDd) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(yyyyMmDd || '')) return null
  const d = new Date(`${yyyyMmDd}T00:00:00+08:00`)
  return Number.isNaN(d.getTime()) ? null : d
}

function combineShanghaiDateTime(yyyyMmDd, hhMm) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(yyyyMmDd || '')) return null
  if (!/^\d{2}:\d{2}$/.test(hhMm || '')) return null
  const d = new Date(`${yyyyMmDd}T${hhMm}:00+08:00`)
  return Number.isNaN(d.getTime()) ? null : d
}

// 业务过期时刻：次日北京时间 00:00
function expiresAtFromEventDate(yyyyMmDd) {
  const base = parseShanghaiDate(yyyyMmDd)
  if (!base) return null
  return new Date(base.getTime() + 24 * 60 * 60 * 1000)
}

// 把任意时间转成"北京时间今天 00:00"
function shanghaiTodayStart(now) {
  const ts = now ? now.getTime() : Date.now()
  const shifted = new Date(ts + SHANGHAI_OFFSET_MS)
  shifted.setUTCHours(0, 0, 0, 0)
  return new Date(shifted.getTime() - SHANGHAI_OFFSET_MS)
}

module.exports = {
  parseShanghaiDate,
  combineShanghaiDateTime,
  expiresAtFromEventDate,
  shanghaiTodayStart
}
