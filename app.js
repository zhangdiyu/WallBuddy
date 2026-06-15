App({
  globalData: {
    appName: '岩友',
    storageKey: 'wallbuddy_posts'
  },

  onLaunch() {
    const posts = wx.getStorageSync(this.globalData.storageKey)
    if (!Array.isArray(posts) || !posts.length) {
      const { seedPosts } = require('./utils/seed')
      wx.setStorageSync(this.globalData.storageKey, seedPosts)
    }
  }
})
