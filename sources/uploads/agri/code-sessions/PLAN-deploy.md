---
title: PLAN — deploy readiness (Shoomla API)
type: plan
created: 2026-10-20
status: active
sources:
  - "[[code-sessions/OWNER-QERARLAR-2]] §46, §47"
  - "[[decisions/0007-backend-stack]]"
  - "[[decisions/0013-redis-cache-queue]]"
  - "[[texniki-hesabat/08-inkisaf-prosesi]] §8.3"
  - "[[texniki-hesabat/05-tehlukesizlik-uygunluq]] §5.4"
---

# PLAN — deploy readiness (Shoomla API)

Branch `deploy-readiness` from `main` = `df6364b` (agri-api). Split per OWNER-QERARLAR-2 §47:
**Claude writes and tests locally in the repo; buying the server, DNS, real secrets and running
it on the server are the owner's.** No push / merge in this session. Runbook (in the repo):
`agri-api/docs/runbook.md` (D5).

Golden-free: no task touches finance SQL, so no golden test is added or changed.

## Gates (every task)

`yarn typecheck` 0 · `yarn lint` 0 · `yarn test:unit` green · `git diff --cached` read before
each commit (no secret, no foreign file). At the end: full `yarn test` once, with `uptime`
recorded (load affects timings). Every container / volume / network created for a proof is
removed afterwards — only those (compose project `shoomla-prodtest`, MinIO `shoomla-drill-minio`).

## Tasks

| # | What is built | How it is verified (proof) | Done means |
|---|---|---|---|
| D1 | `Dockerfile` (multi-stage: yarn 4 via corepack, `yarn build`, prod-only `node_modules` via `yarn workspaces focus --production`, non-root `node` user, `CMD node dist/main`, `HEALTHCHECK` on `/health`) + `.dockerignore` (no `.env*`, `node_modules`, `test`, `dist`, `.git`) | `docker build` succeeds; container on a throwaway network next to a throwaway postgis starts; `/health` 200; `docker exec … id -u` ≠ 0; `docker image ls` size reported; no `.env`/`test/` inside the image (`docker run … ls`) | all proofs recorded with numbers |
| D2 | `docker-compose.prod.yml`: `postgres` (postgis 16-3.5, named volume, init scripts 20-app-role.sh reused, 30-test-db.sh **not** mounted, no host port) · `migrate` (one-shot, migrator role, `typeorm migration:run` from `dist`) · `api` (app role only, `depends_on: migrate: service_completed_successfully`, `restart: unless-stopped`, no host port) · `caddy` (automatic TLS for `api.<domain>`, only 80/443 published, security headers, `request_body max_size` ≥ the app's 100 KB) + `deploy/Caddyfile`. No Redis — comment says why | Local `docker compose -p shoomla-prodtest up` with site address `localhost` (Caddy's internal CA) from an **empty** volume: migrate exit 0 and `migration:show` all `[X]`; api healthy; through Caddy: `/health` 200, superadmin login 200 + `/v1/platform/me` 200 with the token; headers present; a >1 MB body refused by Caddy, a 150 KB body refused by the app's envelope | proofs recorded |
| D3 | `.env.production.example` — every variable `env.validation.ts` declares, placeholders only; `NODE_ENV=production`, `OPENAPI_ENABLED=false`, `TRUST_PROXY=1`, `APP_PUBLIC_URL=https://app.<domain>`, plus compose/Caddy/backup variables. **D3a (plan change, see A6): CORS** — the app has no CORS today; the API answers the origin of `APP_PUBLIC_URL` only | Unit spec: template with placeholders replaced by dummies → `validateEnv` accepts; the template as committed → rejected (secrets < 32). D3a: spec — allowed origin gets `Access-Control-Allow-Origin`, another origin does not, preflight answered; mutation check | specs green + mutation red |
| D4 | `scripts/backup.sh` (`pg_dump -Fc` inside the postgres container → upload via pinned `rclone/rclone:1.75.2` to S3-compatible → delete remote dumps older than `BACKUP_RETENTION_DAYS`) · `scripts/restore.sh <dump> [db]` (download, restore into a **fresh** database, `migration:show` against it) · `deploy/systemd/shoomla-backup.{service,timer}` | Drill: seed via API (org created by superadmin) → backup to a throwaway MinIO (`shoomla-drill-minio`, own network) → drop DB → restore → row counts and migration head equal before/after, login works again; timings recorded; retention proven by a backdated object being deleted | drill output recorded |
| D5 | `docs/runbook.md`: first deploy, routine deploy, rollback, restore, secret rotation, superadmin bootstrap, monitoring (external uptime on `https://api.<domain>/health`, disk, backup age), incident steps | Every command in it was run in D1–D4 or is marked "owner-side, not run" | doc committed |
| D6 | `src/scripts/mail-test.ts` + `yarn mail:test <to>` — one message through `BrevoMailer` with the validated env; runbook section with SPF/DKIM/DMARC | Unit: argument guard (refuses a missing / malformed address); local run against a closed port fails fast with a clear error (no real mail sent) | spec + run output |
| D7 | CI job `docker-image` that builds the image (no push) | `actionlint`-free local proof: `docker build` with the same command; YAML parses | job present |

## Assumptions (each one changes the result if wrong)

- **A1** Droplet: Ubuntu LTS with Docker Engine + compose plugin, installed by the owner. Firewall: 22 (SSH, key only), 80, 443.
- **A2** The image is built **on the droplet** from a git checkout and tagged with the commit (`API_IMAGE_TAG`); no registry. §8.3 CD step 1 ("registry push") stays an option — the compose file accepts a pulled image with the same variable.
- **A3** One API replica. The auth throttle is in-memory (no Redis in code), so a second replica would split the bucket.
- **A4** `app.<domain>` (the frontend) is **not** served by this compose file — where the SPA is hosted is undecided. Caddy serves `api.<domain>` only.
- **A5** DNS points straight at the droplet (no Cloudflare proxy / DO load balancer) → `TRUST_PROXY=1` (Caddy is the one hop). With a proxy in front it becomes 2.
- **A6** CORS: the owner decided the address split (§47: "CORS / link konfiqi buna görə"); the code has **no CORS at all** (`grep -ri cors src` = 0), so a browser on `app.<domain>` cannot call `api.<domain>`. D3a adds the narrowest policy: the single origin of `APP_PUBLIC_URL`, no credentials (tokens travel in `Authorization`, no cookies). No new variable.
- **A7** Backup: one `pg_dump -Fc` a day (RPO ≤ 24 h, owner §47: no PITR), retention 30 days by default (`BACKUP_RETENTION_DAYS`). Encryption at rest = the provider's; client-side encryption (rclone `crypt`) documented as an option, not built.
- **A8** DigitalOcean blocks outbound SMTP 25/465/587 on droplets by default (docs.digitalocean.com/support/why-is-smtp-blocked, read 2026-10-20). Brevo documents 2525 as an alternative port (developers.brevo.com/docs/smtp-integration). Production template uses `BREVO_SMTP_PORT=2525`.
- **A9** Migrations run `each` (one transaction per migration, K-09.1): a failed deploy leaves the DB at the last committed migration and the API does not start (migrate must exit 0). Rollback = previous image tag + `migration:revert` (down() is CI-proven) or restore of the last dump.

## Owner inputs needed (nothing here is invented or filled in by Claude)

1. Domain → `API_DOMAIN=api.<domain>`, `APP_PUBLIC_URL=https://app.<domain>`; DNS A/AAAA for `api.` (and `app.`) → droplet IP; ACME contact e-mail.
2. Droplet + SSH key + firewall; a deploy user in the `docker` group.
3. S3-compatible storage: endpoint, region, bucket, access key + secret scoped to that bucket (provider is the owner's choice; off-site = not the same droplet).
4. Brevo: SMTP login + SMTP key (not API key), sending domain authenticated in Brevo (Brevo code TXT, DKIM, DMARC — exact values come from the Brevo dashboard).
5. Secrets generated on the server: 3 × `openssl rand -hex 32` (JWT, refresh, platform), DB passwords for `shoomla_app` and `shoomla_migrator`, superadmin e-mail + password.
6. External uptime monitor (service choice) pointed at `https://api.<domain>/health`; where its alert goes.
7. Where the frontend (`app.<domain>`) is hosted (A4).

## Contradictions found (not edited — owner decides)

- `texniki-hesabat/05-tehlukesizlik-uygunluq.md` §5.4.3 still reads "gündəlik backup + PITR ≥ 30 gün"; OWNER-QERARLAR-2 §47 says no PITR. Silinsin / düzəldilsin?
- `agri-api/CLAUDE.md` "Stack" and ADR-0013 list Redis 7.4 (two instances); the code has no Redis client (package.json) — prod compose leaves Redis out. Open owner item, unchanged.
- `texniki-hesabat/08` §8.3 CD step 3 "yarım-tətbiq vəziyyət qadağan" vs K-09.1 `each` mode (a failed run stops at the last committed migration). The deploy stops (API not started), but the DB is partially migrated — see A9.

## Progress (2026-10-20, branch `deploy-readiness`, not pushed)

- [x] D1 Dockerfile `d6595c1` — 259 MB, uid 1000, 125/125 migrations from dist, /health 200 / 503 when DB down
- [x] CONVENTIONS mirror `10bf9ab` (coordinator task; 3 SECURITY DEFINER functions checked in pg_proc)
- [x] D2 prod compose + Caddy `208e967` — empty volume → migrate 0 → api healthy → login round-trip via TLS; failed migrate keeps API down
- [x] D3 env templates `d3b0687` — spec caught ≥32-char secret placeholders; fixed
- [x] D3a CORS `8002fb6` — one origin (APP_PUBLIC_URL), 3 mutations red
- [x] D4 backup/restore `e97b38d` — drill: drop → restore 2.8 s → 53 tables identical
- [x] D6 `yarn mail:test` `bef09cd` — no real mail sent (local sink only)
- [x] D7 CI image job `6a2eff0` — not yet run on GitHub
- [x] D5 runbook `d9f8f5a` — `agri-api/docs/runbook.md`
- [x] self-review fixes `e76463a` (umask 077, no Caddy access log, no `# syntax` line)
- [x] full `yarn test` 968 s, load 6.05 → 6.01: unit 53/483, integration 195/4302 green
- [ ] owner: push/merge, then the server side (inputs above); CI `docker-image` job first run on GitHub

Runbook: `agri-api/docs/runbook.md`. Owner inputs: list above (unchanged).
