// Known frontend drift from the backend contract (api/openapi.json), allowed by the mock contract guard
// (contractGuard.ts) until the module slice in `slice` removes it (BW8 «Module order»,
// docs/inventory/drafts/bw8-codegen.md). The list is the work list of those slices: a slice that fixes a call removes
// its entries. The ratchet test (src/test/apiContractBw8a.test.ts, C-12) fails on an entry the contract no longer
// needs. Recorded from the unit suite and e2e with VITE_CONTRACT_DRIFT_RECORD=true (BW8a, 2026-11-20).
//
// kind: `query` an undeclared query key; `required` a required query key the frontend leaves out; `limit` a page size
// above the operation's maximum; `body` an undeclared top-level body key (POST / PATCH / PUT); `route` an operation
// the backend does not have (always passes through; listed so it is not forgotten; params written `{id}`).

export type DriftKind = 'query' | 'required' | 'limit' | 'body' | 'route';

/** BW8b registry catalogues, c parties / employees, d farm scope + settings + users, e land + tenure, f plantings,
 * g field work + attendance, h materials + tara, i machinery, j finance (and the exports). `pending`: a route the app
 * keeps calling while its backend request is open (the note names the BR; owner Q494 a, BW8b decision D-2): no slice
 * removes it, the backend's answer does. */
export type DriftSlice =
  'BW8b' | 'BW8c' | 'BW8d' | 'BW8e' | 'BW8f' | 'BW8g' | 'BW8h' | 'BW8i' | 'BW8j' | 'pending';

export type ContractDrift = {
  /** `METHOD /v1/path/{param}` as in api/openapi.json (route drift: the frontend's own path). */
  op: string;
  key?: string;
  kind: DriftKind;
  slice: DriftSlice;
  note: string;
};

export const contractDrift: readonly ContractDrift[] = [
  // pending: frontend routes the backend does not have yet; the app shows «—» on their 404 (owner Q494 a)
  {
    op: 'POST /v1/fuel-moves/counts/preview',
    kind: 'route',
    slice: 'pending',
    note: '«Fərq» of the tank count (TX8-29, AN-376, as AN-85); without it the line does not show, the reason follows the equality check and the save’s 422 R-12 asks it: BR-147',
  },
  // The audit file's own filters: the backend takes them (BE exports/models/export/audit-export-query.dto.ts:5) but
  // openapi.json names them only in the text of `module` (BE exports.controller.ts:31): BI-1
  {
    op: 'GET /v1/exports',
    key: 'operation',
    kind: 'query',
    slice: 'pending',
    note: 'type=audit: accepted by the backend, not declared as a parameter in openapi.json: BI-1',
  },
  {
    op: 'GET /v1/exports',
    key: 'rejected',
    kind: 'query',
    slice: 'pending',
    note: 'type=audit: accepted by the backend, not declared as a parameter in openapi.json: BI-1',
  },
  {
    op: 'GET /v1/exports/preview',
    key: 'operation',
    kind: 'query',
    slice: 'pending',
    note: 'type=audit: accepted by the backend, not declared as a parameter in openapi.json: BI-1',
  },
  {
    op: 'GET /v1/exports/preview',
    key: 'rejected',
    kind: 'query',
    slice: 'pending',
    note: 'type=audit: accepted by the backend, not declared as a parameter in openapi.json: BI-1',
  },
  {
    op: 'GET /v1/exports',
    key: 'qModule',
    kind: 'query',
    slice: 'pending',
    note: 'type=audit: accepted by the backend, not declared as a parameter in openapi.json: BI-1',
  },
  {
    op: 'GET /v1/exports/preview',
    key: 'qModule',
    kind: 'query',
    slice: 'pending',
    note: 'type=audit: accepted by the backend, not declared as a parameter in openapi.json: BI-1',
  },
  {
    op: 'GET /v1/exports',
    key: 'qOperation',
    kind: 'query',
    slice: 'pending',
    note: 'type=audit: accepted by the backend, not declared as a parameter in openapi.json: BI-1',
  },
  {
    op: 'GET /v1/exports/preview',
    key: 'qOperation',
    kind: 'query',
    slice: 'pending',
    note: 'type=audit: accepted by the backend, not declared as a parameter in openapi.json: BI-1',
  },
  {
    op: 'GET /v1/exports',
    key: 'qField',
    kind: 'query',
    slice: 'pending',
    note: 'type=audit: accepted by the backend, not declared as a parameter in openapi.json: BI-1',
  },
  {
    op: 'GET /v1/exports/preview',
    key: 'qField',
    kind: 'query',
    slice: 'pending',
    note: 'type=audit: accepted by the backend, not declared as a parameter in openapi.json: BI-1',
  },
  {
    op: 'GET /v1/exports',
    key: 'qValue',
    kind: 'query',
    slice: 'pending',
    note: 'type=audit: accepted by the backend, not declared as a parameter in openapi.json: BI-1',
  },
  {
    op: 'GET /v1/exports/preview',
    key: 'qValue',
    kind: 'query',
    slice: 'pending',
    note: 'type=audit: accepted by the backend, not declared as a parameter in openapi.json: BI-1',
  },
  {
    op: 'GET /v1/exports',
    key: 'qFrom',
    kind: 'query',
    slice: 'pending',
    note: 'type=audit: accepted by the backend, not declared as a parameter in openapi.json: BI-1',
  },
  {
    op: 'GET /v1/exports/preview',
    key: 'qFrom',
    kind: 'query',
    slice: 'pending',
    note: 'type=audit: accepted by the backend, not declared as a parameter in openapi.json: BI-1',
  },
  {
    op: 'GET /v1/exports',
    key: 'qTo',
    kind: 'query',
    slice: 'pending',
    note: 'type=audit: accepted by the backend, not declared as a parameter in openapi.json: BI-1',
  },
  {
    op: 'GET /v1/exports/preview',
    key: 'qTo',
    kind: 'query',
    slice: 'pending',
    note: 'type=audit: accepted by the backend, not declared as a parameter in openapi.json: BI-1',
  },
  // BW8j: finance
  // Phase SA — Super Admin (DOC3-2026-12.md, BR-164 / BR-168 / BR-171 / BR-176)
  {
    op: 'POST /v1/platform/auth/refresh',
    kind: 'route',
    slice: 'pending',
    note: 'platform sign-in that survives a reload, by the httpOnly cookie: BR-178',
  },
];
