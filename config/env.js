// 多环境云开发配置
// 上线前请把 prod 的 envId 替换为生产环境真实值。
const ENVS = {
  dev: {
    envId: 'wallbuddy-dev-0',
    label: '开发环境'
  },
  trial: {
    envId: 'wallbuddy-trial-0',
    label: '体验环境'
  },
  prod: {
    envId: 'wallbuddy-prod-0',
    label: '生产环境'
  }
}

// 通过 wx.getAccountInfoSync() 的 envVersion 自动选择，回退到 dev
function pickEnv() {
  try {
    const info = wx.getAccountInfoSync && wx.getAccountInfoSync()
    const version = info && info.miniProgram && info.miniProgram.envVersion
    if (version === 'release') return ENVS.prod
    if (version === 'trial') return ENVS.trial
    return ENVS.dev
  } catch (err) {
    return ENVS.dev
  }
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
