# EXPERIENCE

## L-20261130-1: Recommended reshaping a frontend feature to fit the backend

- status: candidate
- task: owner question Q548 (beh on a credit purchase) while the backend `CreatePurchaseRequestDTO` had no `advance`
- mistake: the recommendation was c) send the purchase without `advance`, then the beh as a second payment request
- root cause: treated today's backend contract as the authority; no rule said a sound frontend feature outranks a missing backend field
- proposed lesson: when the only argument for a choice is «the backend does not have it», recommend keeping the feature and filing a backend request
- target: project-only (repo CLAUDE.md «Frontend logic first» + memory `front-logic-backend-requests`, both written 2026-11-30)
- seen: 1 (2026-11-30); owner: «yox e sen niye frontu deyismeye calisirsan» (why are you trying to change the frontend)

## L-20261130-2: e2e tests tied to a date-relative default view

- status: candidate
- task: pre-push e2e on 2026-11-30, `e2e/fieldWork.spec.ts`
- mistake: five tests completed October 2026 seed lines; the journal shows the last month by default (`journalView.ts` `monthAgoIso`), so the completed lines left the view once November ended; read first as a regression of the latest slice
- root cause: e2e relied on «today» falling within a month of fixed seed dates
- proposed lesson: an e2e step that checks a date-filtered list sets the filter to a fixed date when the data has fixed dates
- target: project-only
- seen: 1 (2026-11-30); fixed in `0bc04bc`

## L-20261201-1: Synchronous getBy after a debounced preview passed alone, failed under load

- status: candidate
- task: BW8j4 tests J4-11 / J4-15 (`src/test/contractBW8j4.test.tsx`), pre-push full run 2026-12-01
- mistake: elements that appear after a 300 ms debounced preview were read with `getBy*`; green in the agent's run, red under load; I first guessed a date dependency (wrong)
- root cause: no await on UI driven by a debounced request
- proposed lesson: anything a debounced / async preview drives is awaited with `findBy*` / `waitFor`; to prove it, add an artificial delay to the mock once and see the test still pass
- target: project-only (now in every BW8j brief)
- seen: 2 (2026-12-01: J4-11 / J4-15 `07127dc`; G3-19 two POSTs when the dose preview was late `ff12999`)
