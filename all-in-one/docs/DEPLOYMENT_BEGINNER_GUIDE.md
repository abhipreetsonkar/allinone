# ALL IN ONE — Beginner VPS Deployment Guide (Low-Budget Edition)

Ye guide ek non-coder founder ke liye step-by-step likhi gayi hai taaki aap apni website ₹500–₹1,200/month ke VPS par safely live kar sako.

---

## Step 1: VPS & Domain Ready Karo
- Ubuntu 24.04 LTS VPS lo (Recommended: **2 vCPU / 4 GB RAM / 40 GB+ SSD**).
- Apna domain **Cloudflare** ke DNS mein point karo (Free plan).
- Cloudflare → **R2** mein ek **PRIVATE** bucket banao (e.g. `all-in-one-files`).
  - **Public access OFF rakho!**
  - Ek API Token banao jisko sirf usi bucket par **Object Read & Write** permission ho.

### R2 Bucket CORS Policy (Cloudflare Dashboard → R2 → Bucket → Settings → CORS)
```json
[
  {
    "AllowedOrigins": ["https://yourdomain.com"],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["Content-Type"],
    "MaxAgeSeconds": 600
  }
]
```

---

## Step 2: VPS Security Setup (Sirf First Time)
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y ufw git curl ca-certificates
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

Docker install karo:
```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
# Logout and login again
```

---

## Step 3: Code Clone & `.env` Setup
```bash
git clone <your-private-github-repo-url> all-in-one
cd all-in-one
cp .env.example .env
nano .env
```
Fill in:
- `APP_URL=https://yourdomain.com`
- `POSTGRES_USER`, `POSTGRES_PASSWORD` (strong random), `POSTGRES_DB=all_in_one`
- `REDIS_PASSWORD` (strong random)
- `DATABASE_URL=postgresql://<USER>:<PASS>@postgres:5432/all_in_one?schema=public`
- `REDIS_URL=redis://:<REDIS_PASSWORD>@redis:6379`
- `SESSION_SECRET` (`openssl rand -hex 32`)
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_ENDPOINT`
- Temporarily `ADMIN_EMAIL` & `ADMIN_PASSWORD` (14+ chars)

---

## Step 4: First Launch
```bash
chmod +x scripts/*.sh
docker compose up -d --build
docker compose run --rm web npx prisma migrate deploy
docker compose run --rm web npx tsx prisma/seed.ts
docker compose run --rm web npx tsx scripts/create-admin.ts
```
Ab `.env` file se `ADMIN_PASSWORD` hata do!

---

## Step 5: Cloudflare SSL & Monitoring
1. Cloudflare → SSL/TLS → **Full (Strict)** (or Flexible only while testing before origin cert).
2. Free **UptimeRobot / BetterStack** par `https://yourdomain.com/api/health` add karo.
3. Daily DB backup cron lagao:
```bash
crontab -e
# Daily 3 AM UTC backup:
0 3 * * * cd /path/to/all-in-one && bash scripts/backup-db.sh >> /var/log/aio-backup.log 2>&1
```

---

## Step 6: Launch Readiness Checklist (16/16)
- [ ] Homepage desktop + mobile + EN/HI working
- [ ] Public visitor registration disabled
- [ ] `/admin/login` working + 2FA (TOTP) enabled in `/admin/settings`
- [ ] Private R2 bucket verified (direct public URL returns 403/404)
- [ ] Cross-device file transfer & QR download tested
- [ ] Cleanup script verified (`npm run cleanup:expired`)
- [ ] PDF merge/compress/protect & image tools tested
- [ ] Passport 4×6 & A4 PDF printed at **Actual Size / 100%**
- [ ] `/sitemap.xml` submitted to Google Search Console
- [ ] `/robots.txt` blocks `/admin`, `/api/`, `/s/`
- [ ] Legal pages updated with real support email
- [ ] AdSense kept **OFF** until approval + policy-compliant `ads.txt` set
