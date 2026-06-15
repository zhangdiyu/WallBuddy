// 共享：上下文身份
const cloud = require('wx-server-sdk')
const { BizError } = require('./response')

// 管理员白名单：从环境变量读取，避免硬编码
function getAdminOpenIds() {
  const raw = process.env.ADMIN_OPENIDS || ''
  return raw.split(',').map(s => s.trim()).filter(Boolean)
}

function getOpenId() {
  const ctx = cloud.getWXContext()
  if (!ctx || !ctx.OPENID) {
    throw new BizError('NO_OPENID', '请重新登录')
  }
  return ctx.OPENID
}

function ensureAdmin(openId) {
  const list = getAdminOpenIds()
  if (list.indexOf(openId) < 0) {
    throw new BizError('FORBIDDEN', '无管理员权限')
  }
}

module.exports = { getOpenId, ensureAdmin, getAdminOpenIds }
