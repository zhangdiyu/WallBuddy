const userService = require('../../services/users')
const { showError } = require('../../services/cloud')
const { REPORT_REASONS } = require('../../utils/constants')
const { validateReportDescription } = require('../../utils/validators')

Page({
  data: {
    targetType: 'post',
    targetId: '',
    targetOpenId: '',
    reasons: REPORT_REASONS,
    reasonCode: '',
    description: '',
    submitting: false,
    error: ''
  },

  onLoad(options) {
    this.setData({
      targetType: options.targetType || 'post',
      targetId: options.targetId || '',
      targetOpenId: options.targetOpenId || ''
    })
  },

  selectReason(e) {
    this.setData({ reasonCode: e.currentTarget.dataset.code })
  },

  onDescInput(e) {
    this.setData({ description: e.detail.value })
  },

  async submit() {
    if (!this.data.reasonCode) {
      this.setData({ error: '请选择举报原因' })
      return
    }
    const descErr = validateReportDescription(this.data.description)
    if (descErr) { this.setData({ error: descErr }); return }
    this.setData({ submitting: true, error: '' })
    try {
      await userService.reportContent({
        targetType: this.data.targetType,
        targetId: this.data.targetId,
        reasonCode: this.data.reasonCode,
        description: this.data.description.trim()
      })
      wx.showToast({ title: '已提交，感谢反馈', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 600)
    } catch (err) {
      showError(err)
    } finally {
      this.setData({ submitting: false })
    }
  }
})
