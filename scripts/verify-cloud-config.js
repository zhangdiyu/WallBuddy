// 部署前自检脚本：扫描云函数目录确保结构与依赖完整
// 用法：node scripts/verify-cloud-config.js

const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..', 'cloudfunctions')
const REQUIRED = ['index.js', 'package.json', 'config.json']
const SHARED_DIR = 'shared'

function listFns() {
  return fs.readdirSync(ROOT).filter(name => {
    const stat = fs.statSync(path.join(ROOT, name))
    return stat.isDirectory() && name !== SHARED_DIR
  })
}

function check(fn) {
  const issues = []
  const dir = path.join(ROOT, fn)
  REQUIRED.forEach(f => {
    if (!fs.existsSync(path.join(dir, f))) issues.push(`缺少 ${f}`)
  })
  // 部署时需要拷贝 shared，本地脚本只检查 index.js 是否引用
  const indexPath = path.join(dir, 'index.js')
  if (fs.existsSync(indexPath)) {
    const src = fs.readFileSync(indexPath, 'utf8')
    if (!/wx-server-sdk/.test(src)) issues.push('未引入 wx-server-sdk')
  }
  return issues
}

function main() {
  if (!fs.existsSync(ROOT)) {
    console.error('未找到 cloudfunctions 目录')
    process.exit(1)
  }
  const fns = listFns()
  let bad = 0
  fns.forEach(fn => {
    const issues = check(fn)
    if (issues.length) {
      bad += 1
      console.log(`✗ ${fn}`)
      issues.forEach(m => console.log('   - ' + m))
    } else {
      console.log(`✓ ${fn}`)
    }
  })
  if (!fs.existsSync(path.join(ROOT, SHARED_DIR))) {
    bad += 1
    console.log('✗ 缺少 shared 目录')
  } else {
    console.log('✓ shared')
  }
  console.log('---')
  console.log(`检查完毕：${fns.length + 1} 项，问题 ${bad} 项`)
  if (bad > 0) process.exit(2)
}

main()
