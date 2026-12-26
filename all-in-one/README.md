# ALL IN ONE

**Every Digital Tool. One Simple Platform.**

A complete, low-budget, production-ready bilingual (**English + Hindi**) digital utility platform — zero visitor registration, single secure admin account, private Cloudflare R2 storage, BullMQ background worker, and Docker + Nginx deployment.

---

## All 7 Phases Complete

- **Phase 1 — Foundation:** Next.js 16 + TypeScript + Tailwind v4, `next-intl` EN (`/`) + HI (`/hi`), `Inter` + `Noto Sans Devanagari`, Navy/Sky/Green design system + Dark Mode, legal pages, 14-table PostgreSQL Prisma schema + 50-tool idempotent seed.
- **Phase 2 — Single-Admin Panel:** Argon2id auth, SHA-256 DB sessions, CSRF origin checks, Redis-first login rate limiting, optional RFC 6238 TOTP 2FA, audit logs, password re-confirmation, 11 admin UI pages & 19 protected API routes.
- **Phase 3 — File Transfer:** Private Cloudflare R2 presigned PUT/GET URLs, strict extension blocklist + magic-byte signature validation, QR links, password protection, download limits, one-time links, and real R2-first auto-cleanup worker.
- **Phase 4 — Processing Engine (23 Tools):** Decoupled BullMQ worker (`worker/index.ts`), `sharp` image engine (11 tools), `pdf-lib` + `ghostscript`/`qpdf`/`poppler-utils` PDF engine (12 tools), isolated `/tmp` dirs, token-verified job polling.
- **Phase 5 — Passport & Printing (8 Tools):** Interactive browser-side 300 DPI Passport Photo Studio (Indian 35×45 mm, PAN, Stamp, US Visa, Custom mm/cm/in/px), manual plain-background fill, 4×6 & A4 sheet tiling, live print preview, and exact physical-size PDF export.
- **Phase 6 — Instant Utilities (10 Tools) & SEO:** QR Generator, Barcode Generator (`jsbarcode`), Word/Character Counter, Case Converter, Percentage Calculator, Age Calculator, Unit Converter (incl. gaj/acre), JSON Formatter, CSPRNG Password Generator, dynamic bilingual `/sitemap.xml`, `/robots.txt`, `/ads.txt`, and anonymous aggregate `/api/analytics/event`.
- **Phase 7 — Production Infra:** Multi-stage non-root `Dockerfile`, `docker/worker.Dockerfile`, `docker-compose.yml` (internal DB/Redis, resource limits, tmpfs worker scratch), `nginx.conf`, `/api/health`, `scripts/backup-db.sh`, `scripts/deploy.sh`, and `docs/DEPLOYMENT_BEGINNER_GUIDE.md`.

*(Deferred optional heavy integrations — AI Background Removal and Word/Excel ↔ PDF — remain cleanly marked v1.2 so low-budget VPS hosting stays fast and reliable.)*

---

## Quick Start (Local Development)

```bash
cp .env.example .env
npm install
docker compose -f docker-compose.dev.yml up -d
npm run db:generate
npm run db:migrate -- --name init
npm run db:seed
ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="YourStrongPassword123!" npm run admin:create
npm run dev
```

## Production Deployment

Follow [docs/DEPLOYMENT_BEGINNER_GUIDE.md](docs/DEPLOYMENT_BEGINNER_GUIDE.md) for Ubuntu 24.04 VPS + Cloudflare DNS/R2 + SSL + automated daily backups.

## Verification Commands

```bash
npm test            # Unit & processor smoke tests
npm run lint        # ESLint
npm run typecheck   # TypeScript strict check
npm run build       # Production Next.js build
npm run cleanup:expired  # Manual expired R2/DB cleanup
```
