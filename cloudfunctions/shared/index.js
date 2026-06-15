// 共享模块入口：每个云函数 require('shared') 即可
module.exports = Object.assign(
  {},
  require('./response'),
  require('./time'),
  require('./validators'),
  require('./auth'),
  require('./audit'),
  require('./rateLimit'),
  { contentAudit: require('./contentAudit') }
)
