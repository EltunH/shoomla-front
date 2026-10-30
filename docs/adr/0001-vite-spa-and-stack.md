# 0001 - Vite SPA and one tool per job

- Status: accepted (2026-10-26)
- Context: logged-in internal farm-management app; no SEO, no public pages. The team needs one obvious tool per
  concern so code reviews do not argue about libraries.
- Decision: Vite + React 19 + TypeScript strict SPA. Zustand (client state), TanStack Query (server state), React
  Router (routing, lazy pages), React Hook Form + Zod (forms), Tailwind 4 + Radix wrapped in `shared/ui`, own `shared/ui` toast (sonner until 2026-10-30, replaced to match the prototype toast, owner request)
  (toasts), lucide-react (icons), react-i18next (az + en), Vitest + RTL + MSW, Playwright.
- Version pins that deviate from "latest": TypeScript 6.0 (typescript-eslint 8.72 supports < 6.1), ESLint 9
  (eslint-plugin-jsx-a11y peer range), @hookform/resolvers 5.9 (6.0.0 fails to install with ERESOLVE).
- Why: SSR frameworks add a server and routing model the product does not need; the listed libraries are each the
  common default in their slot.
