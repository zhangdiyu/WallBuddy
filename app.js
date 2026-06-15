// 全局应用：初始化云开发、维护登录态、统一错误捕获
const { pickEnv, AGREEMENT_VERSION, PRIVACY_VERSION } = require('./config/env')
const userService = require('./services/users')

App({
  globalData: {
    appName: '岩友',
    cloudReady: false,
    user: null,
    agreementVersion: AGREEMENT_VERSION,
    privacyVersion: PRIVACY_VERSION
  },

  onLaunch() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
      return
    }
    const env = pickEnv()
    wx.cloud.init({ env: env.envId, traceUser: true })
    this.globalData.cloudReady = true

    // 异步登录，不阻塞首屏
    this.ensureLogin().catch(err => {
      console.error('login error', err)
    })
  },

  async ensureLogin(force) {
    if (!force && this.globalData.user) return this.globalData.user
    try {
      const data = await userService.login({})
      this.globalData.user = data.user
      // 登录成功后通知已经订阅的页面
      const cbs = this._loginCbs || []
      cbs.forEach(cb => { try { cb(data.user) } catch (e) {} })
      this._loginCbs = []
      return data.user
    } catch (err) {
      console.error('ensureLogin failed', err)
      throw err
    }
  },

  onUserLoaded(callback) {
    if (this.globalData.user) {
      callback(this.globalData.user)
      return
    }
    this._loginCbs = this._loginCbs || []
    this._loginCbs.push(callback)
  },

  setUser(user) {
    this.globalData.user = user
  }
})
