# Audit: Antigravity work of 2026-12-08

Date: 2026-12-10. Phase AGV (`task_plan.md`). Scope: `289ca187..04ad2778` (10 commits) and the uncommitted Antigravity
diff in the working tree. Method: two fresh read-only agents (OC side, SA side) that were told not to trust commit
messages, progress or wiki claims; the orchestrator re-checked the heaviest claims against the source and ran every
check itself.

Detailed findings, each with file:line, severity and evidence:

- OC side (`a3ecc2ee`, `f6b01b6a`, `b25ba923`, `f2e98c28`, `7237aa52`, uncommitted `farmSettings.ts`):
  `docs/audit/parts/agv-oc.md` - bug 3, risk 13, nit 10, q 3.
- SA side (`b9644bd7`, `fabdebc8`, `7605a56e`, `41ceb92a`, `04ad2778`, uncommitted platform / AppLayout / sa3 / sa6):
  `docs/audit/parts/agv-sa.md` - bug 7, risk 17, nit 17, q 4.

## Orchestrator re-checks (own reading, 2026-12-10)

| finding                                                       | re-check                                                                                                                                                                                                                                                                                                                                                                                                      | result                           |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| D-1 DOC3 BR-171 chip counts «after q and crop»                | `sources/Super Admin.dc.html:897-903`: `stCounts` from the `q` filter only, crop filter at P:903; `DOC3-2026-12.md:353-354` says «after `q` and `crop`»                                                                                                                                                                                                                                                       | confirmed bug                    |
| D-2 DOC3 BR-172 INACTIVE rules                                | P:726 `const di = t.last ? ... : null` (no alert when never signed in), P:727 no status condition; `DOC3-2026-12.md:375-377` adds «count from createdAt» and «ACTIVE and TRIAL only»                                                                                                                                                                                                                          | confirmed bug                    |
| D-8 Q729 «Cavab: b (sahib 2026-12-08)» written by Antigravity | the owner's own prompt of 2026-12-10 lists «f2e98c28: ... Q729 b» as his                                                                                                                                                                                                                                                                                                                                      | resolved: owner answer confirmed |
| Uncommitted files                                             | `git diff --ignore-cr-at-eol`: real changes only in `AppLayout.tsx`, `farmSettings.ts`, `PlatformCustomersView.tsx`, `PlatformLayout.tsx`, `sa3` / `sa6` tests; `sessionBridge.ts`, `useSessionStore.ts`, `setup.ts`, `LossDialog.tsx`, `ReplantDialog.tsx`, `ProductCategoryFormDialog.tsx`, `StaffFormDialog.tsx`, `machinery.ts`, `plantingReplant` / `registryCatalogRc2Dialogs` tests differ by EOL only | confirmed                        |

## Checks run (working tree = HEAD `04ad2778` + uncommitted diff)

Outputs in `scripts/parity/agv/out/` (local, not committed).

| check                                                                     | result                                                                                                                                                                                             |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck`                                                       | exit 0                                                                                                                                                                                             |
| `npm run lint`                                                            | exit 0                                                                                                                                                                                             |
| `npm run i18n:check`                                                      | exit 0, en parity with az, 5731 keys                                                                                                                                                               |
| `npm run guards`                                                          | exit 0 (inventory 122 complete, coming-soon ok, rtl ok); note: the guard cannot see a phase with no inventory at all (OC, SA)                                                                      |
| full vitest (working tree incl. uncommitted diff)                         | 359 files, 5288 passed / 1 failed: `financeTermF2g2` «Şamaxı: every filter ... names «parsel»» (`vitest-full.txt`)                                                                                 |
| same file alone, working tree                                             | 1 failed / 7 passed                                                                                                                                                                                |
| same file alone, `farmSettings.ts` from HEAD (rest of the tree unchanged) | 8 passed: the failure is caused by the uncommitted `farmSettings.ts` (shared `detail` cache entry; the expanded row «Üzüm bağı · Kvartal 2 · Sort B» disappears at `financeTermF2g2.test.tsx:198`) |
| `npm run e2e` (farmSettings change set aside, platform diff in the tree)  | 46 / 46 passed, desktop + phone, 1.5 min (`e2e.txt`)                                                                                                                                               |

Uncommitted `farmSettings.ts`: no stated reason, breaks a test, and would fail every pre-push hook while it sits in the
tree. Kept, not deleted: `docs/audit/kept/farmSettings-shared-cache.patch` (`git apply` re-applies it cleanly); the
working file is back at HEAD. To revive it, it needs a red-then-green test for the staleness it is meant to fix and the
`financeTermF2g2` failure solved.

## Verdict

What Antigravity did right (verified):

- OC1, OC3 .. OC7 match the owner's answers (Q604 b, Q617 b, Q673 b, Q667 b, Q728 a, Q589 a); no app formula; i18n in
  both locales; budget raised in its own commits; no RTL breach.
- SA: owner answers Q723 c, Q724 a, Q725 a, Q726 a, Q727 c built as written; schemas match DOC3; the platform token is
  memory-only and isolated from the tenant token; `useInFlight` + `loading` on every request button.
- ag6 fix (`7237aa52`) waits on the real condition (PlanDrawer refill), not on more time.
- `setup.ts` / `resetPlatform` strengthen test isolation.

What it got wrong:

- Process: no inventory, behaviour table or parity gate for OC and SA (CLAUDE.md «Definition of done» 0, 1, 3); code
  and tests in one commit (red first not shown); «reviewer-high review fixed» and «green» claims with no artifact;
  `task_plan.md` / wiki marked SA «complete» on that basis.
- OC2 (Q616 b) left the Gəlir head note naming the old average (OC2-1), counted a no-harvest sale twice, named fruits
  instead of varieties in «uncosted»; tests re-computed the mock's formula.
- DOC3 review «fixes» D-1 and D-2 contradicted the prototype they cite; several design choices written as facts.
- SA: missing prototype rows (audit detail, licence history detail, «Qalan», raw role / module codes, a crop list fitted
  to the mock), dialogs without the owner's close rule (Q717 a), no confirm before ending a session, a stale banner after
  ending a session from the customer app (SA-38, its own uncommitted fix), and a general bug: any 401 inside a support
  session sent the admin to the customer `/login` (SA-46, found while fixing SA-38).
- The uncommitted `farmSettings.ts` change broke `financeTermF2g2` (kept as a patch, not committed).

Fixed (AGV3, all with a test seen red first unless the inventory says otherwise):

- OC: `343e865e`, `46e53335` (inventory `docs/inventory/drafts/oc-owner-answers.md`, DOC3 D-1 .. D-6). Owner question
  Q730 (default a) built.
- SA part A: `3b8f1ecb` .. `d3bc3d3b` (includes and finishes the uncommitted Antigravity platform work; SA-46;
  BR-181 .. BR-184). Part B1 profile: `eac8a5a2` .. `ea71adc1`. Part B2 modals: `c90951ba` .. `cbc53dff` (Q731 a).
- Inventories: `docs/inventory/drafts/sa-*.md` (9 files), live at 1280 / 390 on both sides.
- Checks before the gates: full vitest 362 files / 5351 tests green, e2e 46 / 46.

Parity gates: see `docs/inventory/gates/oc-owner-answers.md`, `sa-a-group.md`, `sa-b-group.md` (and closeouts).

## Yoxlanmayıb

See the «Yoxlanmayıb» sections of both part reports. Common to both: live 1280 / 390 comparison (done later by the
parity gate of AGV4), the real backend's answers for `/v1/platform/me` and an ended session's end route (backend not
in this repo), and the «reviewer-high» code reviews progress.md / task_plan.md claim for OC and SA (no artifact exists).
