# 0002 - The backend calculates, the frontend formats

- Status: accepted (2026-10-26, owner decision in the kickoff prompt)
- Context: the prototype computes totals, balances, cost price and live previews in browser JS.
- Decision: no business arithmetic in the frontend. Values come from the API; the frontend formats them (`Intl`,
  `az-AZ`, integer qepik to AZN) and may sort returned rows. Missing values go to `docs/API_NEEDS.md` and are mocked
  in MSW. CSV files go to and come from the backend.
- Why: one source of truth for money and rules R-01..R-36; web and mobile clients cannot disagree.
- Consequence: some prototype elements (balance column, related records, footer totals) wait for the backend.
