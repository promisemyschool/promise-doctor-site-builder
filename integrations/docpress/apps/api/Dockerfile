FROM node:22-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates ffmpeg curl bzip2 chromium fonts-noto-core fonts-dejavu-core && rm -rf /var/lib/apt/lists/* && corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN corepack prepare pnpm@10.27.0 --activate && pnpm install --frozen-lockfile --filter @docpress/api... --filter @docpress/shared
COPY scripts/fetch-model.sh scripts/fetch-speaker-model.sh scripts/
RUN sh scripts/fetch-model.sh /app/apps/api/models/bn && sh scripts/fetch-speaker-model.sh /app/apps/api/models/speaker
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN pnpm --filter @docpress/shared build && pnpm --filter @docpress/api build
RUN mkdir -p /data/uploads && chown -R node:node /data
ENV CHROME_PATH=/usr/bin/chromium CHROME_NO_SANDBOX=1
ENV NODE_ENV=production UPLOAD_DIR=/data/uploads
USER node
WORKDIR /app/apps/api
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:4000/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["sh", "-c", "node ../../node_modules/prisma/build/index.js migrate deploy && exec node dist/main.js"]
