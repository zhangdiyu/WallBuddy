# 发布检查清单

## 主体与类目

- [ ] 主体认证完成
- [ ] 服务类目允许 UGC 与攀岩约伴信息
- [ ] 隐私保护指引已声明所有收集字段

## 云开发

- [ ] dev / trial / prod 三个环境均开通
- [ ] `config/env.js` 中 envId 已替换
- [ ] 集合与索引按文档建立
- [ ] 安全规则已应用

## 云函数

- [ ] 全部 22 个云函数 + shared 部署成功
- [ ] `cleanupExpiredPosts` 定时器为每天北京时间 00:10
- [ ] `adminModerate` 的 `ADMIN_OPENIDS` 已配置
- [ ] 内容安全权限 (msgSecCheck / imgSecCheck) 已开通

## 客户端

- [ ] 真实 AppID 已写入 `project.config.json`
- [ ] 协议、隐私、安全页面文案已校对
- [ ] 真机：登录、弱网、跨日、组队闭环、举报、注销

## 安全

- [ ] 越权篡改 ownerOpenId / status / price 测试通过
- [ ] 高频发布 / 申请 / 举报被限频
- [ ] 名额并发接受不超卖

## 上线

- [ ] 体验版二维码完成内部验收
- [ ] 提交微信审核
- [ ] 审核通过后逐步放量
