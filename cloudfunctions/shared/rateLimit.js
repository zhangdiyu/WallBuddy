// 共享：基于数据库的限频
// 每个 (openId, action) 在指定窗口内最多 N 次

const cloud = require('wx-server-sdk')
const { BizError } = require('./response')

const RULES = {
  createPost: { windowMs: 60 * 60 * 1000, limit: 5, message: '发布过于频繁，请稍后再试' },
  applyToPost: { windowMs: 10 * 60 * 1000, limit: 10, message: '申请过于频繁' },
  reportContent: { windowMs: 60 * 60 * 1000, limit: 5, message: '举报次数过多' },
  updateProfile: { windowMs: 5 * 60 * 1000, limit: 10, message: '操作过于频繁' }
}

async function rateLimit(openId, action) {
  const rule = RULES[action]
  if (!rule || !openId) return
  const db = cloud.database()
  const now = Date.now()
  const since = new Date(now - rule.windowMs)
  const count = await db.collection('audit_logs')
    .where({
      _openid: openId,
      action,
      createdAt: db.command.gte(since)
    })
    .count()
  if (count.total >= rule.limit) {
    throw new BizError('RATE_LIMITED', rule.message)
  }
}

module.exports = { rateLimit, RULES }
