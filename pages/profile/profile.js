const postsService = require('../../services/posts')
const appsService = require('../../services/applications')
const { showError } = require('../../services/cloud')
const { formatDateLabel, relativeLabel } = require('../../utils/time')
const { POST_STATUS, APPLICATION_STATUS, BELAY_LEVELS } = require('../../utils/constants')

const BELAY_MAP = BELAY_LEVELS.reduce((acc, b) => { acc[b.value] = b.label; return acc }, {})

Page({
  data: {
    activeTab: 'mine',
    user: null,
    minePosts: [],
    minePostsCursor: null,
    mineHasMore: true,
    myApps: [],
    myAppsCursor: null,
    myAppsHasMore: true,
    loading: false,
    profile: {
      climbType: '—',
      grade: '—',
      belayLevel: '—'
    }
  },

  onLoad() {
    const app = getApp()
    app.onUserLoaded(user => this.applyUser(user))
  },

  onShow() {
    const app = getApp()
    if (app.globalData.user) this.applyUser(app.globalData.user)
    this.refreshActive()
  },

  applyUser(user) {
    if (!user) return
    const climbTypes = (user.climbTypes || []).map(t => t === 'lead' ? '先锋' : '顶绳').join(' / ') || '—'
    const grade = user.gradeMin && user.gradeMax
      ? (user.gradeMin === user.gradeMax ? user.gradeMin : `${user.gradeMin} – ${user.gradeMax}`)
      : '—'
    this.setData({
      user,
      profile: {
        climbType: climbTypes,
        grade,
        belayLevel: BELAY_MAP[user.belayLevel] || '—'
      }
    })
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    if (tab === this.data.activeTab) return
    this.setData({ activeTab: tab }, () => this.refreshActive())
  },

  async refreshActive() {
    if (this.data.activeTab === 'mine') {
      await this.loadMine(true)
    } else {
      await this.loadApps(true)
    }
  },

  async loadMine(reset) {
    this.setData({ loading: true })
    try {
      const cursor = reset ? null : this.data.minePostsCursor
      const res = await postsService.listMyPosts(cursor)
      const posts = (res.posts || []).map(p => this.shapePost(p))
      this.setData({
        minePosts: reset ? posts : this.data.minePosts.concat(posts),
        minePostsCursor: res.nextCursor,
        mineHasMore: Boolean(res.nextCursor)
      })
    } catch (err) {
      showError(err)
    } finally {
      this.setData({ loading: false })
    }
  },

  async loadApps(reset) {
    this.setData({ loading: true })
    try {
      const cursor = reset ? null : this.data.myAppsCursor
      const res = await appsService.listMyApplications(cursor)
      const apps = (res.applications || []).map(a => this.shapeApp(a))
      this.setData({
        myApps: reset ? apps : this.data.myApps.concat(apps),
        myAppsCursor: res.nextCursor,
        myAppsHasMore: Boolean(res.nextCursor)
      })
    } catch (err) {
      showError(err)
    } finally {
      this.setData({ loading: false })
    }
  },

  onReachBottom() {
    if (this.data.activeTab === 'mine' && this.data.mineHasMore) this.loadMine(false)
    else if (this.data.activeTab === 'joined' && this.data.myAppsHasMore) this.loadApps(false)
  },

  shapePost(p) {
    const climbTypes = p.climbTypes || (p.climbType ? [p.climbType] : [])
    return {
      postId: p._id,
      gymName: p.gymName,
      dateLabel: formatDateLabel(p.eventDate),
      eventTime: p.eventTime || '',
      cityName: p.cityName,
      climbLabel: climbTypes.length
        ? climbTypes.map(t => t === 'lead' ? '先锋' : '顶绳').join(' / ')
        : '—',
      modeLabel: p.mode === 'paid_belay' ? '收费保护' : '找搭子',
      grade: p.gradeMin === p.gradeMax ? p.gradeMin : `${p.gradeMin} – ${p.gradeMax}`,
      slot: `${p.acceptedCount || 0}/${p.partnerCount}`,
      applicationCount: p.applicationCount || 0,
      statusLabel: POST_STATUS[p.status] || p.status,
      statusClass: p.status,
      relative: relativeLabel(p.createdAt)
    }
  },

  shapeApp(a) {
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
      author: post.author && post.author.nickname || '岩友',
      modeLabel: post.mode === 'paid_belay' ? '收费保护' : '找搭子',
      climbLabel: climbTypes.length
        ? climbTypes.map(t => t === 'lead' ? '先锋' : '顶绳').join(' / ')
        : '—',
      dateLabel: formatDateLabel(post.eventDate),
      eventTime: post.eventTime || '',
      grade: post.gradeMin && post.gradeMax
        ? (post.gradeMin === post.gradeMax ? post.gradeMin : `${post.gradeMin} – ${post.gradeMax}`)
        : '—',
      relative: relativeLabel(a.createdAt)
    }
  },

  openDetail(e) {
    wx.navigateTo({ url: `/pages/detail/detail?id=${e.currentTarget.dataset.id}` })
  },

  goPublish() {
    wx.switchTab({ url: '/pages/publish/publish' })
  },

  goHome() {
    wx.switchTab({ url: '/pages/home/home' })
  },

  editProfile() {
    wx.navigateTo({ url: '/pages/profile-edit/profile-edit' })
  },

  goApplications() {
    wx.navigateTo({ url: '/pages/applications/applications' })
  },

  goSettings() {
    wx.navigateTo({ url: '/pages/settings/settings' })
  },

  goSafety() {
    wx.navigateTo({ url: '/pages/safety/safety' })
  },

  handleEmpty() {
    if (this.data.activeTab === 'mine') this.goPublish()
    else this.goHome()
  }
})
