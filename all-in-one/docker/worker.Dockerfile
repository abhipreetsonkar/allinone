FROM node:22-bookworm-slim AS worker
WORKDIR /app

# Install only lightweight open-source PDF/image processing binaries (zero LibreOffice bloat)
RUN apt-get update && apt-get install -y --no-install-recommends \
    ghostscript \
    qpdf \
    poppler-utils \
    openssl \
    ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm install --no-save tsx

COPY prisma ./prisma
RUN npx prisma generate

COPY src/lib ./src/lib
COPY worker ./worker
COPY scripts ./scripts
COPY tsconfig.json ./tsconfig.json

RUN groupadd --system --gid 1001 worker \
  && useradd --system --uid 1001 --gid worker worker \
  && mkdir -p /tmp/aio-jobs && chown worker:worker /tmp/aio-jobs

ENV NODE_ENV=production
USER worker

CMD ["npx", "tsx", "worker/index.ts"]
