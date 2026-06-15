const { formatDateLabel } = require('../../utils/date')

Page({
  data: {
    post: null
  },

  onLoad(options) {
    this.postId = options.id
    this.loadPost()
  },

  onShow() {
    if (this.postId) this.loadPost()
  },

  loadPost() {
    const posts = wx.getStorageSync(getApp().globalData.storageKey) || []
    const post = posts.find(item => item.id === this.postId)
    if (!post) {
      wx.showToast({ title: '这条约攀已不存在', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 800)
      return
    }
    this.setData({
      post: {
        ...post,
        dateLabel: formatDateLabel(post.date)
      }
    })
  },

  toggleJoin() {
    const storageKey = getApp().globalData.storageKey
    const posts = wx.getStorageSync(storageKey) || []
    const joined = !this.data.post.joined
    const nextPosts = posts.map(item => item.id === this.postId ? { ...item, joined } : item)
    wx.setStorageSync(storageKey, nextPosts)
    this.setData({ 'post.joined': joined })
    wx.showToast({
      title: joined ? '已发送组队申请' : '已取消申请',
      icon: 'none'
    })
  },

  deletePost() {
    wx.showModal({
      title: '删除这条发布？',
      content: '删除后无法恢复。',
      confirmColor: '#e05a33',
      success: result => {
        if (!result.confirm) return
        const storageKey = getApp().globalData.storageKey
        const posts = wx.getStorageSync(storageKey) || []
        wx.setStorageSync(storageKey, posts.filter(item => item.id !== this.postId))
        wx.showToast({ title: '已删除', icon: 'success' })
        setTimeout(() => wx.switchTab({ url: '/pages/profile/profile' }), 500)
      }
    })
  },

  onShareAppMessage() {
    return {
      title: `${this.data.post.dateLabel}，一起去${this.data.post.gym}攀岩`,
      path: `/pages/detail/detail?id=${this.postId}`
    }
  }
})
