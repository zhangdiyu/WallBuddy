# 推荐索引

> 上线前用接近真实规模的数据复现以下查询，确认走索引。

## users
- `_openid` (unique)
- `status + updatedAt`

## posts
- `status + expiresAt + eventAt`（首页主查询）
- `status + cityCode + climbTypes + eventAt`（带筛选条件，`climbTypes` 单值会作为数组元素查询）
- `ownerOpenId + createdAt`（我的发布）
- `status + updatedAt`（清理任务）

## applications
- `postId + status + createdAt`（管理申请页）
- `applicantOpenId + status + createdAt`（我的申请页）
- `ownerOpenId + status + createdAt`
- `applicantOpenId + postId + status`（去重）

## reports
- `status + createdAt`
- `reporterOpenId + targetId + targetType`（重复举报检查）

## blocks
- `ownerOpenId + blockedOpenId`（双向查询）
- `blockedOpenId + ownerOpenId`

## audit_logs
- `_openid + action + createdAt`（限频）
- `createdAt`（清理）
