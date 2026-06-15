# WallBuddy 微信小程序完整实施计划

## 1. 产品边界与首发原则

首发版本定位为“攀岩约伴信息撮合平台”，支持发布顶绳、先锋约攀和收费保护信息。平台不直接证明用户保护能力，不在首版内代收收费保护费用，也不把“发布了收费标准”等同于“平台认证教练”。

首发必须实现：

- 微信身份登录、用户资料、云端发布和跨设备同步
- 约攀筛选、详情、申请、接受/拒绝、取消和结束
- 发布者与申请者只有在组队被接受后才能看到约定的联系方式
- 过期信息即时隐藏，并由每日定时任务归档或删除
- 内容安全、举报、拉黑、频率限制、权限校验和隐私说明
- 云开发环境配置、数据库索引、测试、发布和运维文档

首版不实现站内支付。收费保护只允许填写参考价格和费用说明。微信支付、退款、订单、发票、服务资质和争议处理作为独立第二阶段，主体资质与服务类目确认后再开发。

## 2. 技术方案

- 客户端：现有原生微信小程序 WXML/WXSS/JavaScript
- 默认后端：微信云开发
- 身份：云函数上下文中的 `OPENID`，客户端不得自行提交或伪造用户 ID
- 数据：云开发数据库
- 业务写入：统一经过云函数，不允许客户端直接修改受保护集合
- 文件：云存储，仅用于头像、举报证据等必要内容
- 定时任务：云函数定时触发器，每天执行一次过期数据清理
- 时间标准：数据库统一存 `Date`；业务日期按 `Asia/Shanghai`
- 分页：游标或 `eventAt + _id` 稳定排序，不一次拉取全部数据

## 3. 过期规则

示例：约攀日期为 2026 年 6 月 15 日，则从 2026 年 6 月 16 日 00:00:00（北京时间）开始视为过期。

采用双保险：

1. 所有列表和详情查询都要求 `expiresAt > serverNow` 且 `status = published`，因此定时任务延迟也不会展示过期信息。
2. 定时云函数每天北京时间 00:10 执行，把过期发布改为 `expired`，并清理相关待处理申请。
3. 过期记录先归档保留 30 天，便于投诉与审计；30 天后物理删除。若确定完全不需要审计，可把保留期配置为 0。
4. 发布时由服务端根据 `eventDate` 计算 `expiresAt`，客户端提交的过期时间一律不可信。
5. 详情页遇到已过期、已删除或无权限记录时显示明确状态，不直接报空白页。

## 4. 数据库集合

### `users`

- `_id`、`_openid`
- `nickname`、`avatarFileId`
- `city`、`climbTypes`
- `gradeMin`、`gradeMax`
- `belayLevel`、`belayDeclaration`
- `contactMethodEncrypted` 或组队通过后才返回的联系信息
- `agreementVersion`、`privacyVersion`
- `status`: `active | suspended | deleted`
- `createdAt`、`updatedAt`、`lastLoginAt`

### `posts`

- `_id`、`ownerOpenId`
- `authorSnapshot`: 发布时昵称和头像快照
- `mode`: `partner | paid_belay`
- `climbType`: `top_rope | lead`
- `eventDate`: `YYYY-MM-DD`，仅用于显示
- `eventAt`: 集合时间的数据库 `Date`
- `expiresAt`: 次日北京时间零点
- `cityCode`、`cityName`
- `gymName`、可选 `location`
- `gradeMin`、`gradeMax`、`gradeSystem`
- `belayLevel`
- `partnerCount`
- `priceAmount`、`priceUnit`、`priceDescription`
- `note`
- `status`: `draft | reviewing | published | full | cancelled | expired | rejected | deleted`
- `applicationCount`、`acceptedCount`
- `contentAuditStatus`
- `createdAt`、`updatedAt`、`expiredAt`、`deletedAt`

### `applications`

- `_id`、`postId`
- `applicantOpenId`、`ownerOpenId`
- `message`
- `status`: `pending | accepted | rejected | cancelled | expired`
- `contactReleasedAt`
- `createdAt`、`updatedAt`
- 唯一约束逻辑：同一用户对同一发布只能有一个有效申请

### `reports`

- `_id`、`reporterOpenId`
- `targetType`: `post | user`
- `targetId`、`reasonCode`、`description`
- `evidenceFileIds`
- `status`: `pending | resolved | dismissed`
- `createdAt`、`handledAt`

### `blocks`

- `_id`、`ownerOpenId`、`blockedOpenId`
- `createdAt`
- 查询列表时双向排除拉黑关系

### `audit_logs`

- 记录发布、修改、删除、接受申请、封禁、清理任务等关键动作
- 不记录明文敏感联系方式
- 设置保留期，避免无限增长

### `system_config`

- 当前协议版本、发布限制、归档天数、支持城市、难度枚举
- 客户端只读；管理员或部署脚本写入

## 5. 数据库索引

- `posts`: `status + expiresAt + eventAt`
- `posts`: `status + cityCode + climbType + eventAt`
- `posts`: `ownerOpenId + createdAt`
- `applications`: `postId + status + createdAt`
- `applications`: `applicantOpenId + status + createdAt`
- `reports`: `status + createdAt`
- `blocks`: `ownerOpenId + blockedOpenId`

上线前用接近真实规模的数据验证索引命中、分页稳定性和云开发查询限制。

## 6. 云函数清单

每个云函数包含 `index.js`、`package.json`、`config.json`，共用校验、时间、响应、审计和内容安全模块放入 `cloudfunctions/shared`，部署时复制或打包为依赖。

### 身份与用户

- `login`: 获取 `OPENID`，创建或更新用户，返回安全的公开资料
- `updateProfile`: 校验昵称、能力资料和协议版本，执行内容安全审核
- `deleteAccount`: 注销用户、隐藏其发布并处理数据保留要求

### 发布

- `createPost`: 服务端校验字段、计算 `eventAt/expiresAt`、内容审核、限频后入库
- `updatePost`: 仅发布者可修改；关键字段修改后重新审核
- `deletePost`: 软删除，只有发布者或管理员可操作
- `cancelPost`: 标记取消并使待处理申请失效
- `getPost`: 返回详情，过滤过期、删除、拉黑和敏感字段
- `listPosts`: 服务端筛选、排序、分页，只返回有效发布
- `listMyPosts`: 返回本人发布及状态

### 组队

- `applyToPost`: 禁止申请自己的发布、重复申请、申请已满或过期发布
- `cancelApplication`
- `handleApplication`: 发布者接受或拒绝；接受时用事务更新名额和申请状态
- `listMyApplications`
- `listPostApplications`: 仅发布者可查看
- `getMatchedContact`: 仅已接受申请双方可调用，返回最少必要联系信息

### 安全与治理

- `reportContent`: 举报帖子或用户，限制重复举报和上传文件类型
- `blockUser`、`unblockUser`
- `contentAudit`: 封装文本/图片安全能力，失败时进入人工审核态而非直接公开
- `adminModerate`: 管理端专用；通过管理员 OpenID 白名单和操作日志保护

### 定时任务

- `cleanupExpiredPosts`
  - 以云端当前时间计算北京时间当天零点
  - 批量把 `expiresAt <= now` 的有效发布改为 `expired`
  - 把相关 `pending` 申请改为 `expired`
  - 删除超过归档保留期的发布、申请和无引用文件
  - 分批分页处理，保证幂等，避免单次执行超时
  - 写入任务执行数、失败数和耗时日志
  - 配置每天北京时间 00:10 触发；部署时确认云函数触发器时区

## 7. 数据权限与安全

- `posts/users` 的公开字段可通过受控云函数读取，敏感字段不直接暴露
- `applications/reports/blocks/audit_logs` 禁止客户端直接读写
- 所有写操作从云函数上下文读取 `OPENID`
- 云函数实施字段白名单，忽略客户端提交的 owner、状态、审核结果、计数和时间戳
- 限制单用户发布频率、每日发布量、申请频率和举报频率
- 文本长度、枚举值、金额范围、日期范围、人数均在服务端二次校验
- 防止越权删除、批量遍历、重复接受、人数超卖和并发更新
- AppSecret、管理员列表和支付密钥不得进入小程序前端仓库

## 8. 客户端改造

### 全局

- `app.js`: 初始化 `wx.cloud`，处理环境 ID、登录态和全局错误
- 新增 `config/env.js`: 开发、体验、生产环境 ID；生产值通过发布配置确认
- 新增 `services/cloud.js`: 统一调用云函数、超时、重试和错误映射
- 新增 `services/posts.js`、`applications.js`、`users.js`
- 新增 `utils/time.js`、`validators.js`、`constants.js`
- 删除演示数据自动注入和把本地存储作为真实数据源的逻辑
- 本地存储只缓存筛选项、草稿和非敏感 UI 状态

### 首页

- 服务端分页加载、下拉刷新、触底加载和空状态
- 条件变化后重新请求，不在客户端对全量数据过滤
- 只显示未过期且审核通过的发布
- 加载骨架、网络失败重试、分页结束状态

### 发布页

- 使用标准化难度上下限，不再依赖自由文本字符串匹配
- 服务端提交、防重复点击、草稿恢复
- 限制过去日期和过远日期
- 收费保护增加费用组成、能力声明和风险提示
- 发布前获取必要协议同意；文本审核未完成时显示“审核中”

### 详情页

- 云端读取详情
- 展示 `published/full/cancelled/expired/reviewing` 状态
- 申请时可填写简短留言
- 发布者管理申请并接受/拒绝
- 组队成功后才展示联系方式
- 举报、拉黑、取消活动、删除发布

### 个人中心

- 微信头像昵称资料流程
- 我的发布、收到的申请、我的申请、已组队
- 编辑攀岩资料、联系方式和隐私设置
- 用户协议、隐私政策、安全规则、账号注销

### 新增页面

- `pages/applications/applications`
- `pages/applications-manage/applications-manage`
- `pages/profile-edit/profile-edit`
- `pages/report/report`
- `pages/settings/settings`
- `pages/agreement/agreement`
- `pages/privacy/privacy`
- `pages/safety/safety`

## 9. 内容审核、隐私与合规

- 发布内容、昵称、申请留言调用微信内容安全能力
- 图片上传前压缩，上传后审核；未通过不得公开
- 联系方式默认不在公开帖子出现
- 完成小程序用户隐私保护指引，声明收集目的、字段、保存期限和删除方式
- 提供用户协议、安全免责说明、收费保护声明、举报和账号注销入口
- 确认小程序主体类型和服务类目是否允许约伴、用户生成内容和收费保护信息
- 若个人主体类目不支持目标功能，应改用符合要求的企业/组织主体
- 上线支付前重新审核经营类目、商户号、订单、退款、税务、客服和争议处理要求

## 10. 通知

- 用户主动触发申请或处理申请时申请订阅消息授权
- 申请提交、接受/拒绝、活动取消、活动临近使用订阅消息
- 每条消息由云函数发送，模板 ID 通过环境配置提供
- 发送失败不影响主业务事务，并记录可观测日志

## 11. 项目文件调整

新增：

```text
cloudfunctions/
  shared/
  login/
  updateProfile/
  deleteAccount/
  createPost/
  updatePost/
  deletePost/
  cancelPost/
  getPost/
  listPosts/
  listMyPosts/
  applyToPost/
  cancelApplication/
  handleApplication/
  listMyApplications/
  listPostApplications/
  getMatchedContact/
  reportContent/
  blockUser/
  unblockUser/
  cleanupExpiredPosts/
  adminModerate/
config/env.js
services/cloud.js
services/posts.js
services/applications.js
services/users.js
utils/time.js
utils/validators.js
utils/constants.js
database/
  collections.md
  indexes.md
  security-rules.json
scripts/
  seed-dev-data.js
  verify-cloud-config.js
pages/上述新增页面
docs/
  DEPLOYMENT.md
  OPERATIONS.md
  PRIVACY-DATA-MAP.md
  RELEASE-CHECKLIST.md
```

修改：

- `app.js`、`app.json`、`project.config.json`
- `pages/home/*`
- `pages/publish/*`
- `pages/detail/*`
- `pages/profile/*`
- `README.md`

删除或停用：

- `utils/seed.js` 的生产自动注入
- 所有把 `wx.setStorageSync` 当作发布、申请和用户数据库的代码

## 12. 测试计划

### 单元测试

- 北京时间日期转换、闰年、跨月跨年和夏令时无关性
- `expiresAt`：6 月 15 日发布在 6 月 16 日零点过期
- 字段校验、金额校验、难度范围和状态转换
- 权限辅助函数和错误映射

### 云函数集成测试

- 用户只能修改自己的资料和发布
- 不能申请自己的、过期的、已满的或被拉黑用户的发布
- 并发接受申请不会超过人数
- 清理函数重复执行结果一致
- 定时任务部分失败后可继续分页重跑
- 内容审核失败不会公开帖子

### 客户端测试

- 真机登录、弱网、无网、重复点击、分页、下拉刷新
- 发布、修改、取消、删除、申请、接受、拒绝、联系方式释放
- 过期链接和分享卡片打开后的状态
- iOS/Android、安全区、长文本和大字体

### 发布前安全测试

- 篡改请求中的 ownerOpenId、status、price、timestamps
- 越权读取申请和联系方式
- 高频发布、垃圾内容、恶意图片、重复举报
- 云数据库安全规则和云函数权限回归

## 13. 部署顺序

1. 注册并认证合适主体，确定小程序服务类目。
2. 在微信开发者工具开通云开发，分别创建开发和生产环境。
3. 建立集合、安全规则和索引。
4. 配置环境变量、管理员 OpenID、订阅消息模板和内容安全权限。
5. 部署共享代码与云函数。
6. 配置并验证 `cleanupExpiredPosts` 定时触发器。
7. 用测试数据跑完整流程与跨日清理测试。
8. 上传体验版，完成隐私指引、类目、用户协议和真机测试。
9. 提交微信审核。
10. 审核通过后发布，监控云函数错误率、调用量、数据库容量和举报。

## 14. 验收标准

- 两台不同微信设备可以看到同一条发布并完成组队
- 客户端不存在把本地缓存当正式数据库的业务路径
- 6 月 15 日的约攀在 6 月 16 日零点后任何查询都不可见
- 定时任务能将过期发布和待处理申请正确归档，重复执行无副作用
- 非发布者不能修改或删除发布
- 未组队用户不能读取联系方式
- 所有公开用户文本经过内容安全检查
- 举报、拉黑、注销和隐私说明均有可用入口
- 主要云函数有错误日志，部署文档可由另一位开发者复现
- 微信开发者工具、体验版真机和审核材料均通过发布检查

## 15. 实施里程碑

### M1：云端最小闭环

云开发初始化、登录、`posts` 集合、发布/列表/详情/删除、服务端过期过滤、每日清理任务。

### M2：真实组队闭环

用户资料、申请、接受/拒绝、名额事务、联系方式释放、个人中心云端化。

### M3：安全与审核

内容安全、举报、拉黑、限频、安全规则、协议、隐私和注销。

### M4：发布质量

订阅消息、索引与性能、全量测试、体验版验证、部署运维文档和审核材料。

### M5：可选商业化

仅在主体、类目和支付资质确认后增加订单、支付、退款、结算、发票、客服和争议处理。
