---
type: overview
updated: 2026-12-24
tags: [overview, stack]
---
# Frontend Overview

Repo: `C:\Users\user\Desktop\Shoomla Front\`. Logged-in internal SPA, AZ primary + EN, mobile-first. Progress:
[[Module Status]]. Back to [[index]].

## Stack
Vite 8, React 19, TypeScript 6.0 strict (`noUncheckedIndexedAccess`), Tailwind CSS 4 (tokens from the prototype),
Radix primitives wrapped in `shared/ui`, Zustand (client state), TanStack Query (server state), React Router 8,
React Hook Form + Zod, react-i18next, lucide-react, Vitest + RTL + MSW, Playwright. Why: [[ADR Index]].

## Architecture in one paragraph
`app -> pages -> features -> shared`, enforced by the boundaries rule (Oxlint, ADR 0007). Each product module is one feature folder with a
public `index.ts`. All HTTP goes through `shared/api/apiClient.ts` (envelope, ApiError, token refresh). The backend
calculates; the frontend formats. Until `openapi.json` exists the contract is Zod schemas + MSW handlers
([[API Needs]] AN-0).

## How to run
`npm install`, `npm run dev` (real local backend, http://localhost:5180, [[Real Backend]]), `npm run dev:mock` (demo data, http://localhost:5173), `npm run verify` (full gate), `npm run e2e`.
Demo login `sahib@shoomla.az` / `demo1234`. The session survives a reload via the mock httpOnly refresh cookie (Q1 in [[Open Questions]]).

## Repo docs (full text lives there)
- `C:\Users\user\Desktop\Shoomla Front\docs\ARCHITECTURE.md`
- `C:\Users\user\Desktop\Shoomla Front\CONTRIBUTING.md`
- `C:\Users\user\Desktop\Shoomla Front\docs\GLOSSARY.md`
- `C:\Users\user\Desktop\Shoomla Front\docs\API_NEEDS.md` (mirror: [[API Needs]])
- `C:\Users\user\Desktop\Shoomla Front\docs\adr\`
- Prototype extracts: `C:\Users\user\Desktop\Shoomla Front\docs\design\` (TOKENS, PATTERNS, REGISTRY_SPEC)
