const { formatDateLabel } = require('../../utils/date')

Page({
  data: {
    activeTab: 'mine',
    minePosts: [],
    joinedPosts: [],
    displayPosts: [],
    profile: {
      climbType: '顶绳 / 先锋',
      grade: '5.10a',
      belayLevel: '熟练，可互保'
    }
  },

  onShow() {
    this.loadPosts()
  },

  loadPosts() {
    const posts = (wx.getStorageSync(getApp().globalData.storageKey) || []).map(post => ({
      ...post,
      dateLabel: formatDateLabel(post.date)
    }))
    const minePosts = posts.filter(post => post.mine)
    const joinedPosts = posts.filter(post => post.joined && !post.mine)
    this.setData({ minePosts, joinedPosts }, () => this.syncDisplay())
  },

  switchTab(event) {
    this.setData({ activeTab: event.currentTarget.dataset.tab }, () => this.syncDisplay())
  },

  syncDisplay() {
    this.setData({
      displayPosts: this.data.activeTab === 'mine' ? this.data.minePosts : this.data.joinedPosts
    })
  },

  openDetail(event) {
    wx.navigateTo({ url: `/pages/detail/detail?id=${event.currentTarget.dataset.id}` })
  },

  goPublish() {
    wx.switchTab({ url: '/pages/publish/publish' })
  },

  goHome() {
    wx.switchTab({ url: '/pages/home/home' })
  },

  handleEmptyAction() {
    if (this.data.activeTab === 'mine') {
      this.goPublish()
      return
    }
    this.goHome()
  },

  editProfile() {
    wx.showModal({
      title: '个人资料',
      content: '正式版将接入微信登录，并支持认证保护能力、常去岩馆和体重差偏好。',
      showCancel: false,
      confirmColor: '#e05a33'
    })
  },

  showSafety() {
    wx.showModal({
      title: '安全第一',
      content: '组队前请核验对方保护能力；上墙前完成伙伴检查；遵守场馆规定。平台只提供信息撮合，不对用户能力、收费服务或现场安全作担保。',
      showCancel: false,
      confirmColor: '#e05a33'
    })
  }
})
