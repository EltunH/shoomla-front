---
type: component
updated: 2026-12-04
tags: [component, hook, request-buttons]
---
# useInFlight

`src/shared/lib/useInFlight.ts`, imported by path: `import { useInFlight } from '@/shared/lib/useInFlight'`. The one
request guard of the app (owner rule 2026-11-09, [[Working Rules]] «Request buttons»). Catalog: [[Shared UI Catalog]].
Back to [[index]].

## API
`const inFlight = useInFlight()` gives `{ pending, run }`. `run(task)` starts `task()` unless one is still running; the
check is a ref, so a second click that lands before React re-renders sends nothing. `pending` is the state for the
button (`loading={inFlight.pending}`); it clears when the task's promise settles, success or error (or at once if the
task throws).

## Rules of use

1. The task returns the request's promise: `mutateAsync`, not `mutate` (a `mutate` call returns `undefined`, so the
   guard would reopen on the next microtask).
2. Take the guard at the click, before any async validation: a react-hook-form submit is
   `onSubmit={(e) => { e.preventDefault(); inFlight.run(submit); }}` where `submit = form.handleSubmit(values =>
   x.mutateAsync(...))`.
3. The button: `loading={inFlight.pending}` on a [[Button]]; a plain `<button>` gets `relative`, `disabled`,
   `aria-busy` and its label in `LoadingLabel`. [[Switch]] and [[SearchSelect]] have their own `loading`.
4. While it runs nothing leaves the dialog (owner default Q74 a): cancel / close `disabled={inFlight.pending}`, the
   Modal / Drawer `onOpenChange` ignores a close, and side ways out (a link, «Geri», «Sil») are disabled too. A dialog
   whose request runs in a child block can watch it with TanStack `useIsMutating` (`EntryDetailDialog`).
5. [[ConfirmDialog]] holds its own guard: pass `onConfirm={() => x.mutateAsync(...)}`.
6. A quick add that mints a `clientUuid` per call (`useQuickParty`, the purchase supplier row) must run through it:
   a second click would create a second record.
7. The answer (toast, close, navigate) hangs on that same promise, `.then(ok, err)` / `.finally(...)`, never on
   per-call `mutate` callbacks, which TanStack drops after a remount (group MX 2026-12-04, [[Code Conventions]]).
   `run` swallows a rejection, so a resolving `.then(ok, err)` changes nothing for the guard.

## Tests
`src/test/requests.ts`: `recordRequests(method, path)`, `slowDoubleClick(element)` (two clicks with microtasks between
and a clock that moves 500 ms per read, no re-render between them), `holdRequests(method, path)` (keeps the mock
answer back so the busy state can be read). Every request control has a test in the «S4» blocks of `src/test/*.test.tsx`
and `src/test/financeRequestButtons.test.tsx`; the live script is `scripts/parity/s4-request-buttons/live.mjs`.
Inventory: repo `docs/inventory/drafts/request-buttons.md`.
