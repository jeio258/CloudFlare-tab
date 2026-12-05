#!/bin/sh
set -eu

# 首次启动：建表（幂等）；JWT_SECRET 未提供时随机生成并提示
if [ -z "${JWT_SECRET:-}" ]; then
  JWT_SECRET="$(head -c 32 /dev/urandom | base64 | tr -d '\n=+/')"
  echo "[warn] JWT_SECRET 未设置，已随机生成；容器重启后登录态会失效，请在 compose 中固定该变量"
fi

{
  printf 'JWT_SECRET=%s\n' "$JWT_SECRET"
  [ -n "${MAIL_API_KEY:-}" ] && printf 'MAIL_API_KEY=%s\n' "$MAIL_API_KEY"
  [ -n "${MAIL_FROM:-}" ] && printf 'MAIL_FROM=%s\n' "$MAIL_FROM"
} > /app/.dev.vars

mkdir -p /data
wrangler d1 execute cloudflare-tab --local --file /app/schema.sql --persist-to /data >/dev/null
exec wrangler dev --ip 0.0.0.0 --port 8080 --local --persist-to /data
