# 构建阶段：前端产物
FROM oven/bun:1 AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

# 运行阶段：workerd（wrangler dev --local）+ 本地 D1（持久化到 /data）
FROM node:22-slim AS runtime
WORKDIR /app
# workerd 需要系统 CA 证书，slim 镜像默认没有
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
ENV WRANGLER_SEND_METRICS=false CI=1
RUN npm i -g wrangler@4 --no-audit --no-fund
COPY --from=build /app/package.json /app/wrangler.toml /app/schema.sql ./
COPY --from=build /app/dist ./dist
COPY --from=build /app/worker ./worker
COPY --from=build /app/src/model ./src/model
COPY --from=build /app/src/shared ./src/shared
COPY docker/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
EXPOSE 8080
VOLUME ["/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:8080/api/getNotice').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["/entrypoint.sh"]
