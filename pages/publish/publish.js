const postsService = require('../../services/posts')
const { showError } = require('../../services/cloud')
const { CITIES, CLIMB_TYPES, BELAY_LEVELS, GRADE_OPTIONS, PARTNER_COUNT_OPTIONS } = require('../../utils/constants')
const { todayShanghai } = require('../../utils/time')
const { validatePostForm } = require('../../utils/validators')

Page({
  onLoad() {
    this.checkProfile()
  },

  checkProfile() {
    const app = getApp()
    const user = app.globalData.user
    if (user && !user.contactMethod) {
      this.setData({ missingContact: true })
    } else if (!user) {
      app.onUserLoaded((u) => {
        if (!u.contactMethod) this.setData({ missingContact: true })
      })
    }
  },

  goEditProfile() {
    wx.navigateTo({ url: '/pages/profile-edit/profile-edit' })
  },

  data: {
    today: todayShanghai(),
    cities: CITIES,
    cityIndex: 0,
    climbTypes: CLIMB_TYPES,
    belayOptions: BELAY_LEVELS,
    belayIndex: 2,
    gradeOptions: GRADE_OPTIONS,
    gradeMinIndex: 3,  // 5.10a
    gradeMaxIndex: 6,  // 5.10d
    partnerOptions: PARTNER_COUNT_OPTIONS,
    partnerIndex: 0,
    submitting: false,
    canSubmit: false,
    agreed: false,
    missingContact: false,
    errors: {},
    // 与 form.climbTypes 同步的字典：{ top_rope: true, lead: false }
    // WXML 不支持 Array.indexOf()，用字典取值显示选中态
    climbTypeMap: { top_rope: true, lead: false },
    form: {
      mode: 'partner',
      climbTypes: ['top_rope'],
      eventDate: '',
      eventTime: '',
      cityCode: 'shanghai',
      cityName: '上海',
      gymName: '',
      belayLevel: 'mutual',
      partnerCount: 1,
      priceAmount: '',
      priceDescription: '',
      belayDeclaration: '',
      note: ''
    }
  },

  setMode(e) {
    const mode = e.currentTarget.dataset.mode
    this.setData({
      'form.mode': mode,
      agreed: false
    }, () => this.validate())
  },

  selectClimbType(e) {
    const value = e.currentTarget.dataset.value
    const list = this.data.form.climbTypes.slice()
    const idx = list.indexOf(value)
    if (idx >= 0) {
      // 至少保留一个
      if (list.length > 1) list.splice(idx, 1)
    } else {
      list.push(value)
    }
    const map = { top_rope: false, lead: false }
    list.forEach(v => { map[v] = true })
    this.setData({
      'form.climbTypes': list,
      climbTypeMap: map
    }, () => this.validate())
  },

  onDateChange(e) {
    this.setData({ 'form.eventDate': e.detail.value }, () => this.validate())
  },
  onTimeChange(e) {
    this.setData({ 'form.eventTime': e.detail.value }, () => this.validate())
  },
  onCityChange(e) {
    const idx = Number(e.detail.value)
    const city = this.data.cities[idx]
    this.setData({
      cityIndex: idx,
      'form.cityCode': city.code,
      'form.cityName': city.name
    })
  },
  onBelayChange(e) {
    const idx = Number(e.detail.value)
    this.setData({ belayIndex: idx, 'form.belayLevel': this.data.belayOptions[idx].value })
  },
  onPartnerChange(e) {
    const idx = Number(e.detail.value)
    this.setData({ partnerIndex: idx, 'form.partnerCount': this.data.partnerOptions[idx] }, () => this.validate())
  },
  onGradeMinChange(e) {
    const idx = Number(e.detail.value)
    const next = { gradeMinIndex: idx }
    if (idx > this.data.gradeMaxIndex) next.gradeMaxIndex = idx
    this.setData(next, () => this.validate())
  },
  onGradeMaxChange(e) {
    const idx = Number(e.detail.value)
    const next = { gradeMaxIndex: idx }
    if (idx < this.data.gradeMinIndex) next.gradeMinIndex = idx
    this.setData(next, () => this.validate())
  },
  onGymInput(e) {
    this.setData({ 'form.gymName': e.detail.value }, () => this.validate())
  },
  onPriceInput(e) {
    this.setData({ 'form.priceAmount': e.detail.value }, () => this.validate())
  },
  onPriceDescInput(e) {
    this.setData({ 'form.priceDescription': e.detail.value }, () => this.validate())
  },
  onNoteInput(e) {
    this.setData({ 'form.note': e.detail.value })
  },

  toggleAgreement() {
    const agreed = !this.data.agreed
    this.setData({
      agreed,
      'form.belayDeclaration': agreed ? '已声明保护能力且承诺现场遵守安全规则' : ''
    }, () => this.validate())
  },

  validate() {
    const f = this.data.form
    const formForCheck = {
      ...f,
      gradeMin: this.data.gradeOptions[this.data.gradeMinIndex],
      gradeMax: this.data.gradeOptions[this.data.gradeMaxIndex]
    }
    const errors = validatePostForm(formForCheck)
    const canSubmit = Object.keys(errors).length === 0
    this.setData({ errors, canSubmit })
  },

  async submit() {
    if (!this.data.canSubmit || this.data.submitting) return
    this.setData({ submitting: true })
    try {
      const f = this.data.form
      const payload = {
        mode: f.mode,
        climbTypes: f.climbTypes,
        eventDate: f.eventDate,
        eventTime: f.eventTime,
        cityCode: f.cityCode,
        cityName: f.cityName,
        gymName: f.gymName.trim(),
        belayLevel: f.belayLevel,
        partnerCount: f.partnerCount,
        gradeMin: this.data.gradeOptions[this.data.gradeMinIndex],
        gradeMax: this.data.gradeOptions[this.data.gradeMaxIndex],
        note: f.note.trim()
      }
      if (f.mode === 'paid_belay') {
        payload.priceAmount = Number(f.priceAmount) || 0
        payload.priceDescription = f.priceDescription.trim()
        payload.belayDeclaration = f.belayDeclaration
      }
      const res = await postsService.createPost(payload)
      const reviewing = res.status === 'reviewing'
      wx.showToast({
        title: reviewing ? '已提交，审核中' : '发布成功',
        icon: reviewing ? 'none' : 'success'
      })
      this.resetForm()
      setTimeout(() => wx.switchTab({ url: '/pages/home/home' }), 700)
    } catch (err) {
      showError(err)
    } finally {
      this.setData({ submitting: false })
    }
  },

  resetForm() {
    this.setData({
      agreed: false,
      canSubmit: false,
      errors: {},
      form: {
        ...this.data.form,
        eventDate: '',
        eventTime: '',
        gymName: '',
        priceAmount: '',
        priceDescription: '',
        belayDeclaration: '',
        note: ''
      }
    })
  }
})
