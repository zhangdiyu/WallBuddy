const { formatDateLabel } = require('../../utils/date')

Page({
  data: {
    posts: [],
    filteredPosts: [],
    cityCount: 0,
    cityOptions: ['全部城市', '上海', '杭州', '北京', '深圳', '广州', '成都'],
    typeOptions: ['全部类型', '顶绳', '先锋'],
    gradeOptions: ['全部难度', '5.8 - 5.9', '5.10', '5.11', '5.12+'],
    cityIndex: 0,
    typeIndex: 0,
    gradeIndex: 0,
    filterDate: '',
    paidOnly: false
  },

  onShow() {
    this.loadPosts()
  },

  onPullDownRefresh() {
    this.loadPosts()
    wx.stopPullDownRefresh()
  },

  loadPosts() {
    const storageKey = getApp().globalData.storageKey
    const posts = (wx.getStorageSync(storageKey) || []).map(post => ({
      ...post,
      dateLabel: formatDateLabel(post.date)
    }))
    const cityCount = new Set(posts.map(post => post.city)).size
    this.setData({ posts, cityCount }, () => this.applyFilters())
  },

  onCityChange(event) {
    this.setData({ cityIndex: Number(event.detail.value) }, () => this.applyFilters())
  },

  onTypeChange(event) {
    this.setData({ typeIndex: Number(event.detail.value) }, () => this.applyFilters())
  },

  onGradeChange(event) {
    this.setData({ gradeIndex: Number(event.detail.value) }, () => this.applyFilters())
  },

  onDateChange(event) {
    this.setData({ filterDate: event.detail.value }, () => this.applyFilters())
  },

  togglePaid() {
    this.setData({ paidOnly: !this.data.paidOnly }, () => this.applyFilters())
  },

  resetFilters() {
    this.setData({
      cityIndex: 0,
      typeIndex: 0,
      gradeIndex: 0,
      filterDate: '',
      paidOnly: false
    }, () => this.applyFilters())
  },

  applyFilters() {
    const city = this.data.cityOptions[this.data.cityIndex]
    const type = this.data.typeOptions[this.data.typeIndex]
    const grade = this.data.gradeOptions[this.data.gradeIndex]
    const filteredPosts = this.data.posts.filter(post => {
      const cityMatched = city === '全部城市' || post.city === city
      const typeMatched = type === '全部类型' || post.climbType === type
      const dateMatched = !this.data.filterDate || post.date === this.data.filterDate
      const paidMatched = !this.data.paidOnly || post.paidBelay
      const gradeMatched = grade === '全部难度' || post.grade.includes(grade.replace('+', ''))
      return cityMatched && typeMatched && dateMatched && paidMatched && gradeMatched
    })
    this.setData({ filteredPosts })
  },

  openDetail(event) {
    wx.navigateTo({ url: `/pages/detail/detail?id=${event.currentTarget.dataset.id}` })
  },

  goPublish() {
    wx.switchTab({ url: '/pages/publish/publish' })
  }
})
