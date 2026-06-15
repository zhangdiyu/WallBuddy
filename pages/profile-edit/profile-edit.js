const userService = require('../../services/users')
const { showError } = require('../../services/cloud')
const { CITIES, CLIMB_TYPES, BELAY_LEVELS, GRADE_OPTIONS } = require('../../utils/constants')
const { validateNickname } = require('../../utils/validators')
const { AGREEMENT_VERSION, PRIVACY_VERSION } = require('../../config/env')

Page({
  data: {
    cities: CITIES,
    cityIndex: 0,
    climbTypes: CLIMB_TYPES,
    selectedClimbTypes: [],
    climbTypeMap: { top_rope: false, lead: false },
    belayOptions: BELAY_LEVELS,
    belayIndex: 1,
    gradeOptions: GRADE_OPTIONS,
    gradeMinIndex: 3,
    gradeMaxIndex: 6,
    form: {
      nickname: '',
      cityCode: 'shanghai',
      cityName: '上海',
      contactMethod: '',
      belayDeclaration: ''
    },
    submitting: false,
    errors: {}
  },

  onLoad() {
    const app = getApp()
    app.onUserLoaded(user => this.applyUser(user))
  },

  applyUser(user) {
    if (!user) return
    const cityIdx = Math.max(0, this.data.cities.findIndex(c => c.code === user.cityCode))
    const belayIdx = Math.max(0, this.data.belayOptions.findIndex(b => b.value === user.belayLevel))
    const gradeMin = Math.max(0, this.data.gradeOptions.indexOf(user.gradeMin))
    const gradeMax = Math.max(gradeMin, this.data.gradeOptions.indexOf(user.gradeMax))
    const userClimbTypes = user.climbTypes || []
    const climbTypeMap = { top_rope: false, lead: false }
    userClimbTypes.forEach(v => { climbTypeMap[v] = true })
    this.setData({
      cityIndex: cityIdx >= 0 ? cityIdx : 0,
      belayIndex: belayIdx >= 0 ? belayIdx : 1,
      gradeMinIndex: gradeMin >= 0 ? gradeMin : 3,
      gradeMaxIndex: gradeMax >= 0 ? gradeMax : 6,
      selectedClimbTypes: userClimbTypes,
      climbTypeMap,
      form: {
        nickname: user.nickname || '',
        cityCode: user.cityCode || 'shanghai',
        cityName: user.city || '上海',
        contactMethod: user.contactMethod || '',
        belayDeclaration: user.belayDeclaration || ''
      }
    })
  },

  onNicknameInput(e) {
    this.setData({ 'form.nickname': e.detail.value })
  },

  onContactInput(e) {
    this.setData({ 'form.contactMethod': e.detail.value })
  },

  onDeclarationInput(e) {
    this.setData({ 'form.belayDeclaration': e.detail.value })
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
    this.setData({ belayIndex: Number(e.detail.value) })
  },

  onGradeMinChange(e) {
    const idx = Number(e.detail.value)
    const next = { gradeMinIndex: idx }
    if (idx > this.data.gradeMaxIndex) next.gradeMaxIndex = idx
    this.setData(next)
  },

  onGradeMaxChange(e) {
    const idx = Number(e.detail.value)
    const next = { gradeMaxIndex: idx }
    if (idx < this.data.gradeMinIndex) next.gradeMinIndex = idx
    this.setData(next)
  },

  toggleClimbType(e) {
    const value = e.currentTarget.dataset.value
    const list = this.data.selectedClimbTypes.slice()
    const idx = list.indexOf(value)
    if (idx >= 0) list.splice(idx, 1)
    else list.push(value)
    const map = { top_rope: false, lead: false }
    list.forEach(v => { map[v] = true })
    this.setData({ selectedClimbTypes: list, climbTypeMap: map })
  },

  async submit() {
    if (this.data.submitting) return
    const f = this.data.form
    const nickErr = validateNickname(f.nickname)
    if (nickErr) {
      this.setData({ errors: { nickname: nickErr } })
      return
    }
    this.setData({ submitting: true, errors: {} })
    try {
      const payload = {
        nickname: f.nickname.trim(),
        cityCode: f.cityCode,
        city: f.cityName,
        climbTypes: this.data.selectedClimbTypes,
        gradeMin: this.data.gradeOptions[this.data.gradeMinIndex],
        gradeMax: this.data.gradeOptions[this.data.gradeMaxIndex],
        belayLevel: this.data.belayOptions[this.data.belayIndex].value,
        belayDeclaration: f.belayDeclaration,
        contactMethod: f.contactMethod,
        agreementVersion: AGREEMENT_VERSION,
        privacyVersion: PRIVACY_VERSION
      }
      const res = await userService.updateProfile(payload)
      if (res && res.user) {
        getApp().setUser({
          ...getApp().globalData.user,
          ...res.user,
          openId: getApp().globalData.user && getApp().globalData.user.openId
        })
      }
      wx.showToast({ title: '已保存', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 500)
    } catch (err) {
      showError(err)
    } finally {
      this.setData({ submitting: false })
    }
  }
})
