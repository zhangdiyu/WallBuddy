// 定时清理：每天 00:10 北京时间触发
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const shared = require('./shared')
const { ok, fail, recordAudit } = shared

const ARCHIVE_RETENTION_MS = 30 * 24 * 60 * 60 * 1000 // 归档保留 30 天

exports.main = async () => {
  const start = Date.now()
  const db = cloud.database()
  const _ = db.command
  const now = new Date()
  const archiveBefore = new Date(now.getTime() - ARCHIVE_RETENTION_MS)

  const stats = {
    expiredPosts: 0,
    expiredApplications: 0,
    purgedPosts: 0,
    purgedApplications: 0,
    purgedAuditLogs: 0,
    failures: 0
  }

  try {
    // 1. 把过期且仍有效的发布改为 expired，分批分页
    const BATCH = 100
    while (true) {
      const res = await db.collection('posts').where({
        status: _.in(['published', 'reviewing', 'full']),
        expiresAt: _.lte(now)
      }).limit(BATCH).get()
      if (res.data.length === 0) break
      for (const p of res.data) {
        try {
          await db.collection('posts').doc(p._id).update({
            data: { status: 'expired', expiredAt: now, updatedAt: now }
          })
          stats.expiredPosts += 1
        } catch (e) {
          stats.failures += 1
        }
      }
      if (res.data.length < BATCH) break
    }

    // 2. 把这些过期发布的 pending 申请也标过期
    while (true) {
      const expiredPosts = await db.collection('posts').where({
        status: 'expired'
      }).field({ _id: true }).limit(100).get()
      if (expiredPosts.data.length === 0) break
      const ids = expiredPosts.data.map(p => p._id)
      const apps = await db.collection('applications').where({
        postId: _.in(ids),
        status: 'pending'
      }).limit(100).get()
      if (apps.data.length === 0) break
      for (const app of apps.data) {
        try {
          await db.collection('applications').doc(app._id).update({
            data: { status: 'expired', updatedAt: now }
          })
          stats.expiredApplications += 1
        } catch (e) {
          stats.failures += 1
        }
      }
      if (apps.data.length < 100) break
    }

    // 3. 物理删除过保留期的归档数据
    const oldPosts = await db.collection('posts').where({
      status: _.in(['expired', 'cancelled', 'deleted', 'rejected']),
      updatedAt: _.lt(archiveBefore)
    }).limit(100).get()
    for (const p of oldPosts.data) {
      try {
        await db.collection('posts').doc(p._id).remove()
        stats.purgedPosts += 1
      } catch (e) {
        stats.failures += 1
      }
    }

    const oldApps = await db.collection('applications').where({
      status: _.in(['cancelled', 'rejected', 'expired']),
      updatedAt: _.lt(archiveBefore)
    }).limit(100).get()
    for (const a of oldApps.data) {
      try {
        await db.collection('applications').doc(a._id).remove()
        stats.purgedApplications += 1
      } catch (e) {
        stats.failures += 1
      }
    }

    // 4. 审计日志保留 90 天
    const auditBefore = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
    const oldLogs = await db.collection('audit_logs').where({
      createdAt: _.lt(auditBefore)
    }).limit(200).get()
    for (const l of oldLogs.data) {
      try {
        await db.collection('audit_logs').doc(l._id).remove()
        stats.purgedAuditLogs += 1
      } catch (e) {
        stats.failures += 1
      }
    }

    stats.elapsedMs = Date.now() - start
    await recordAudit('system', 'cleanupExpiredPosts', stats)
    console.log('cleanupExpiredPosts done', stats)
    return ok(stats)
  } catch (err) {
    console.error('cleanupExpiredPosts error', err)
    stats.error = err.message
    return fail('CLEANUP_FAIL', err.message || '清理失败', stats)
  }
}
