const appsService = require('../../services/applications')
const postsService = require('../../services/posts')
const { showError } = require('../../services/cloud')
const { formatDateLabel, relativeLabel } = require('../../utils/time')
const { APPLICATION_STATUS, BELAY_LEVELS } = require('../../utils/constants')

const BELAY_MAP = BELAY_LEVELS.reduce((acc, b) => { acc[b.value] = b.label; return acc }, {})

Page({
  data: {
    postId: '',
    post: null,
    applications: [],
    contacts: {},
    cursor: null,
    hasMore: true,
    loading: false,
    submittingId: ''
  },

  onLoad(options) {
    this.postId = options.postId
    this.setData({ postId: options.postId })
  },

  onShow() {
    this.loadAll()
  },

  async loadAll() {
    this.setData({ loading: true })
    try {
      const [postRes, listRes] = await Promise.all([
        postsService.getPost(this.postId),
        appsService.listPostApplications(this.postId, null)
      ])
      const apps = (listRes.applications || []).map(a => this.shape(a))

      // 已组队的拉取对方联系方式
      const contacts = {}
      await Promise.all(apps.filter(a => a.isAccepted).map(async a => {
        try {
          const c = await appsService.getMatchedContact(a.applicationId)
          contacts[a.applicationId] = c.counterpart
        } catch (e) { /* skip */ }
      }))
      this.setData({
        post: this.shapePost(postRes.post),
        applications: apps,
        contacts,
        cursor: listRes.nextCursor,
        hasMore: Boolean(listRes.nextCursor)
      })
    } catch (err) {
      showError(err)
    } finally {
      this.setData({ loading: false })
    }
  },

  shapePost(p) {
    const climbTypes = p.climbTypes || []
    return {
      postId: p.postId,
      gymName: p.gymName,
      dateLabel: formatDateLabel(p.eventDate),
      eventTime: p.eventTime || '',
      partnerCount: p.partnerCount,
      acceptedCount: p.acceptedCount || 0,
      modeLabel: p.mode === 'paid_belay' ? '收费保护' : '找搭子',
      climbLabel: climbTypes.length
        ? climbTypes.map(t => t === 'lead' ? '先锋' : '顶绳').join(' / ')
        : '—',
      slot: `${p.acceptedCount || 0} / ${p.partnerCount}`,
      isFull: (p.acceptedCount || 0) >= p.partnerCount
    }
  },

  shape(a) {
    return {
      applicationId: a.applicationId,
      message: a.message,
      statusLabel: APPLICATION_STATUS[a.status] || a.status,
      statusClass: a.status,
      isPending: a.status === 'pending',
      isAccepted: a.status === 'accepted',
      isRejected: a.status === 'rejected',
      relative: relativeLabel(a.createdAt),
      applicant: {
        nickname: a.applicant.nickname,
        avatarText: (a.applicant.nickname || '岩').slice(0, 1),
        belayLabel: BELAY_MAP[a.applicant.belayLevel] || '—',
        grade: a.applicant.gradeMin && a.applicant.gradeMax
          ? (a.applicant.gradeMin === a.applicant.gradeMax
              ? a.applicant.gradeMin
              : `${a.applicant.gradeMin} – ${a.applicant.gradeMax}`)
          : '—'
      }
    }
  },

  copyContact(e) {
    const id = e.currentTarget.dataset.id
    const c = this.data.contacts && this.data.contacts[id]
    if (!c || !c.contactMethod) return
    wx.setClipboardData({ data: c.contactMethod })
  },

  async accept(e) {
    const id = e.currentTarget.dataset.id
    if (this.data.submittingId) return
    this.setData({ submittingId: id })
    try {
      await appsService.handleApplication(id, 'accept')
      wx.showToast({ title: '已接受', icon: 'success' })
      await this.loadAll()
    } catch (err) {
      showError(err)
    } finally {
      this.setData({ submittingId: '' })
    }
  },

  async reject(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '拒绝该申请？',
      confirmColor: '#c84d29',
      success: async (r) => {
        if (!r.confirm) return
        this.setData({ submittingId: id })
        try {
          await appsService.handleApplication(id, 'reject')
          wx.showToast({ title: '已拒绝', icon: 'success' })
          await this.loadAll()
        } catch (err) {
          showError(err)
        } finally {
          this.setData({ submittingId: '' })
        }
      }
    })
  }
})
