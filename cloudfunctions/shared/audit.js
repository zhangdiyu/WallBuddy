// 共享：审计日志
const cloud = require('wx-server-sdk')

async function recordAudit(openId, action, payload) {
  try {
    const db = cloud.database()
    await db.collection('audit_logs').add({
      data: {
        _openid: openId || 'system',
        action,
        payload: payload || {},
        createdAt: db.serverDate()
      }
    })
  } catch (err) {
    // 审计写失败不应影响主业务
    console.error('audit failed', action, err)
  }
}

module.exports = { recordAudit }
