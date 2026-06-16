const postsService = require('../../services/posts')
const { showError } = require('../../services/cloud')
const { CITIES, CLIMB_TYPES, GRADE_BUCKETS } = require('../../utils/constants')
const { formatDateLabel, todayShanghai, relativeLabel } = require('../../utils/time')

const CITY_OPTIONS = [{ code: 'all', name: '全部城市' }].concat(CITIES)
const TYPE_OPTIONS = [{ value: 'all', label: '全部类型' }].concat(CLIMB_TYPES)
const MODE_OPTIONS = [
  { value: 'all', label: '全部' },
  { value: 'partner', label: '找搭子' },
  { value: 'paid_belay', label: '收费保护' }
]

Page({
  data: {
    posts: [],
    nextCursor: null,
    loading: false,
    loadingMore: false,
    hasMore: true,

    cityOptions: CITY_OPTIONS,
    cityIndex: 0,
    typeOptions: TYPE_OPTIONS,
    typeIndex: 0,
    gradeOptions: GRADE_BUCKETS,
    gradeIndex: 0,
    modeOptions: MODE_OPTIONS,
    modeValue: 'all',
    filterDate: '',
    today: todayShanghai(),
    cityCount: 0,
    showFilters: true,
    keyword: ''
  },

  onLoad() {
    this.refresh()
  },

  onShow() {
    // 从详情页返回时刷新
    if (this._needRefresh) {
      this._needRefresh = false
      this.refresh()
    }
  },

  onPullDownRefresh() {
    this.refresh().finally(() => wx.stopPullDownRefresh())
  },

  onReachBottom() {
    this.loadMore()
  },

  buildFilters() {
    const city = this.data.cityOptions[this.data.cityIndex]
    const type = this.data.typeOptions[this.data.typeIndex]
    const grade = this.data.gradeOptions[this.data.gradeIndex]
    return {
      cityCode: city.code,
      climbType: type.value,
      gradeBucket: grade.value,
      mode: this.data.modeValue,
      eventDate: this.data.filterDate || '',
      keyword: this.data.keyword || ''
    }
  },

  async refresh() {
    this.setData({ loading: true, hasMore: true })
    try {
      const res = await postsService.listPosts(this.buildFilters(), null)
      const posts = (res.posts || []).map(this.shape)
      const cityCount = new Set(posts.map(p => p.cityCode)).size
      this.setData({
        posts,
        nextCursor: res.nextCursor,
        hasMore: Boolean(res.nextCursor),
        cityCount
      })
    } catch (err) {
      showError(err)
    } finally {
      this.setData({ loading: false })
    }
  },

  async loadMore() {
    if (!this.data.hasMore || this.data.loading || this.data.loadingMore) return
    this.setData({ loadingMore: true })
    try {
      const res = await postsService.listPosts(this.buildFilters(), this.data.nextCursor)
      const more = (res.posts || []).map(this.shape)
      this.setData({
        posts: this.data.posts.concat(more),
        nextCursor: res.nextCursor,
        hasMore: Boolean(res.nextCursor)
      })
    } catch (err) {
      showError(err)
    } finally {
      this.setData({ loadingMore: false })
    }
  },

  shape(p) {
    const isPaid = p.mode === 'paid_belay'
    const author = (p.author && p.author.nickname) || '岩友'
    const climbTypes = p.climbTypes || []
    const climbLabel = climbTypes.length
      ? climbTypes.map(t => t === 'lead' ? '先锋' : '顶绳').join(' / ')
      : '—'
    const isLeadOnly = climbTypes.length === 1 && climbTypes[0] === 'lead'
    return Object.assign({}, p, {
      author,
      avatarText: author.slice(0, 1),
      dateLabel: formatDateLabel(p.eventDate),
      timeLabel: p.eventTime || '',
      grade: p.gradeMin === p.gradeMax ? p.gradeMin : `${p.gradeMin} – ${p.gradeMax}`,
      modeLabel: isPaid ? '收费保护' : '找搭子',
      climbLabel,
      climbBadgeClass: isLeadOnly ? 'lead' : 'top_rope',
      slot: `${p.acceptedCount || 0} / ${p.partnerCount}`,
      priceLabel: isPaid && p.priceAmount ? `¥${p.priceAmount}` : '',
      relative: relativeLabel(p.createdAt)
    })
  },

  onCityChange(e) {
    this.setData({ cityIndex: Number(e.detail.value) }, () => this.refresh())
  },
  onTypeChange(e) {
    this.setData({ typeIndex: Number(e.detail.value) }, () => this.refresh())
  },
  onGradeChange(e) {
    this.setData({ gradeIndex: Number(e.detail.value) }, () => this.refresh())
  },
  onDateChange(e) {
    this.setData({ filterDate: e.detail.value }, () => this.refresh())
  },
  setMode(e) {
    this.setData({ modeValue: e.currentTarget.dataset.value }, () => this.refresh())
  },
  resetFilters() {
    this.setData({
      cityIndex: 0, typeIndex: 0, gradeIndex: 0,
      filterDate: '', modeValue: 'all'
    }, () => this.refresh())
  },

  toggleFilters() {
    this.setData({ showFilters: !this.data.showFilters })
  },

  onSearchInput(e) {
    this.setData({ keyword: e.detail.value })
    if (this._searchTimer) clearTimeout(this._searchTimer)
    this._searchTimer = setTimeout(() => this.refresh(), 350)
  },

  clearSearch() {
    this.setData({ keyword: '' }, () => this.refresh())
  },

  openDetail(e) {
    this._needRefresh = true
    wx.navigateTo({ url: `/pages/detail/detail?id=${e.currentTarget.dataset.id}` })
  },

  goPublish() {
    wx.switchTab({ url: '/pages/publish/publish' })
  }
})
