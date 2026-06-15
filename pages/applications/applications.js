const appsService = require('../../services/applications')
const { showError } = require('../../services/cloud')
const { formatDateLabel, relativeLabel } = require('../../utils/time')
const { APPLICATION_STATUS } = require('../../utils/constants')

Page({
  data: {
    applications: [],
    cursor: null,
    hasMore: true,
    loading: false
  },

  onShow() {
    this.refresh()
  },

  onPullDownRefresh() {
    this.refresh().finally(() => wx.stopPullDownRefresh())
  },

  onReachBottom() {
    if (this.data.hasMore) this.loadMore()
  },

  async refresh() {
    this.setData({ loading: true })
    try {
      const res = await appsService.listMyApplications(null)
      const list = (res.applications || []).map(a => this.shape(a))
      this.setData({
        applications: list,
        cursor: res.nextCursor,
        hasMore: Boolean(res.nextCursor)
      })
    } catch (err) {
      showError(err)
    } finally {
      this.setData({ loading: false })
    }
  },

  async loadMore() {
    if (this.data.loading) return
    this.setData({ loading: true })
    try {
      const res = await appsService.listMyApplications(this.data.cursor)
      const list = (res.applications || []).map(a => this.shape(a))
      this.setData({
        applications: this.data.applications.concat(list),
        cursor: res.nextCursor,
        hasMore: Boolean(res.nextCursor)
      })
    } catch (err) {
      showError(err)
    } finally {
      this.setData({ loading: false })
    }
  },

  shape(a) {
    const post = a.post || {}
    const climbTypes = post.climbTypes || []
    return {
      applicationId: a.applicationId,
      postId: a.postId,
      message: a.message,
      statusLabel: APPLICATION_STATUS[a.status] || a.status,
      statusClass: a.status,
      gymName: post.gymName || '约攀已删除',
      cityName: post.cityName || '',
      dateLabel: formatDateLabel(post.eventDate),
      eventTime: post.eventTime || '',
      modeLabel: post.mode === 'paid_belay' ? '收费保护' : '找搭子',
      climbLabel: climbTypes.length
        ? climbTypes.map(t => t === 'lead' ? '先锋' : '顶绳').join(' / ')
        : '—',
      author: post.author && post.author.nickname || '岩友',
      grade: post.gradeMin && post.gradeMax
        ? (post.gradeMin === post.gradeMax ? post.gradeMin : `${post.gradeMin} – ${post.gradeMax}`)
        : '—',
      relative: relativeLabel(a.createdAt),
      isPending: a.status === 'pending',
      isAccepted: a.status === 'accepted'
    }
  },

  goDetail(e) {
    wx.navigateTo({ url: `/pages/detail/detail?id=${e.currentTarget.dataset.id}` })
  },

  goHome() {
    wx.switchTab({ url: '/pages/home/home' })
  },

  cancelOne(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '取消这条申请？',
      confirmColor: '#c84d29',
      success: async (r) => {
        if (!r.confirm) return
        try {
          await appsService.cancelApplication(id)
          wx.showToast({ title: '已取消', icon: 'success' })
          setTimeout(() => this.refresh(), 300)
        } catch (err) {
          showError(err)
        }
      }
    })
  }
})
