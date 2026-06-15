# shared

WallBuddy 云函数共享模块。部署时由各云函数通过相对路径或部署脚本拷贝到自身目录下，再 `require('./shared')` 使用。

提供：

- `response`: ok / fail / BizError
- `time`: 北京时间解析、`expiresAt` 计算
- `validators`: 字段校验、枚举常量
- `auth`: openId 提取、管理员校验
- `audit`: 审计日志写入
- `rateLimit`: 基于审计日志的限频
- `contentAudit`: 文本/图片内容安全
