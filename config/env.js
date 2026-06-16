// 多环境云开发配置
// 上线前请把 prod 的 envId 替换为生产环境真实值。
const ENVS = {
  dev: {
    envId: 'cloud1-d2g34cpl6b7ae3b9f',
    label: '开发环境'
  }
}

function pickEnv() {
  return ENVS.dev
}

module.exports = {
  ENVS,
  pickEnv,
  // 订阅消息模板 ID（部署时替换为真实 ID）
  TEMPLATE_IDS: {
    applicationCreated: 'TPL_APPLICATION_CREATED',
    applicationHandled: 'TPL_APPLICATION_HANDLED',
    postCancelled: 'TPL_POST_CANCELLED',
    eventReminder: 'TPL_EVENT_REMINDER'
  },
  // 协议与隐私政策版本，发版时同步递增
  AGREEMENT_VERSION: '1.0.0',
  PRIVACY_VERSION: '1.0.0'
}
