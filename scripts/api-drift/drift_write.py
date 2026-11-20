import sys

repo, entries_file = sys.argv[1:]
body = open(entries_file, encoding='utf-8').read().rstrip('\n')
EXPORTS_NOTE = ("'frontend-only JSON export; the backend serves CSV files on module routes (cmp-core #28; AN-89, "
                "AN-115, AN-144, AN-156, AN-174, AN-175): each module slice moves its own types'")
body = body.replace(
    "{ op: 'GET /v1/exports', kind: 'route', slice: 'BW8j', note: 'not in the contract' }",
    "{ op: 'GET /v1/exports', kind: 'route', slice: 'BW8j', note: " + EXPORTS_NOTE + " }",
)
assert EXPORTS_NOTE in body

head = '''// Known frontend drift from the backend contract (api/openapi.json), allowed by the mock contract guard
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
 * g field work + attendance, h materials + tara, i machinery, j finance (and the exports). */
export type DriftSlice =
  | 'BW8b'
  | 'BW8c'
  | 'BW8d'
  | 'BW8e'
  | 'BW8f'
  | 'BW8g'
  | 'BW8h'
  | 'BW8i'
  | 'BW8j';

export type ContractDrift = {
  /** `METHOD /v1/path/{param}` as in api/openapi.json (route drift: the frontend's own path). */
  op: string;
  key?: string;
  kind: DriftKind;
  slice: DriftSlice;
  note: string;
};

export const contractDrift: readonly ContractDrift[] = [
'''
open(repo + '/src/mocks/contractDrift.ts', 'w', encoding='utf-8', newline='\n').write(head + body + '\n];\n')
print('written')
