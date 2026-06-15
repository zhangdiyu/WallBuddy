# WallBuddy 岩友

面向攀岩爱好者的微信小程序，基于微信云开发。支持发布顶绳 / 先锋约攀与收费保护信息，提供组队、申请、安全治理与隐私保护。

## 项目结构

```text
config/                环境与版本配置
services/              客户端调用云函数的统一入口
utils/                 时间、校验、常量
cloudfunctions/        全部云函数（含 shared 共享模块）
pages/                 12 个页面：首页、发布、详情、个人中心、申请、管理、编辑、举报、设置、协议、隐私、安全
database/              集合定义、索引、安全规则
scripts/               种子数据与部署自检
docs/                  部署、运维、隐私数据图、发布清单
```

## 本地运行

1. 安装并打开微信开发者工具。
2. 选择"导入项目"，目录选择本仓库根目录。
3. 在 `project.config.json` 中替换 `appid`（测试号也可）。
4. 在 `config/env.js` 中填入云开发 envId。
5. 编译运行；首次进入会自动调用 `login` 云函数初始化用户。

## 数据与发布

- 所有写入路径都通过云函数；客户端不直接修改受保护集合。
- 发布过期判定双保险：列表查询 `expiresAt > now` + 每日 00:10 清理任务。
- 联系方式仅在组队成功后向已配对的双方展示。

## 文档

- `docs/DEPLOYMENT.md` 部署指南
- `docs/OPERATIONS.md` 运维手册
- `docs/PRIVACY-DATA-MAP.md` 隐私数据地图
- `docs/RELEASE-CHECKLIST.md` 发布检查清单
- `IMPLEMENTATION_PLAN.md` 完整实施计划
