# 部署指南

## 1. 准备主体与小程序

1. 完成主体认证，确认服务类目允许"内容信息""社交"等约伴场景。
2. 在小程序后台为开发、体验、生产三个环境分别开通云开发，记录 `envId`。
3. 把生产 `envId` 填入 `config/env.js` 的 `prod.envId`。

## 2. 部署云函数

1. 把 `cloudfunctions/shared` 目录拷贝到每个其它云函数目录下（或在 CI 中由 `scripts/verify-cloud-config.js` + 部署脚本自动完成）。
2. 在云函数目录下运行 `npm install` 安装 `wx-server-sdk`。
3. 在微信开发者工具中右键每个云函数 → `上传并部署：云端安装依赖`。
4. 部署完成后运行 `node scripts/verify-cloud-config.js` 做最后自检。

## 3. 配置定时触发器

`cleanupExpiredPosts/config.json` 里已声明每天 00:10 触发。云开发控制台 → 云函数 → `cleanupExpiredPosts` → 触发器，确认时区为 `Asia/Shanghai`。

## 4. 创建集合 / 索引

按 `database/collections.md` 创建集合，按 `database/indexes.md` 建立索引。规则参考 `database/security-rules.json`。

## 5. 配置环境变量

在云函数控制台为以下函数添加环境变量：

- 所有函数：自动注入 `TCB_ENV` / `WX_ENV`
- `adminModerate`：`ADMIN_OPENIDS=open_id_a,open_id_b`
- `cleanupExpiredPosts`：可设置 `ARCHIVE_RETENTION_MS` 覆盖默认 30 天

## 6. 订阅消息模板

在小程序后台 → 订阅消息 申请下列模板，并将 ID 填入 `config/env.js` 的 `TEMPLATE_IDS`：

- 申请提交（applicationCreated）
- 申请被处理（applicationHandled）
- 活动取消（postCancelled）
- 活动临近提醒（eventReminder）

## 7. 内容安全权限

在云开发控制台 → 云函数 → 权限 → 开通：

- `security.msgSecCheck`
- `security.imgSecCheck`

## 8. 上传体验版

1. 在微信开发者工具确保 `appid` 已替换为正式 AppID。
2. 上传体验版，发布前补齐用户隐私保护指引、用户协议、安全规则。
3. 真机测试：iOS / Android、弱网、登录失败重试、跨日清理、组队闭环。
