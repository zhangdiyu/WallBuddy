## 运维手册

### 监控

- 云函数错误率：`login` / `createPost` / `applyToPost` / `handleApplication`
- 数据库容量：`posts` / `applications` / `audit_logs`
- 定时任务：每天 00:10 检查 `cleanupExpiredPosts` 执行状态

### 常见处置

| 现象 | 排查 |
| --- | --- |
| 用户反馈"看不到联系方式" | 检查 `applications.status`，必须为 `accepted` 才会通过 `getMatchedContact` 返回 |
| 反复看到过期发布 | 确认 `cleanupExpiredPosts` 每日任务运行；`expiresAt` 是否正确写入 |
| 内容审核失败被拒 | 查看 `audit_logs` 中该用户的相关记录与 `contentAuditStatus` 字段 |
| 名额超卖 | 检查 `handleApplication` 是否在事务内运行；并发情境下需要观察 `acceptedCount` |
| 限频误判 | 调整 `cloudfunctions/shared/rateLimit.js` 的 `RULES`；评估 `audit_logs` 写入是否成功 |

### 数据归档

`cleanupExpiredPosts` 每日任务：

- 把 `expiresAt <= now` 的 `published/reviewing/full` 改为 `expired`
- 把过期发布对应的 `pending` 申请改为 `expired`
- 删除 `expired/cancelled/deleted/rejected` 且 `updatedAt < now - 30d` 的发布
- 删除 `cancelled/rejected/expired` 且 `updatedAt < now - 30d` 的申请
- 删除 `audit_logs` 中 90 天前的记录

### 应急

- 立即停服：在 `cloudfunctions/login/index.js` 入口短路返回维护提示
- 全量封禁某用户：使用 `adminModerate` 的 `suspendUser` 行为
- 撤回某条发布：`adminModerate` 的 `removePost`
