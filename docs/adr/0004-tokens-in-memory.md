# 0004 - Access token in memory, refresh token in an httpOnly cookie

- Status: accepted (2026-10-26, revised 2026-10-27 after the owner chose the cookie option)
- Context: backend 3.01 returned access + refresh tokens in the login body; cookie vs header was open (3.1.9). With
  both tokens in memory a reload signed the user out.
- Decision: the refresh token lives in an httpOnly, Secure, SameSite cookie set by the backend; JavaScript never sees
  it. Login and refresh return only `{ accessToken }`, kept in a non-persisted Zustand store. Before the first render
  `restoreSession()` calls `POST /v1/auth/refresh` with credentials; success brings the session back after a reload.
  `apiClient` refreshes once on 401; a failed refresh ends the session, clears the query cache and returns to login. A
  session epoch counter makes a late refresh response after logout or re-login a no-op.
- Why: no token is readable by an injected script, and the session survives reloads.
- Backend work required: see `docs/API_NEEDS.md` AN-1. Until then the MSW mock emulates the cookie
  (`src/mocks/session.ts`).
