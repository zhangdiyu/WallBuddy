// 业务枚举与常量，客户端与云函数应保持一致
const CITIES = [
  { code: 'shanghai', name: '上海' },
  { code: 'hangzhou', name: '杭州' },
  { code: 'beijing', name: '北京' },
  { code: 'shenzhen', name: '深圳' },
  { code: 'guangzhou', name: '广州' },
  { code: 'chengdu', name: '成都' }
]

const CLIMB_TYPES = [
  { value: 'top_rope', label: '顶绳' },
  { value: 'lead', label: '先锋' }
]

const BELAY_LEVELS = [
  { value: 'learning', label: '保护能力学习中' },
  { value: 'reviewing', label: '可保护，需要复核' },
  { value: 'mutual', label: '熟练，可互保' },
  { value: 'guide', label: '熟练，可提供保护' }
]

// YDS 难度上下限（左闭右闭，便于范围选择）
const GRADE_OPTIONS = [
  '5.7', '5.8', '5.9',
  '5.10a', '5.10b', '5.10c', '5.10d',
  '5.11a', '5.11b', '5.11c', '5.11d',
  '5.12a', '5.12b', '5.12c', '5.12d',
  '5.13a', '5.13b'
]

// 列表筛选用的难度区间（按攀岩档位习惯切分）
const GRADE_BUCKETS = [
  { value: 'all', label: '全部难度' },
  { value: 'beginner', label: '5.7 - 5.9' },
  { value: 'intermediate', label: '5.10' },
  { value: 'advanced', label: '5.11' },
  { value: 'expert', label: '5.12+' }
]

const POST_STATUS = {
  draft: '草稿',
  reviewing: '审核中',
  published: '已发布',
  full: '名额已满',
  cancelled: '已取消',
  expired: '已过期',
  rejected: '审核未通过',
  deleted: '已删除'
}

const APPLICATION_STATUS = {
  pending: '等待回复',
  accepted: '已组队',
  rejected: '未通过',
  cancelled: '已取消',
  expired: '已过期'
}

const REPORT_REASONS = [
  { code: 'spam', label: '垃圾或广告' },
  { code: 'fraud', label: '虚假或欺诈' },
  { code: 'unsafe', label: '安全隐患' },
  { code: 'harassment', label: '骚扰或冒犯' },
  { code: 'other', label: '其他' }
]

const PARTNER_COUNT_OPTIONS = [1, 2, 3, 4, 5]

module.exports = {
  CITIES,
  CLIMB_TYPES,
  BELAY_LEVELS,
  GRADE_OPTIONS,
  GRADE_BUCKETS,
  POST_STATUS,
  APPLICATION_STATUS,
  REPORT_REASONS,
  PARTNER_COUNT_OPTIONS
}
