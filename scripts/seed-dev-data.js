// 开发环境种子数据脚本
// 用法（在已 wx.cloud.init() 的环境中）：
//   node scripts/seed-dev-data.js
// 或在云开发控制台 - 数据库 - 导入 中按集合粘贴下方对象。

const now = new Date()

const users = [
  {
    _openid: 'seed-openid-anlan',
    nickname: '阿岚',
    avatarFileId: '',
    city: '上海', cityCode: 'shanghai',
    climbTypes: ['lead', 'top_rope'],
    gradeMin: '5.10a', gradeMax: '5.11a',
    belayLevel: 'mutual', belayDeclaration: '',
    contactMethod: 'wechat:demo_anlan',
    agreementVersion: '1.0.0', privacyVersion: '1.0.0',
    status: 'active',
    createdAt: now, updatedAt: now, lastLoginAt: now
  },
  {
    _openid: 'seed-openid-chris',
    nickname: 'Chris',
    avatarFileId: '',
    city: '上海', cityCode: 'shanghai',
    climbTypes: ['top_rope'],
    gradeMin: '5.9', gradeMax: '5.10c',
    belayLevel: 'reviewing', belayDeclaration: '',
    contactMethod: 'wechat:demo_chris',
    agreementVersion: '1.0.0', privacyVersion: '1.0.0',
    status: 'active',
    createdAt: now, updatedAt: now, lastLoginAt: now
  }
]

const posts = [
  {
    ownerOpenId: 'seed-openid-anlan',
    authorSnapshot: { nickname: '阿岚', avatarFileId: '' },
    mode: 'partner', climbTypes: ['top_rope', 'lead'],
    eventDate: '2026-06-20', eventTime: '14:00',
    eventAt: new Date('2026-06-20T14:00:00+08:00'),
    expiresAt: new Date('2026-06-21T00:00:00+08:00'),
    cityCode: 'shanghai', cityName: '上海',
    gymName: '香蕉攀岩馆 · 徐汇店',
    gradeMin: '5.10a', gradeMax: '5.11a', gradeSystem: 'YDS',
    belayLevel: 'mutual', partnerCount: 1,
    priceAmount: 0, priceUnit: '', priceDescription: '',
    note: '想刷几条耐力线，节奏轻松，安全检查认真。',
    status: 'published',
    applicationCount: 0, acceptedCount: 0,
    contentAuditStatus: 'passed',
    createdAt: now, updatedAt: now
  }
]

module.exports = { users, posts }

if (require.main === module) {
  console.log(JSON.stringify({ users, posts }, null, 2))
}
