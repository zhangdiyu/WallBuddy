const userService = require('../../services/users')
const { showError } = require('../../services/cloud')

Page({
  data: {
    user: null
  },

  onShow() {
    const app = getApp()
    if (app.globalData.user) this.setData({ user: app.globalData.user })
  },

  goAgreement() { wx.navigateTo({ url: '/pages/agreement/agreement' }) },
  goPrivacy() { wx.navigateTo({ url: '/pages/privacy/privacy' }) },
  goSafety() { wx.navigateTo({ url: '/pages/safety/safety' }) },
  goEdit() { wx.navigateTo({ url: '/pages/profile-edit/profile-edit' }) },

  contactSupport() {
    wx.showModal({
      title: '联系平台',
      content: '反馈邮箱：support@wallbuddy.app\n紧急安全问题请同时联系当地相关部门。',
      showCancel: false,
      confirmColor: '#c84d29'
    })
  },

  clearCache() {
    wx.showModal({
      title: '清除本地缓存？',
      content: '只会清除非敏感的筛选项与草稿。',
      confirmColor: '#c84d29',
      success: r => {
        if (!r.confirm) return
        try { wx.clearStorageSync() } catch (e) {}
        wx.showToast({ title: '已清除', icon: 'success' })
      }
    })
  },

  deleteAccount() {
    wx.showModal({
      title: '注销账号？',
      content: '注销后你的发布将被隐藏，待处理申请会自动取消。该操作不可恢复。',
      confirmColor: '#c84d29',
      confirmText: '确认注销',
      success: async r => {
        if (!r.confirm) return
        try {
          await userService.deleteAccount()
          wx.showToast({ title: '账号已注销', icon: 'success' })
          setTimeout(() => wx.reLaunch({ url: '/pages/home/home' }), 800)
        } catch (err) {
          showError(err)
        }
      }
    })
  }
})
