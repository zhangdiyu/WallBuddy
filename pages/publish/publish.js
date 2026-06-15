function getToday() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

Page({
  data: {
    today: getToday(),
    cityOptions: ['上海', '杭州', '北京', '深圳', '广州', '成都'],
    cityIndex: 0,
    belayOptions: ['保护能力待学习', '可保护，需要复核', '熟练，可互保', '熟练，可提供保护'],
    belayIndex: 2,
    agreed: false,
    canSubmit: false,
    form: {
      paidBelay: false,
      climbType: '顶绳',
      date: '',
      time: '',
      city: '上海',
      gym: '',
      grade: '',
      belayLevel: '熟练，可互保',
      partnerNeed: '',
      price: '',
      note: ''
    }
  },

  setMode(event) {
    const paidBelay = event.currentTarget.dataset.paid === true || event.currentTarget.dataset.paid === 'true'
    this.setData({
      'form.paidBelay': paidBelay,
      'form.partnerNeed': '',
      'form.price': '',
      agreed: false
    }, () => this.validate())
  },

  selectType(event) {
    this.setData({ 'form.climbType': event.currentTarget.dataset.value })
  },

  onDateChange(event) {
    this.setData({ 'form.date': event.detail.value }, () => this.validate())
  },

  onTimeChange(event) {
    this.setData({ 'form.time': event.detail.value }, () => this.validate())
  },

  onCityChange(event) {
    const cityIndex = Number(event.detail.value)
    this.setData({
      cityIndex,
      'form.city': this.data.cityOptions[cityIndex]
    })
  },

  onBelayChange(event) {
    const belayIndex = Number(event.detail.value)
    this.setData({
      belayIndex,
      'form.belayLevel': this.data.belayOptions[belayIndex]
    })
  },

  onGymInput(event) {
    this.setData({ 'form.gym': event.detail.value }, () => this.validate())
  },

  onGradeInput(event) {
    this.setData({ 'form.grade': event.detail.value }, () => this.validate())
  },

  onNeedInput(event) {
    this.setData({ 'form.partnerNeed': event.detail.value }, () => this.validate())
  },

  onPriceInput(event) {
    this.setData({ 'form.price': event.detail.value }, () => this.validate())
  },

  onNoteInput(event) {
    this.setData({ 'form.note': event.detail.value })
  },

  toggleAgreement() {
    this.setData({ agreed: !this.data.agreed }, () => this.validate())
  },

  validate() {
    const form = this.data.form
    const required = form.date && form.time && form.gym.trim() && form.grade.trim() && form.partnerNeed.trim()
    const paidReady = !form.paidBelay || (form.price.trim() && this.data.agreed)
    this.setData({ canSubmit: Boolean(required && paidReady) })
  },

  submitPost() {
    if (!this.data.canSubmit) return

    const form = this.data.form
    const post = {
      id: `post-${Date.now()}`,
      author: '我',
      avatarText: '我',
      createdAt: '刚刚',
      ...form,
      gym: form.gym.trim(),
      grade: form.grade.trim(),
      partnerNeed: form.partnerNeed.trim(),
      price: form.price.trim(),
      note: form.note.trim(),
      contact: '组队后交换微信',
      joined: false,
      mine: true
    }
    const storageKey = getApp().globalData.storageKey
    const posts = wx.getStorageSync(storageKey) || []
    wx.setStorageSync(storageKey, [post, ...posts])

    wx.showToast({ title: '发布成功', icon: 'success' })
    setTimeout(() => {
      this.resetForm()
      wx.switchTab({ url: '/pages/home/home' })
    }, 700)
  },

  resetForm() {
    this.setData({
      agreed: false,
      canSubmit: false,
      form: {
        paidBelay: false,
        climbType: '顶绳',
        date: '',
        time: '',
        city: this.data.cityOptions[this.data.cityIndex],
        gym: '',
        grade: '',
        belayLevel: this.data.belayOptions[this.data.belayIndex],
        partnerNeed: '',
        price: '',
        note: ''
      }
    })
  }
})
