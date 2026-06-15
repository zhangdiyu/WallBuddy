# 集合定义

WallBuddy 一共 7 个云开发集合：`users`、`posts`、`applications`、`reports`、`blocks`、`audit_logs`、`system_config`。所有时间字段均为 `Date`，业务日期按 `Asia/Shanghai`。

## users

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `_id` | string | 自动生成 |
| `_openid` | string | 微信 OpenID，唯一索引 |
| `nickname` | string | 2-14 字符，需经过文本审核 |
| `avatarFileId` | string | 云存储 fileId，可空 |
| `city` | string | 城市中文名 |
| `cityCode` | string | 城市枚举 code |
| `climbTypes` | array<string> | `top_rope` / `lead` |
| `gradeMin` | string | YDS 难度起点 |
| `gradeMax` | string | YDS 难度终点 |
| `belayLevel` | string | `learning` / `reviewing` / `mutual` / `guide` |
| `belayDeclaration` | string | 能力声明（可空） |
| `contactMethod` | string | 联系方式，组队成功后才向另一方释放 |
| `agreementVersion` | string | 同意的协议版本 |
| `privacyVersion` | string | 同意的隐私政策版本 |
| `status` | string | `active` / `suspended` / `deleted` |
| `createdAt` / `updatedAt` / `lastLoginAt` / `deletedAt` | Date | |

## posts

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `_id` | string | |
| `ownerOpenId` | string | 发布者 OpenID |
| `authorSnapshot` | object | `{ nickname, avatarFileId }` 发布时快照 |
| `mode` | string | `partner` / `paid_belay` |
| `climbTypes` | array&lt;string&gt; | `top_rope` / `lead`，可同时勾选多个 |
| `eventDate` | string | YYYY-MM-DD（北京时间） |
| `eventTime` | string | HH:mm |
| `eventAt` | Date | 集合时刻 UTC |
| `expiresAt` | Date | 次日北京时间 00:00 |
| `cityCode` / `cityName` | string | |
| `gymName` | string | |
| `gradeMin` / `gradeMax` | string | YDS |
| `gradeSystem` | string | 默认 `YDS` |
| `belayLevel` | string | |
| `partnerCount` | int | 1-5 |
| `priceAmount` | number | 仅 `paid_belay` 使用 |
| `priceUnit` | string | 默认 `session` |
| `priceDescription` | string | |
| `note` | string | ≤ 200 字 |
| `status` | string | `draft` / `reviewing` / `published` / `full` / `cancelled` / `expired` / `rejected` / `deleted` |
| `applicationCount` | int | |
| `acceptedCount` | int | |
| `contentAuditStatus` | string | `passed` / `pending_review` |
| `createdAt` / `updatedAt` / `expiredAt` / `cancelledAt` / `deletedAt` | Date | |

## applications

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `_id` | string | |
| `postId` | string | |
| `applicantOpenId` | string | |
| `ownerOpenId` | string | 冗余存储 |
| `message` | string | ≤ 120 字 |
| `status` | string | `pending` / `accepted` / `rejected` / `cancelled` / `expired` |
| `contactReleasedAt` | Date | 接受时写入，用作联系方式释放凭证 |
| `createdAt` / `updatedAt` | Date | |

唯一约束：同一 `postId + applicantOpenId` 在 `pending/accepted` 状态下只能存在一条；由云函数事务保证。

## reports

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `_id` | string | |
| `reporterOpenId` | string | |
| `targetType` | string | `post` / `user` |
| `targetId` | string | |
| `reasonCode` | string | `spam`/`fraud`/`unsafe`/`harassment`/`other` |
| `description` | string | ≤ 200 字 |
| `evidenceFileIds` | array | 最多 3 个 |
| `status` | string | `pending`/`resolved`/`dismissed` |
| `createdAt` / `handledAt` | Date | |

## blocks

| 字段 | 类型 |
| --- | --- |
| `_id` | string |
| `ownerOpenId` | string |
| `blockedOpenId` | string |
| `createdAt` | Date |

## audit_logs

| 字段 | 类型 |
| --- | --- |
| `_id` | string |
| `_openid` | string（操作者 / `system`） |
| `action` | string |
| `payload` | object（不含敏感字段） |
| `createdAt` | Date |

## system_config

| 字段 | 类型 |
| --- | --- |
| `_id` | string（如 `versions`、`limits`） |
| `value` | object |
| `updatedAt` | Date |

客户端只读；管理员或部署脚本写入。
