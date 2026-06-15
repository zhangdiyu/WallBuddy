// 共享：内容安全
// 调用 wx-server-sdk 的 openapi.security.msgSecCheck / imgSecCheck
// 失败时根据策略：返回 reviewing 状态，待人工或重试

const cloud = require('wx-server-sdk')

async function checkText(content, openid) {
  if (!content) return { passed: true }
  try {
    const res = await cloud.openapi.security.msgSecCheck({
      version: 2,
      scene: 2, // 评论
      openid,
      content
    })
    return { passed: res.errCode === 0 }
  } catch (err) {
    // 调用失败时进入审核中状态，不直接公开
    return { passed: false, reason: 'AUDIT_UNAVAILABLE', error: err && err.errMsg }
  }
}

async function checkImage(fileId, openid) {
  if (!fileId) return { passed: true }
  try {
    // 先下载临时链接，再调用图片审核
    const file = await cloud.downloadFile({ fileID: fileId })
    const res = await cloud.openapi.security.imgSecCheck({
      media: { contentType: 'image/jpeg', value: file.fileContent }
    })
    return { passed: res.errCode === 0 }
  } catch (err) {
    return { passed: false, reason: 'AUDIT_UNAVAILABLE', error: err && err.errMsg }
  }
}

module.exports = { checkText, checkImage }
