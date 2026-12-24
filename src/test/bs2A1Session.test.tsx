// Slice A1 of the backend sync (docs/backend/sync-2026-12/a1.md, F1 / F2): which refresh answers end the session.
// Backend: auth.service.ts:300-308 (REFRESH_RETRY + Retry-After), :361-366 (suspended), auth.controller.ts:86 (contract).
import { screen, waitFor } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { z } from 'zod';
import { createSessionBridge, restoreSession, useSessionStore } from '@/features/auth';
import { signedOutMarker } from '@/features/auth/sessionBridge';
import { db } from '@/mocks/db';
import { platformDb } from '@/mocks/platform';
import { apiError } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { apiRequest, configureApiAuth, isApiError } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

const t = i18n.t.bind(i18n);
const REFRESH = `${env.apiBaseUrl}/v1/auth/refresh`;
const idSchema = z.object({ id: z.string() });

const refreshRetry = (retryAfter?: string) =>
  HttpResponse.json(
    { error: { code: 'REFRESH_RETRY', message: 'Rotated a moment ago', requestId: 'r-1' } },
    { status: 401, ...(retryAfter ? { headers: { 'Retry-After': retryAfter } } : {}) },
  );
const freshToken = () =>
  HttpResponse.json({ data: { accessToken: issueSession('u-owner').accessToken, expiresIn: 900 } });

/** Answers `POST /auth/refresh` from the list, in order; returns the times of the calls. */
function refreshAnswers(...answers: (() => Response)[]) {
  const calls: number[] = [];
  server.use(
    http.post(REFRESH, () => {
      calls.push(Date.now());
      return (answers[calls.length - 1] ?? answers.at(-1)!)() as HttpResponse<null>;
    }),
  );
  return calls;
}

/** A signed-in session whose access token the server no longer takes. */
function expiredSession() {
  signInAs('sahib@shoomla.az');
  db.tokens.delete(useSessionStore.getState().accessToken!);
  const onExpired = vi.fn();
  configureApiAuth(createSessionBridge(onExpired));
  return onExpired;
}
const readMe = () => apiRequest('/auth/me', idSchema);

describe('F1 REFRESH_RETRY', () => {
  test('waits Retry-After, refreshes again and the request succeeds', async () => {
    const onExpired = expiredSession();
    const calls = refreshAnswers(() => refreshRetry('1'), freshToken);
    expect((await readMe()).id).toBe('u-owner');
    expect(calls).toHaveLength(2);
    expect(calls[1]! - calls[0]!).toBeGreaterThanOrEqual(950);
    expect(onExpired).not.toHaveBeenCalled();
  });

  test('three attempts in all, then sign-in', async () => {
    const onExpired = expiredSession();
    const calls = refreshAnswers(() => refreshRetry('1'));
    await expect(readMe()).rejects.toMatchObject({ status: 401 });
    expect(calls).toHaveLength(3);
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  test.each([undefined, 'soon', '0', '61'])(
    'no usable Retry-After (%s): sign-in at once, no early retry',
    async (header) => {
      const onExpired = expiredSession();
      const calls = refreshAnswers(() => refreshRetry(header));
      await expect(readMe()).rejects.toMatchObject({ status: 401 });
      expect(calls).toHaveLength(1);
      expect(onExpired).toHaveBeenCalledTimes(1);
    },
  );

  test('a sign-out during the wait is final: no second refresh', async () => {
    expiredSession();
    const calls = refreshAnswers(() => refreshRetry('1'), freshToken);
    const read = readMe().catch((error: unknown) => error);
    await waitFor(() => expect(calls).toHaveLength(1));
    signedOutMarker.set();
    useSessionStore.getState().endSession();
    expect(isApiError(await read)).toBe(true);
    expect(calls).toHaveLength(1);
    expect(useSessionStore.getState().accessToken).toBeNull();
  });

  test('a reload waits for it too', async () => {
    refreshAnswers(() => refreshRetry('1'), freshToken);
    expect(await restoreSession()).toBe(true);
  });
});

describe('F2 a failed refresh that is not a refusal keeps the session', () => {
  test.each([
    ['network', () => HttpResponse.error(), 'NETWORK'],
    ['429', () => apiError(429, 'RATE_LIMITED', 'Too many requests'), 'RATE_LIMITED'],
    ['503', () => apiError(503, 'UNAVAILABLE', 'Down'), 'UNAVAILABLE'],
  ] as const)('%s: the request fails with that error, no sign-out', async (_name, answer, code) => {
    const onExpired = expiredSession();
    refreshAnswers(answer);
    await expect(readMe()).rejects.toMatchObject({ code });
    expect(onExpired).not.toHaveBeenCalled();
    expect(useSessionStore.getState().accessToken).not.toBeNull();
  });

  test('at start-up it is no session, not a crash', async () => {
    refreshAnswers(() => HttpResponse.error());
    expect(await restoreSession()).toBe(false);
  });

  test('a plain 401 still ends the session', async () => {
    const onExpired = expiredSession();
    refreshAnswers(() => apiError(401, 'UNAUTHORIZED', 'x'));
    await expect(readMe()).rejects.toMatchObject({ status: 401 });
    expect(onExpired).toHaveBeenCalledTimes(1);
  });
});

describe('F2 a suspended organisation', () => {
  const suspend = () => {
    const org = platformDb.orgs.find((item) => item.id === 'org-1')!;
    const before = { status: org.status, statusReason: org.statusReason };
    Object.assign(org, { status: 'SUSPENDED', statusReason: 'Lisenziya bitib' });
    return () => Object.assign(org, before);
  };

  test('in a running session: the sign-in page with the suspended text and the reason', async () => {
    const restore = suspend();
    try {
      signInAs('sahib@shoomla.az');
      db.tokens.delete(useSessionStore.getState().accessToken!);
      const { router } = renderApp(MODULE_PATHS.orchards);
      expect(await screen.findByText(t('auth.suspended.title'))).toBeInTheDocument();
      expect(
        screen.getByText(t('auth.suspended.reason', { reason: 'Lisenziya bitib' })),
      ).toBeInTheDocument();
      expect(router.state.location.pathname).toBe(ROUTES.login);
    } finally {
      restore();
    }
  });

  test('on a reload too; the next session clears it', async () => {
    const restore = suspend();
    try {
      issueSession('u-owner');
      expect(await restoreSession()).toBe(false);
      renderApp(ROUTES.login);
      expect(await screen.findByText(t('auth.suspended.title'))).toBeInTheDocument();
    } finally {
      restore();
    }
    signInAs('sahib@shoomla.az');
    expect(useSessionStore.getState().suspended).toBeNull();
  });
});
