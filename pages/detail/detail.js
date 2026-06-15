const postsService = require('../../services/posts')
const appsService = require('../../services/applications')
const { showError } = require('../../services/cloud')
const { formatDateLabel, relativeLabel } = require('../../utils/time')
const { POST_STATUS, BELAY_LEVELS, APPLICATION_STATUS } = require('../../utils/constants')

const BELAY_MAP = BELAY_LEVELS.reduce((acc, b) => { acc[b.value] = b.label; return acc }, {})

Page({
  data: {
    post: null,
    loading: true,
    submitting: false,
    showApplyDialog: false,
    applyMessage: '',
    matchedContact: null,
    statusLabel: '',
    statusClass: 'published'
  },

  onLoad(options) {
    this.postId = options.id
    this.refresh()
  },

  onShow() {
    if (!this.data.loading && this.postId) this.refresh()
  },

  async refresh() {
    this.setData({ loading: true })
    try {
      const res = await postsService.getPost(this.postId)
      const post = this.shape(res.post)
      this.setData({
        post,
        statusLabel: POST_STATUS[post.status] || post.status,
        statusClass: post.status,
        loading: false
      })
      // 已组队的话同时拉取联系方式
      if (post.viewerApplicationStatus === 'accepted' || post.isOwner === false && false) {
        this.loadContact()
      }
    } catch (err) {
      showError(err)
      this.setData({ loading: false })
      setTimeout(() => wx.navigateBack(), 600)
    }
  },

  shape(p) {
    const isPaid = p.mode === 'paid_belay'
    const author = (p.author && p.author.nickname) || '岩友'
    const climbTypes = p.climbTypes || []
    const climbLabel = climbTypes.length
      ? climbTypes.map(t => t === 'lead' ? '先锋' : '顶绳').join(' / ')
      : '—'
    return Object.assign({}, p, {
      author,
      avatarText: author.slice(0, 1),
      dateLabel: formatDateLabel(p.eventDate),
      grade: p.gradeMin === p.gradeMax ? p.gradeMin : `${p.gradeMin} – ${p.gradeMax}`,
      modeLabel: isPaid ? '收费保护' : '找搭子',
      climbLabel,
      belayLabel: BELAY_MAP[p.belayLevel] || p.belayLevel,
      slot: `${p.acceptedCount || 0} / ${p.partnerCount}`,
      relative: relativeLabel(p.createdAt),
      myAppLabel: APPLICATION_STATUS[p.viewerApplicationStatus] || ''
    })
  },

  async loadContact() {
    try {
      // 通过列表找到自己的 application
      const res = await appsService.listMyApplications(null)
      const mine = (res.applications || []).find(
        a => a.postId === this.postId && a.status === 'accepted'
      )
      if (mine) {
        const c = await appsService.getMatchedContact(mine.applicationId)
        this.setData({ matchedContact: c.counterpart })
      }
    } catch (err) {
      // 不阻塞主流程
      console.warn('loadContact', err)
    }
  },

  openApplyDialog() {
    if (!this.data.post || this.data.post.isOwner) return
    if (this.data.post.viewerApplicationStatus === 'pending') {
      wx.showToast({ title: '已申请，等待对方回复', icon: 'none' })
      return
    }
    this.setData({ showApplyDialog: true, applyMessage: '' })
  },

  closeApplyDialog() {
    this.setData({ showApplyDialog: false })
  },

  onApplyMessageInput(e) {
    this.setData({ applyMessage: e.detail.value })
  },

  async submitApply() {
    if (this.data.submitting) return
    this.setData({ submitting: true })
    try {
      await appsService.applyToPost(this.postId, this.data.applyMessage)
      wx.showToast({ title: '已发送申请', icon: 'success' })
      this.setData({ showApplyDialog: false })
      setTimeout(() => this.refresh(), 600)
    } catch (err) {
      showError(err)
    } finally {
      this.setData({ submitting: false })
    }
  },

  async cancelApply() {
    wx.showModal({
      title: '取消申请？',
      content: '取消后想再次申请请重新发起。',
      confirmColor: '#c84d29',
      success: async (r) => {
        if (!r.confirm) return
        try {
          // 找到我的申请
          const res = await appsService.listMyApplications(null)
          const mine = (res.applications || []).find(
            a => a.postId === this.postId && a.status === 'pending'
          )
          if (!mine) {
            wx.showToast({ title: '未找到申请', icon: 'none' })
            return
          }
          await appsService.cancelApplication(mine.applicationId)
          wx.showToast({ title: '已取消', icon: 'success' })
          setTimeout(() => this.refresh(), 400)
        } catch (err) {
          showError(err)
        }
      }
    })
  },

  manageApplications() {
    wx.navigateTo({ url: `/pages/applications-manage/applications-manage?postId=${this.postId}` })
  },

  cancelPost() {
    wx.showModal({
      title: '取消这次约攀？',
      content: '已申请的伙伴会收到通知，未处理的申请会作废。',
      confirmColor: '#c84d29',
      success: async (r) => {
        if (!r.confirm) return
        try {
          await postsService.cancelPost(this.postId)
          wx.showToast({ title: '已取消', icon: 'success' })
          setTimeout(() => this.refresh(), 400)
        } catch (err) {
          showError(err)
        }
      }
    })
  },

  deletePost() {
    wx.showModal({
      title: '删除发布？',
      content: '删除后无法恢复，已确认的伙伴也无法再看到联系方式。',
      confirmColor: '#c84d29',
      success: async (r) => {
        if (!r.confirm) return
        try {
          await postsService.deletePost(this.postId)
          wx.showToast({ title: '已删除', icon: 'success' })
          setTimeout(() => wx.navigateBack(), 500)
        } catch (err) {
          showError(err)
        }
      }
    })
  },

  goReport() {
    wx.navigateTo({
      url: `/pages/report/report?targetType=post&targetId=${this.postId}&targetOpenId=${this.data.post.ownerOpenId}`
    })
  },

  blockOwner() {
    wx.showModal({
      title: '拉黑该用户？',
      content: '拉黑后将不再看到对方的发布，对方也看不到你的。',
      confirmColor: '#c84d29',
      success: async (r) => {
        if (!r.confirm) return
        try {
          const userService = require('../../services/users')
          await userService.blockUser(this.data.post.ownerOpenId)
          wx.showToast({ title: '已拉黑', icon: 'success' })
          setTimeout(() => wx.navigateBack(), 500)
        } catch (err) {
          showError(err)
        }
      }
    })
  },

  copyContact() {
    if (!this.data.matchedContact || !this.data.matchedContact.contactMethod) return
    wx.setClipboardData({ data: this.data.matchedContact.contactMethod })
  },

  onShareAppMessage() {
    const p = this.data.post
    if (!p) return {}
    return {
      title: `${p.dateLabel}，一起去${p.gymName}攀岩`,
      path: `/pages/detail/detail?id=${this.postId}`
    }
  }
})
