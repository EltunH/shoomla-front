import { http, HttpResponse } from 'msw';
import { z } from 'zod';
import { isSystemRole } from '@/features/auth';
import { env } from '@/shared/config/env';
import { logAudit } from '../audit';
import { answersBackendMe, BACKEND_ME_CELLS } from '../backendMe';
import { db } from '../db';
import { MOCK_PASSWORD, USERS } from '../fixtures';
import { apiError, noContent, ok } from '../respond';
import { customRoleName, permissionOf, roleOn, seesAModule } from '../roles';
import { addPlatformAudit, extensionDiff, platformDb, sessionMinutes } from '../platform';
import {
  accountFromRequest,
  entrySessionFromRequest,
  issueSession,
  refreshCookie,
} from '../session';
import { ACCOUNTS, PASSWORD_LINKS } from '../users';

const base = `${env.apiBaseUrl}/v1/auth`;

/** BR-162 / BR-184: the journal diff entry of an extend or end made from the customer panel. */
const VIA_CUSTOMER_PANEL = { field: 'via', old: null, new: 'CUSTOMER_PANEL' };

const credentialsSchema = z.object({ email: z.string(), password: z.string() });
const resetSchema = z.object({ token: z.string(), password: z.string() });

// The backend default policy (`.env.example:68-70`: min 8, no letter / digit rule) plus the bcrypt 72-byte cap.
const policyFailures = (password: string) => [
  ...(password.length < 8 ? ['at least 8 characters'] : []),
  ...(new TextEncoder().encode(password).length > 72 ? ['at most 72 bytes'] : []),
];

export const authHandlers = [
  http.post(`${base}/login`, async ({ request }) => {
    const body = credentialsSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'email and password are required');
    const email = body.data.email.trim().toLowerCase();
    const user = USERS.find((candidate) => candidate.email === email);
    const meta = user ? ACCOUNTS[user.id] : undefined;
    const isLocked = meta?.lockedUntil != null && meta.lockedUntil > new Date().toISOString();
    // Same generic 401 for an unknown e-mail, a wrong password, a locked account (owner Q430 a) and an invite not yet
    // accepted (no password yet) (3.1.4 q1, 3.01 login order; S3 RS3a): nothing tells whether the e-mail exists.
    const password = meta?.password ?? MOCK_PASSWORD;
    if (!user || !meta || isLocked || meta.invitePending || body.data.password !== password) {
      return apiError(401, 'UNAUTHORIZED', 'Invalid credentials');
    }
    // BR-177 (owner Q725 a): after password & lock check, a SUSPENDED organisation answers 403 `3.1-suspended`.
    const platformOrg = platformDb.orgs.find(
      (o) => o.id === meta.orgId || (meta.orgId === 'org-main' && o.id === 'org-1'),
    );
    if (platformOrg?.status === 'SUSPENDED') {
      logAudit(user, {
        sourceModule: 'auth',
        operation: 'login_refused_suspended',
        diff: [],
      });
      return apiError(403, 'FORBIDDEN_SCOPE', 'Organisation suspended', {
        rule: '3.1-suspended',
        details: { reason: platformOrg.statusReason },
      });
    }
    // After a correct password a deactivated account says so (owner OQ-7 a; NOT IN BACKEND YET, AN-279).
    if (!meta.active) {
      return apiError(403, 'FORBIDDEN_SCOPE', 'Account deactivated', { rule: '3.1-deactivated' });
    }
    // Refused only when the user's roles see no module on any of its farms (P:16727-16732, «heç bir modul icazəsi
    // verilməyib»; group RE4, owner Q490 a; AN-313): the roles in the details, a created role with its name.
    if (!user.farms.some((farm) => seesAModule(user, farm.id))) {
      const roles = [...new Set(user.farms.map((farm) => roleOn(user, farm.id)))];
      return apiError(403, 'FORBIDDEN_SCOPE', 'The roles see no module', {
        rule: 'role-no-module',
        details: { roles: roles.map((role) => ({ role, name: customRoleName(role) })) },
      });
    }
    const previous = meta.lastLoginAt ?? null;
    meta.lastLoginAt = new Date().toISOString();
    // The journal's sign-in row (lg0-backend :2: `auth` `login`, the diff of `lastLoginAt`).
    logAudit(user, {
      sourceModule: 'auth',
      operation: 'login',
      diff: [{ field: 'lastLoginAt', old: previous, new: meta.lastLoginAt }],
    });
    return ok(issueSession(user.id));
  }),

  http.post(`${base}/refresh`, () => {
    const cookie = refreshCookie.read();
    if (!cookie) return apiError(401, 'UNAUTHORIZED', 'No refresh cookie');
    const meta = ACCOUNTS[cookie.userId];
    // BR-177: a suspended organisation's refresh clears the cookie and answers 403 `3.1-suspended` (no audit row).
    const platformOrg = meta
      ? platformDb.orgs.find(
          (o) => o.id === meta.orgId || (meta.orgId === 'org-main' && o.id === 'org-1'),
        )
      : undefined;
    if (platformOrg?.status === 'SUSPENDED') {
      refreshCookie.clear();
      return apiError(403, 'FORBIDDEN_SCOPE', 'Organisation suspended', {
        rule: '3.1-suspended',
        details: { reason: platformOrg.statusReason },
      });
    }
    // A deactivated account's refresh is refused and the cookie revoked (3.01 q4, q6).
    if (!meta?.active) {
      refreshCookie.clear();
      return apiError(401, 'UNAUTHORIZED', 'Account deactivated');
    }
    return ok(issueSession(cookie.userId)); // rotation: the cookie is replaced on every refresh
  }),

  http.post(`${base}/logout`, () => {
    refreshCookie.clear();
    return noContent();
  }),

  http.post(`${base}/forgot-password`, () => noContent()),

  // Invite and reset link alike (BW6). The policy is checked before the token, so a refused password does not spend the
  // link (password.service.ts:45-68); any bad token is one 401 (password-reset.service.ts:150-155). Success accepts the
  // invite, cancels every link of the user and revokes every session (§3.1.4 №6). Body keys: the contract guard.
  http.post(`${base}/reset-password`, async ({ request }) => {
    const body = resetSchema.safeParse(await request.json());
    if (!body.success) return apiError(422, 'VALIDATION', 'token and password are required');
    const { token, password } = body.data;
    const requirements = policyFailures(password);
    if (requirements.length) {
      return apiError(422, 'VALIDATION', 'Password does not meet the policy', {
        details: { requirements },
      });
    }
    const link = PASSWORD_LINKS.get(token);
    const meta = link ? ACCOUNTS[link.userId] : undefined;
    if (!link || !meta || link.expiresAt <= new Date().toISOString()) {
      return apiError(401, 'UNAUTHORIZED', 'The link is invalid or has expired');
    }
    const { userId } = link;
    for (const [other, entry] of PASSWORD_LINKS) {
      if (entry.userId === userId) PASSWORD_LINKS.delete(other);
    }
    Object.assign(meta, { password, invitePending: false });
    for (const [access, owner] of db.tokens) if (owner === userId) db.tokens.delete(access);
    if (refreshCookie.read()?.userId === userId) refreshCookie.clear();
    return HttpResponse.json({
      data: { passwordSet: true },
      meta: { requestId: `mock-${crypto.randomUUID()}` },
    });
  }),

  // openapi `MeResponseDTO`: `periodLockDelegate` (Z-20) and the organisation from the account record, `allFarms` from
  // the empty scope (BW8d4). Only the farms where the user's role sees a module (group RE4, owner Q490 a; AN-313); a
  // created role adds its `roleName`. `permissions`: the caller's level per module and toggles on each of those farms
  // (group RE5, AN-314, pending BR-13).
  http.get(`${base}/me`, ({ request }) => {
    const user = accountFromRequest(request);
    const meta = user ? ACCOUNTS[user.id] : undefined;
    if (!user || !meta) return apiError(401, 'UNAUTHORIZED', 'Not signed in');
    const farms = user.farms.filter((farm) => seesAModule(user, farm.id));
    const roleName = customRoleName(user.role);
    const entrySession = entrySessionFromRequest(request);
    const platformSession = entrySession
      ? {
          sessionId: entrySession.sessionId,
          mode: entrySession.mode,
          startedAt: entrySession.startedAt,
          expiresAt: entrySession.expiresAt,
          maxExpiresAt: entrySession.maxExpiresAt,
          platformAdminName: entrySession.platformAdminName,
        }
      : null;
    // FX1: the backend's current shape on request (`ME_SHAPE_KEY`): its organisation-wide row of a system role's default.
    // A created role has no base role in the mock, so it keeps the per-farm shape.
    if (answersBackendMe() && isSystemRole(user.role)) {
      return ok({
        id: user.id,
        orgId: meta.orgId,
        name: user.name,
        email: user.email,
        role: user.role,
        periodLockDelegate: meta.periodLockDelegate,
        customRole: null,
        allFarms: user.farmIds.length === 0,
        farmIds: user.farmIds.filter((id) => farms.some((farm) => farm.id === id)),
        farms,
        permissions: BACKEND_ME_CELLS[user.role],
        ...(platformSession ? { platformSession } : {}),
      });
    }
    return ok({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      farmIds: user.farmIds.filter((id) => farms.some((farm) => farm.id === id)),
      farms,
      orgId: meta.orgId,
      allFarms: user.farmIds.length === 0,
      periodLockDelegate: meta.periodLockDelegate,
      ...(roleName === null ? {} : { roleName }),
      permissions: farms.map((farm) => permissionOf(user, farm.id)),
      ...(platformSession ? { platformSession } : {}),
    });
  }),

  // BR-162: extend and end the active support session from inside the customer app. Their journal rows carry
  // `via: CUSTOMER_PANEL` so the detail reads «… · müştəri panelindən» (FMS P:7567, P:7570).
  http.post(`${base}/platform-session/extend`, ({ request }) => {
    const live = entrySessionFromRequest(request);
    if (!live) return apiError(403, 'FORBIDDEN_SCOPE', 'Not a live platform support session');
    const currentExp = Date.parse(live.expiresAt);
    const maxExp = Date.parse(live.maxExpiresAt);
    if (currentExp >= maxExp) {
      return apiError(422, 'VALIDATION', 'Session reached the 120-minute cap', {
        rule: 'platform-session-cap',
      });
    }
    const nextExp = Math.min(maxExp, currentExp + 15 * 60_000);
    live.expiresAt = new Date(nextExp).toISOString();
    live.extensionCount += 1;
    addPlatformAudit({
      action: 'imp_extend',
      orgId: live.orgId,
      orgName: live.orgName,
      mode: live.mode,
      sourceModule: 'platform',
      operation: 'imp_extend',
      sourceEntityId: live.sessionId,
      reason: null,
      // BR-184: the same minutes as the platform route (P:768); BR-162: `via` marks the customer-panel route (FMS P:7567).
      diff: [...extensionDiff(live.startedAt, currentExp, nextExp), VIA_CUSTOMER_PANEL],
    });
    return ok({
      sessionId: live.sessionId,
      mode: live.mode,
      expiresAt: live.expiresAt,
      maxExpiresAt: live.maxExpiresAt,
    });
  }),

  http.post(`${base}/platform-session/end`, ({ request }) => {
    const live = entrySessionFromRequest(request);
    if (!live) return apiError(403, 'FORBIDDEN_SCOPE', 'Not a live platform support session');
    live.endedAt = new Date().toISOString();
    addPlatformAudit({
      action: 'imp_end',
      orgId: live.orgId,
      orgName: live.orgName,
      mode: live.mode,
      sourceModule: 'platform',
      operation: 'imp_end',
      sourceEntityId: live.sessionId,
      reason: null,
      diff: [
        { field: 'durationMinutes', old: null, new: sessionMinutes(live) },
        VIA_CUSTOMER_PANEL, // FMS P:7570
      ],
    });
    return ok({
      sessionId: live.sessionId,
      mode: live.mode,
      expiresAt: live.expiresAt,
      maxExpiresAt: live.maxExpiresAt,
      endedAt: live.endedAt,
    });
  }),
];
