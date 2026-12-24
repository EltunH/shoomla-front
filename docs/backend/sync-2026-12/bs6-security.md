# BS6 - security review of the frontend and its contract with the API

2026-12-24, branch `bs/c`. Backend `main` `e6c1b287` and its `openapi.json`. Everything ran on this machine only: the app on
`localhost:5193`, the API on `localhost:5000`, the local database, organisation C. Test users, roles and parties made by the
scripts are switched off or deleted at the end of each run. No load test, no request to another host.

## Summary

- No way was found for a user to read or change another organisation's data, another orchard's data, or anything above their
  role's level.
- Five frontend findings, all fixed (F-1 .. F-5); one more is filed (F-6, development tools).
- Four backend findings filed (B-1 .. B-4), none changed. The heaviest is B-1: a mail relay key in the backend's git history.

## How to run again

`scripts/security/` (`lib.mjs` stops at any address that is not this machine). The backend and the app must run
(`docs/process/REAL_BACKEND.md`).

| Script                | What it does                                                                                | Result 2026-12-24                 |
| --------------------- | ------------------------------------------------------------------------------------------- | --------------------------------- |
| `tenancy.mjs [c] [b]` | foreign ids in every path, body and query against ids nobody has                            | 6 passed, 3 failed: these are B-2 |
| `roles.mjs [c]`       | every write and read of the contract as 6 roles and 2 custom roles                          | 20 passed                         |
| `session.mjs [c]`     | cookie, Origin, rotation, sign-out, invite, lockout, platform tokens                        | 37 passed                         |
| `input.mjs [c]`       | unknown keys, wrong types, huge values, HTML, imports, exports                              | 18 passed                         |
| `browser.mjs [c]`     | Chromium: tokens, stored HTML, way back after sign-in, two tabs, import dialog              | 16 passed                         |
| `headers.mjs [url]`   | the built app behind `nginx.conf` in a container: headers, policy, sign-in under the policy | 17 passed                         |

## Checks

| Area                  | Check                                                                                                                              | Result                                                               |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 1 Tenancy             | Organisation C with ids of B: 60 reads, 90 path writes, 375 body ids, 215 query ids                                                | each answers exactly like an id nobody has                           |
| 1 Tenancy             | 76 reads over all farms                                                                                                            | no foreign id in any answer                                          |
| 1 Tenancy             | A user of one orchard with ids of the other, both directions: 541 and 686 requests                                                 | the same; the listed records are out of reach                        |
| 2 Roles               | 193 writes for each of 8 callers, judged by the caller's own `/auth/me`                                                            | none goes through against the level; no server error                 |
| 2 Roles               | Lock date (forward, preview) as Viewer with a valid body                                                                           | 403, the date unchanged                                              |
| 2 Money               | Money keys in the answers: owner 233, custom roles without SEE_MONEY 27, operator 11, agronomist 4; previews and refusals included | what is left is documented (below) or not an amount                  |
| 3 Session             | Refresh cookie HttpOnly, SameSite Strict, path `/v1/auth`; Origin check; rotation; reuse of an old one; sign-out                   | pass                                                                 |
| 3 Session             | No token in localStorage, sessionStorage, `document.cookie`, address or console; sign-out reaches the other tab; Back and reload   | pass                                                                 |
| 4 Sign-in             | Wrong, unknown and switched-off address answer alike; lockout after five tries                                                     | pass; time differs, B-3                                              |
| 4 Invite, reset       | Invite single use, superseded by a newer one, 72 h                                                                                 | pass; reset by code only (below)                                     |
| 5 Injection           | HTML in a name and a note on the suppliers, audit and dashboard screens; HTML as an import file name                               | shown as text                                                        |
| 5 Injection           | No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `window.open` in `src/`; the only address made of data is `telHref`             | pass (code)                                                          |
| 5 Redirect            | `//host/...`, `/\host/...` and `?tab=//host` as the way back after sign-in                                                         | stays on the app; the first two blocked the sign-in, F-1             |
| 5 Files               | Formulas in the party export; 8 import routes with wrong, empty, long and big files; junk under `.xlsx` in the dialog              | formulas guarded, files refused in words                             |
| 6 Mass assignment     | An unknown key in 172 bodies                                                                                                       | 172 refused                                                          |
| 6 Types and amounts   | 3258 bad values (negative, fraction, huge, wrong type, no such day)                                                                | no server error                                                      |
| 7 Build               | Source maps, secrets, mock and demo sign-ins, headers, `npm audit --omit=dev`                                                      | F-2, F-3, F-4; no source map, no secret; 0 vulnerabilities after F-4 |
| 8 `.env` of the owner | Holds only `VITE_API_BASE_URL` and `VITE_API_MOCKING`: no secret; never committed                                                  | was not in `.gitignore`, F-5                                         |

## Frontend findings

- **F-1 - a link that starts with `//` blocks the sign-in** | low | fixed
  - `src/features/auth/components/RequireAuth.tsx`. The guard kept `//host/finance` as the way back; the router refuses it as
    an external address, so a correct password left the person on the sign-in page. It never led to another site.
  - Proof: `browser.mjs` before the fix ended on `/login`; test «a link that starts with // does not block the sign-in»
    (`src/test/auth.test.tsx`) red, then green.
- **F-2 - the build for the real backend carried the mock backend and the demo sign-ins** | low | fixed
  - `src/main.tsx` read the switch at run time, so the bundler kept 354.9 KB (gzip) of mock code with the demo addresses and
    password under `/assets/`. Never loaded, but open to anyone. The demo password is no key to the real backend unless
    somebody gives a real account the same one.
  - Fix: the condition is `import.meta.env.VITE_API_MOCKING`, known at build time. `npm run bundle:check` now fails when a
    build without the mock contains it: red at 354.9 KB, green at 0 KB. The file `mockServiceWorker.js` still comes along
    from `public/`: the library's own worker, without data; nothing registers it.
- **F-3 - the image's web server sent almost no security headers** | medium | fixed
  - `nginx.conf` had only `nosniff` on the pages. The invite and reset links carry their token in the address, and the browser
    sent that address as Referer with the page's own requests (`browser.mjs`, 6 requests).
  - Fix: `Referrer-Policy: no-referrer`; a Content-Security-Policy (scripts of this origin only, no framing, no plugins, no
    foreign base); `nosniff` on `/assets/`; the build manifest `/.vite/` is a 404. Checked in a container: the app signs in, the
    Excel import reads a file, no policy violation, and a POST still carries its Origin, which the API's cookie routes need.
  - Left out: `default-src` / `connect-src`, because the API's address is known only to the build. HTTPS and HSTS belong to the
    proxy in front (Coolify, Cloudflare): not checked.
  - A container that already runs keeps the old headers until its image is built again.
- **F-4 - react-router 8.5.0 has two published advisories** (GHSA-2rq8-3rm6-2w8f, GHSA-qhgm-jj2j-75wj) | low | fixed
  - Both concern server rendering; the app only runs in the browser, so it was not reachable. Lock file to 8.5.5, nothing else
    moved.
- **F-5 - `.env` was not in `.gitignore`** | low | fixed. The owner's file holds no secret today.
- **F-6 - development tools with advisories** | low here | filed, not changed
  - `npm audit`: vite 8.3.5 (critical, GHSA-p4f5-76q4-ffq7: remote code execution on a dev server open to the network),
    cross-spawn (critical), parse5 (high), semver (moderate). None is in the built app. Our dev server listens on localhost
    only (no `host` in `vite.config.ts`), so do not start it with `--host` and do not tunnel it.
  - `npm audit fix` brings `npm audit` to 0 but changes the bundler underneath, so it belongs in its own commit with the full
    `verify` and `e2e`.

## Backend findings (no change made there)

- **B-1 - a mail relay key is in the backend's git** | kind: secret in the repository | severity: high
  - Where: `.env` and `.env.develop` are tracked and have the `BREVO_SMTP_*` sign-in filled in. Commit `8154771b` (2026-08-17)
    «Stop tracking .env ... rotate the leaked credentials» had taken them out; `15faf633` (2026-11-19) put them back.
  - Evidence: `git ls-files`, and the names of the filled keys. The values were not printed or used here;
    `docs/process/REAL_BACKEND.md` records that the relay works.
  - Why it matters: whoever can read the repository can send mail as Shoomla, for example a false password link.
  - Expected: a new key in Brevo, the old one deleted (backend `docs/runbook.md:536` has the steps), both files untracked again.
- **B-2 - 500 instead of 404 for a farm the caller cannot name** | kind: bug | severity: low
  - Where: `GET /v1/parcels/{id}/tenure?farmId=`, `POST /v1/agro-tasks/{id}/done`, `POST /v1/agro-tasks/{id}/evaluation`
    (`farmId` in the body); `src/modules/settings/services/farm-settings.service.ts:638-641` throws «Farm ... has no settings row»
    before the farm is checked.
  - Evidence: an owner of organisation C with a farm id of B, or with a random one: 500 both times. No leak, the two are equal.
  - Expected: the 404 or 403 the other routes give.
- **B-3 - the sign-in's time tells whether an address exists** | kind: hardening | severity: low
  - Where: `POST /v1/auth/login`. The password check itself is evened out (`login.spec.ts:211`); the transaction that counts the
    tries runs only for a known address.
  - Evidence (local, medians of 25-30 tries): 16.1 ms for a known, locked address and 6.4 ms for an unknown one; other runs
    gave 15.7 / 6.3 and 8.8 / 4.3 ms. `forgot-password` is even: 2.7 and 2.6 ms.
  - Limits: the sign-in allows 10 tries a minute by default, and noise over the internet hides part of it.
  - Expected: the same work for an unknown address, or a written decision to accept it.
- **B-4 - small hardening** | kind: request | severity: info
  - Answers carry no `Cache-Control: no-store`. The other headers are set by the production Caddy (`docker/caddy/Caddyfile`).
  - `note` has no length limit in `POST /cash-operations`, `POST /finance/events`, `POST /work-entries/{id}/complete` and
    `PUT /attendance-days/{day}`; the columns are `text`, so only the 100 KB body limit holds.

## Seen and not a finding (already decided)

- The access token works until its end (up to 1 h) after a sign-out or a password reset: accepted risk,
  `sources/uploads/agri/texniki-hesabat/03-modullar/3.01-auth.md:55`.
- «Çıxış» in the platform admin ends all of that admin's sessions and the open support session: W38 T-38.2, W38-1 a.
- Amounts for a reader without SEE_MONEY: the party summary and the use of an expense category (W22-1 a, OQ2 §55.2); day wages
  in field work (OQ2 §55.4).
- `/audit`, `/users` and `/search` take `farmId` as a filter: 200 for an unknown and a foreign farm alike.

## Not checked

- The production server, the Cloudflare tunnel, TLS and HSTS: only this machine was in scope.
- Password reset through a real mail (no mail leaves this machine). By code it ends every session
  (`password-reset.service.ts:429`), with `test/auth/password-reset.spec.ts`, which was not run.
- The limit on tries: this API runs with a limit of 1000. By code only (`throttle.config.ts`, `test/auth/throttle.spec.ts`).
- Foreign ids of a stocktake, a field material, a lot and a custom role: organisation B has none. In the first full run 23 cases
  were stopped by the body check before the id was read.
- Allowed writes were stopped on purpose by an unknown key, so the roles check proves who may call, not what a full write stores.
- Shared lists that a role reads although its module is «Yoxdur» follow the backend's role table; the reason was not traced
  route by route.
- Formula guard in export files other than the parties. Firefox and Safari. Backend dependencies and its own code beyond the
  places cited.
