# 0004 - Auth tokens kept in memory only

- Status: accepted, temporary (2026-10-26)
- Context: backend 3.01 returns access + refresh tokens in the login body; cookie vs header is still open (3.1.9).
- Decision: tokens live in a non-persisted Zustand store. `apiClient` sends the bearer token and refreshes once on
  401; a failed refresh ends the session, clears the query cache and returns to login. A late refresh response cannot
  revive a session that was logged out meanwhile.
- Why: localStorage tokens are readable by any injected script; until an httpOnly refresh cookie exists, losing the
  session on reload is the safer trade-off.
- Consequence: a page reload signs the user out. Revisit when AN-1 is answered.
