// Regressions for the confirmed findings of the security audit run-2 (2026-11-17, ~/security-audit-skill/shoomla-front).
import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, renderHook, waitFor } from '@testing-library/react';
import { http } from 'msw';
import type { ReactNode } from 'react';
import { Trans } from 'react-i18next';
import { z } from 'zod';
import { createSessionBridge, useSessionStore } from '@/features/auth';
import { authApi } from '@/features/auth/api/authApi';
import { useLoginMutation } from '@/features/auth/api/useLoginMutation';
import { useLogoutMutation } from '@/features/auth/api/useLogoutMutation';
import { signedOutMarker, watchSignOutElsewhere } from '@/features/auth/sessionBridge';
import { db } from '@/mocks/db';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { apiRequest, configureApiAuth, createQueryClient } from '@/shared/api';
import { env } from '@/shared/config/env';
import { signInAs } from './renderApp';
import { server } from './server';

test('SEC-1: after an explicit sign-out a 401 refresh does not mint a new session', async () => {
  // The refresh cookie is still valid on the server, as after a failed logout request.
  const { accessToken } = await authApi.login({
    email: 'sahib@shoomla.az',
    password: MOCK_PASSWORD,
    rememberMe: false,
  });
  useSessionStore.getState().startSession(accessToken);
  signedOutMarker.set();
  useSessionStore.getState().endSession();

  const refreshed = await createSessionBridge(() => undefined).refresh();

  expect(refreshed).toBe(false);
  expect(useSessionStore.getState().accessToken).toBeNull();
});

test('SEC-1b: a sign-out in another tab ends the session of this tab', () => {
  const onSignedOut = vi.fn();
  const stop = watchSignOutElsewhere(onSignedOut);
  window.dispatchEvent(new StorageEvent('storage', { key: 'shoomla.language', newValue: 'en' }));
  window.dispatchEvent(new StorageEvent('storage', { key: 'shoomla.signed-out', newValue: null }));
  expect(onSignedOut).not.toHaveBeenCalled();

  window.dispatchEvent(new StorageEvent('storage', { key: 'shoomla.signed-out', newValue: '1' }));
  expect(onSignedOut).toHaveBeenCalledTimes(1);

  stop();
  window.dispatchEvent(new StorageEvent('storage', { key: 'shoomla.signed-out', newValue: '1' }));
  expect(onSignedOut).toHaveBeenCalledTimes(1);
});

test('SEC-2: a request sent by one account is not resent under the account that logged in after it', async () => {
  const queryClient = createQueryClient();
  configureApiAuth(createSessionBridge(() => queryClient.clear()));
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  signInAs('menecer@shoomla.az');
  const managerToken = useSessionStore.getState().accessToken!;
  const { result } = renderHook(
    () => ({ logout: useLogoutMutation(), login: useLoginMutation() }),
    {
      wrapper,
    },
  );

  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => (release = resolve));
  const senders: string[] = [];
  server.use(
    http.post(`${env.apiBaseUrl}/v1/parties`, async ({ request }) => {
      const first = senders.length === 0;
      senders.push('pending');
      if (first) await held;
      const token = (request.headers.get('Authorization') ?? '').replace(/^Bearer /, '');
      senders[senders.length - 1] = db.tokens.get(token) ?? 'rejected';
    }),
  );
  const name = `sec-2-${crypto.randomUUID()}`;
  const write = apiRequest('/parties', z.object({ id: z.string() }), {
    method: 'POST',
    body: { clientUuid: crypto.randomUUID(), farmId: 'f1', type: 'CUSTOMER', name },
  }).then(
    () => 'created',
    () => 'refused',
  );
  await waitFor(() => expect(senders).toHaveLength(1));

  await act(() => result.current.logout.mutateAsync());
  db.tokens.delete(managerToken); // the manager's token is no longer accepted when the request arrives
  await act(() =>
    result.current.login.mutateAsync({
      email: 'sahib@shoomla.az',
      password: MOCK_PASSWORD,
      rememberMe: false,
    }),
  );
  release();

  expect(await write).toBe('refused');
  expect(senders).toEqual(['rejected']);
  expect(db.parties.some((party) => party.name === name)).toBe(false);
  expect(useSessionStore.getState().accessToken).not.toBeNull(); // the new session is untouched
});

test('SEC-3: an API string inside <Trans values> is rendered as text, not markup', () => {
  const name =
    'Qq</strong><strong class="fixed inset-0" id="sec-3" data-x="1">SPOOF<i>it</i></strong><strong>Ww';
  const { container } = render(
    <p>
      <Trans
        i18nKey="registry.delete.body"
        values={{ name, list: 'x' }}
        components={{ strong: <strong /> }}
      />
    </p>,
  );
  expect(container.querySelector('#sec-3')).toBeNull();
  expect(container.querySelector('i')).toBeNull();
  expect(container.querySelectorAll('strong')).toHaveLength(1);
  expect(container.querySelector('strong')?.textContent).toBe(name);
});
