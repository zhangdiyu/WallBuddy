#!/bin/bash
# 部署前准备：将 shared 拷贝到每个云函数目录下
# 用法：bash scripts/deploy-cloud-functions.sh

set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CF_DIR="$ROOT/cloudfunctions"
SHARED_DIR="$CF_DIR/shared"

echo "==> 拷贝 shared 到各云函数..."
for fn_dir in "$CF_DIR"/*/; do
  fn_name=$(basename "$fn_dir")
  if [ "$fn_name" = "shared" ]; then continue; fi
  cp -r "$SHARED_DIR" "$fn_dir/shared"
  echo "  ✓ $fn_name"
done

echo "==> 安装依赖..."
for fn_dir in "$CF_DIR"/*/; do
  fn_name=$(basename "$fn_dir")
  if [ "$fn_name" = "shared" ]; then continue; fi
  (cd "$fn_dir" && npm install --production) &
done
wait

echo "==> 验证..."
node "$ROOT/scripts/verify-cloud-config.js"

echo ""
echo "==> 准备完成！接下来："
echo "  1. 在微信开发者工具中，右键每个云函数目录 → '上传并部署：云端安装依赖'"
echo "  2. 或使用微信开发者工具的批量上传功能"
echo "  3. 部署后运行: node scripts/verify-cloud-config.js"
