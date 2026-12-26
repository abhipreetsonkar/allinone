#!/usr/bin/env bash
set -euo pipefail

echo "[1/5] Pulling latest code..."
git pull --ff-only

echo "[2/5] Building Docker images..."
docker compose build web worker

echo "[3/5] Starting database & redis..."
docker compose up -d postgres redis

echo "[4/5] Applying Prisma migrations..."
docker compose run --rm web npx prisma migrate deploy

echo "[5/5] Restarting web, worker, and nginx..."
docker compose up -d web worker nginx

echo "Waiting for /api/health..."
sleep 5
curl -fsS http://127.0.0.1/api/health
echo ""
echo "Deployment successful."
