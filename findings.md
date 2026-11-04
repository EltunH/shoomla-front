# Findings and decisions

## Sources (read 2026-10-26)

- Product wiki: `C:\Users\user\Desktop\Layihə analizi və hesabat\wiki\` (index, Product Overview, Glossary, Registry,
  Users and Roles, Terminology Config).
- Backend vault: `...\uploads\agri\CONVENTIONS.md` (K-03 tenancy, K-04 money, K-10 errors/envelope),
  `texniki-hesabat\03-modullar\3.01-auth.md`, `3.10-registry.md`, `NOW.md`.

## Backend contract facts (verified in sources)

- Envelope: success `{data, meta}`, error `{error: {code, message, details, requestId, rule?}}`, prefix `/v1`,
  camelCase fields (CONVENTIONS K-10).
- List meta: `page, limit, total, totalCapped` (K-10, owner 2026-09-23).
- Error codes: STALE_UPDATE, HARD_CAP_RETRO, STOCK_INSUFFICIENT, OVERLAP_CONFLICT, FORBIDDEN_SCOPE, 409 OVERDRAFT,
  423 LOCKED, 422 VALIDATION (+ rule "R-##" or "3.10.5-unique" / "3.10.5-fk"), 429 RATE_LIMITED, 409 LAST_OWNER,
  503 UNAVAILABLE. CSV export = file response outside the envelope.
- Money: integer qepik in API (JSON number). Lengths cm, areas m2, stock quantities `...Milli` (1/1000 of unit).
- Auth: POST /v1/auth/login (email, password, rememberMe) -> access + refresh token in body (session logs:
  `accessToken`); /refresh rotates; /logout; /forgot-password (same response always); /reset-password;
  GET /v1/auth/me -> name, role, farm scope, `farms: [{id, name, status ACTIVE|ARCHIVED}]`.
  Access TTL 1 h. Token storage location (cookie vs header) is OPEN in backend spec (3.01 3.1.9).
- Login errors: one generic banner "E-poçt və ya parol yanlışdır."; 429 -> "Çox sayda cəhd - bir az sonra yenidən
  yoxlayın." Redirect after login: Operator -> Sahə işləri, Aqronom -> Aqronomluq, others -> Dashboard.
- Roles in backend: 6 (Sahib OWNER, Mühasib, Menecer, Aqronom, Operator, Baxış). Prompt lists 4. -> question.
- Registry is per farm (bağ-bağ): every catalogue route needs `farmId` (PATCH body, GET/{id} and DELETE query).
  "Bütün bağlar" = read-only merged view, create/import blocked.
- Parties: one registry with type (customer / supplier / landowner). Duplicate name -> 422 `3.10.5-unique`;
  open balance blocks delete -> 422 `3.10.5-balance`. Active toggle = PATCH `active`.

## Decisions taken (unattended defaults, see MORNING_QUESTIONS.md)

- TypeScript 6.0.3 instead of 7.0.2: typescript-eslint 8.72 peer range is `<6.1.0`.
- ESLint 9.39 instead of 10: eslint-plugin-jsx-a11y 6.10.2 peer range stops at ^9.
- Tokens kept in memory only (Zustand, not persisted) until the backend decides cookie vs header.
- @hookform/resolvers 5.9.2 instead of 6.0.0: 6.0.0 install fails with ERESOLVE (optional peer conflict on `effect`).
- Registry form: prototype uses a centred modal (catAdd), prompt says drawer -> built as Modal (full-screen sheet on
  phones); switching to the shared Drawer is a one-component change. Question for the owner.
- Mobile breakpoint is 820px (prototype `vw < 820`), not 480px.
- Prototype has no AZ/EN dictionary (only nav labels); all EN copy is written by Claude and needs review.
- MSW 3: `server.listen({ onUnhandledFrame })` replaces `onUnhandledRequest`.
- TanStack Query 5.105: `queryClient.fetchQuery` is deprecated -> `queryClient.query`.
- Field work 15b (2026-10-28): the complete modal reads `GET /v1/materials/batches` (backend M-k, built) and sends
  `materials[{materialId, batchId, quantityMilli}]` with the batch always named (specific identification; FIFO is
  only the default pick). Stock sums and every dose figure come from the complete preview (AN-61); submit gates
  trust a preview only when it answers the current input (debounce / kept data).

## 2026-11-04 A3-PL gate round 3 (owner)

Owner 2026-11-04: «2-ci gate fail olubsa 3-cünü gedək, amma xətaları düzəlt, 3-cüdə fail görmək istəmirəm». Applied to
A3-PL: every round 2 finding and nit fixed first (G-7 test, G-8 / loss G-3 refs recomputed after the last code change,
G-14 DOM order, G-15 group order by product, position, orchard; G-16 rows in their sections, loss G-4 hover), OQ-25 a
recorded, then round 3. Whether a third round becomes the general rule is not decided (PARITY_GATE «Round limit» still
says two).

## 2026-11-04 A3-sys system rows

- The app has no screen that edits or deletes system seed data (live check `scripts/parity/a3-sys.mjs`), so A3-sys
  closed without code. The rule moves into the Kataloq build (audit AR-02) through AN-136.
- Open for the Sortlar build: backend PLAN-registry R-m and the prototype (P:10046, base variety «isEd») let the
  owner change ripening and storage months on a base variety, while the owner rule says seed data is never edited.
  Owner 2026-11-04 OQ-26 a: name locked, ripening and storage editable.
