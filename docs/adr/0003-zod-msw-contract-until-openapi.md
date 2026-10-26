# 0003 - Zod + MSW contract until openapi.json is available

- Status: accepted, temporary (2026-10-26)
- Context: the backend generates `openapi.json`, but the backend repo is not on this machine.
- Decision: each feature's `schemas.ts` holds Zod schemas built from backend `CONVENTIONS.md` and module specs; the
  same schemas validate responses at the `apiClient` boundary and type the MSW fixtures. Fields the backend lacks are
  marked `NOT IN BACKEND YET` with their API_NEEDS id.
- Swap plan: generate types with openapi-typescript, replace response schemas feature by feature, keep Zod for form
  input only.
- Why: one place per feature to replace; no hand-written duplicates of the spec once it exists.
