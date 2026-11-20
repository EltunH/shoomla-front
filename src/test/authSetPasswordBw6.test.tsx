// Group BW, slice BW6 (owner Q457 a; inventory docs/inventory/drafts/bw6-password-set.md P-1 .. P-22): the password-set
// page `/parol-teyin-et?token=` the invite and the reset mail link to (account-mail.service.ts:49). One neutral page
// (Q473 a), the min-8 hint and check (Q474 a), a result tile with «Daxil ol» (Q475 a), one text for every refused link
// (Q476 a), «Yeni parol» + «Parolu təkrarla» (Q477 a). `POST /v1/auth/reset-password {token, password}` answers 200
// `{data: {passwordSet: true}, meta}`, 401 for any bad token, 422 `details.requirements` for the policy.
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { z } from 'zod';
import { useSessionStore } from '@/features/auth';
import { db } from '@/mocks/db';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { apiError } from '@/mocks/respond';
import { issueSession, refreshCookie } from '@/mocks/session';
import { ACCOUNTS } from '@/mocks/users';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { useLanguageStore } from '@/shared/i18n';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

const t = i18n.t.bind(i18n);
const URL_RESET = `${env.apiBaseUrl}/v1/auth/reset-password`;
const INVITE = 'demo-invite-aysel';
const linkTo = (token: string) => `${ROUTES.setPassword}?token=${encodeURIComponent(token)}`;

type User = ReturnType<typeof renderApp>['user'];

const newField = () => screen.getByLabelText(t('auth.setPassword.newPassword'));
const confirmField = () => screen.getByLabelText(t('auth.setPassword.confirmPassword'));
const submitButton = () => screen.getByRole('button', { name: t('auth.setPassword.submit') });

async function openForm(token = INVITE) {
  const app = renderApp(linkTo(token));
  await screen.findByRole('heading', { name: t('auth.setPassword.title') });
  return app;
}

async function fill(user: User, password: string, confirm = password) {
  await user.type(newField(), password);
  await user.type(confirmField(), confirm);
}

/** The request bodies as sent (raw text) and whether an Authorization header came with them. */
function recordBodies() {
  const seen: { body: string; auth: string | null }[] = [];
  server.use(
    http.post(URL_RESET, async ({ request }) => {
      seen.push({ body: await request.clone().text(), auth: request.headers.get('Authorization') });
    }),
  );
  return seen;
}

async function expectInvalidLink() {
  await screen.findByRole('heading', { name: t('auth.setPassword.invalidTitle') });
  expect(screen.getByText(t('auth.setPassword.invalidText'))).toBeInTheDocument();
  expect(screen.getByText(t('auth.setPassword.inviteHint'))).toBeInTheDocument();
  expect(screen.getByRole('link', { name: t('auth.setPassword.requestLink') })).toHaveAttribute(
    'href',
    ROUTES.forgotPassword,
  );
  expect(screen.getByRole('link', { name: t('auth.backToLogin') })).toHaveAttribute(
    'href',
    ROUTES.login,
  );
  expect(screen.queryByLabelText(t('auth.setPassword.newPassword'))).not.toBeInTheDocument();
}

test('P-1 (Q473 a, Q474 a, Q477 a): the form, one neutral text, the hint, no request on open', async () => {
  const sent = recordRequests('POST', '/auth/reset-password');
  await openForm();
  expect(screen.getByRole('heading', { name: 'Yeni parol təyin edin' })).toBeInTheDocument();
  expect(screen.getByText(t('auth.setPassword.text'))).toBeInTheDocument();
  expect(newField()).toHaveAccessibleDescription('Ən azı 8 simvol');
  expect(confirmField()).toHaveValue('');
  expect(submitButton()).toHaveTextContent('Parolu təyin et');
  expect(screen.getByRole('link', { name: t('auth.backToLogin') })).toHaveAttribute(
    'href',
    ROUTES.login,
  );
  expect(sent).toHaveLength(0);
});

test('P-2 (Q476 a): no token or an empty one shows the refused-link state, no form, no request', async () => {
  const sent = recordRequests('POST', '/auth/reset-password');
  renderApp(ROUTES.setPassword);
  await expectInvalidLink();
  cleanup();
  renderApp(`${ROUTES.setPassword}?token=`);
  await expectInvalidLink();
  expect(sent).toHaveLength(0);
});

test('P-3: both fields empty: «Bu sahə məcburidir» under both, no request', async () => {
  const sent = recordRequests('POST', '/auth/reset-password');
  const { user } = await openForm();
  await user.click(submitButton());
  await waitFor(() => expect(newField()).toHaveAccessibleDescription(t('validation.required')));
  expect(confirmField()).toHaveAccessibleDescription(t('validation.required'));
  expect(sent).toHaveLength(0);
});

test('P-4: focus and Tab through without typing shows no error', async () => {
  const { user } = await openForm();
  await user.click(newField());
  await user.tab();
  await user.tab();
  expect(screen.queryAllByRole('alert')).toHaveLength(0);
});

test('P-5 (Q474 a): 7 characters: the length error under «Yeni parol», no request', async () => {
  const sent = recordRequests('POST', '/auth/reset-password');
  const { user } = await openForm();
  await fill(user, 'abc1234');
  await user.click(submitButton());
  await waitFor(() =>
    expect(newField()).toHaveAccessibleDescription(t('validation.passwordTooShort')),
  );
  expect(t('validation.passwordTooShort')).toBe('Ən azı 8 simvol yazın');
  expect(screen.getAllByRole('alert')).toHaveLength(1);
  expect(sent).toHaveLength(0);
});

test('P-6: the two fields differ: «Parollar uyğun gəlmir» under «Parolu təkrarla», no request', async () => {
  const sent = recordRequests('POST', '/auth/reset-password');
  const { user } = await openForm();
  await fill(user, 'bagbag2026', 'bagbag2025');
  await user.click(submitButton());
  await waitFor(() => expect(confirmField()).toHaveAccessibleDescription('Parollar uyğun gəlmir'));
  expect(screen.getAllByRole('alert')).toHaveLength(1);
  expect(sent).toHaveLength(0);
});

test('P-7: one request, body exactly {token, password}, no Authorization; busy until the answer', async () => {
  const release = holdRequests('post', '/v1/auth/reset-password');
  const bodies = recordBodies();
  const { user } = await openForm();
  await fill(user, 'bagbag2026');
  await user.click(submitButton());
  await waitFor(() => expect(bodies).toHaveLength(1));
  expect(bodies[0]).toEqual({
    body: JSON.stringify({ token: INVITE, password: 'bagbag2026' }),
    auth: null,
  });
  expect(submitButton()).toBeDisabled();
  expect(submitButton()).toHaveAttribute('aria-busy', 'true');
  release();
  await screen.findByRole('heading', { name: t('auth.setPassword.doneTitle') });
});

test('P-8: a double click and Enter twice while busy still send one request', async () => {
  const release = holdRequests('post', '/v1/auth/reset-password');
  const sent = recordRequests('POST', '/auth/reset-password');
  const { user } = await openForm();
  await fill(user, 'bagbag2026');
  await slowDoubleClick(submitButton());
  fireEvent.submit(submitButton().closest('form') as HTMLFormElement);
  fireEvent.submit(submitButton().closest('form') as HTMLFormElement);
  await waitFor(() => expect(sent).toHaveLength(1));
  release();
  await screen.findByRole('heading', { name: t('auth.setPassword.doneTitle') });
  expect(sent).toHaveLength(1);
});

test('P-9 (Q475 a): success shows the result tile; «Daxil ol» replaces the link with /login; no session', async () => {
  const { user, router } = await openForm();
  await fill(user, 'bagbag2026');
  await user.click(submitButton());
  await screen.findByRole('heading', { name: 'Parol təyin edildi' });
  expect(screen.getByText(t('auth.setPassword.doneText'))).toBeInTheDocument();
  expect(useSessionStore.getState().accessToken).toBeNull();
  await user.click(screen.getByRole('link', { name: t('auth.submit') }));
  await screen.findByRole('heading', { name: t('auth.loginTitle') });
  expect(router.state.location.pathname).toBe(ROUTES.login);
  expect(router.state.historyAction).toBe('REPLACE');
});

test('P-10: the invited user signs in with the new password; the invite is no longer pending', async () => {
  const { user, router } = await openForm();
  await fill(user, 'bagbag2026');
  await user.click(submitButton());
  await user.click(await screen.findByRole('link', { name: t('auth.submit') }));
  await user.type(await screen.findByLabelText(t('auth.email')), 'aysel@shoomla.az');
  await user.type(screen.getByLabelText(t('auth.password')), 'bagbag2026');
  await user.click(screen.getByRole('button', { name: t('auth.submit') }));
  await waitFor(() => expect(router.state.location.pathname).not.toBe(ROUTES.login));
  expect(Object.values(MODULE_PATHS)).toContain(router.state.location.pathname);
  expect(ACCOUNTS['u-aysel']?.invitePending).toBe(false);
});

/** Submits valid passwords on this link and checks the refused state, no refresh / logout, no redirect. */
async function refusedOn(token: string) {
  const sideCalls = recordRequests('POST', /\/auth\/(refresh|logout)$/);
  const { user, router } = await openForm(token);
  await fill(user, 'bagbag2026');
  await user.click(submitButton());
  await expectInvalidLink();
  expect(sideCalls).toHaveLength(0);
  expect(router.state.location.pathname).toBe(ROUTES.setPassword);
}

test('P-11 (Q476 a): a used link is refused with the one text', async () => {
  const first = await fetch(URL_RESET, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: INVITE, password: 'ilkparol1' }),
  });
  expect(first.status).toBe(200);
  await refusedOn(INVITE);
});

test('P-12: an expired link is refused the same way', async () => {
  await refusedOn('demo-expired');
});

test('P-13: an unknown link is refused the same way', async () => {
  await refusedOn('abc');
});

test('P-14: a refused link leaves an open session alone (no refresh, no logout, no redirect)', async () => {
  signInAs('sahib@shoomla.az');
  const before = useSessionStore.getState().accessToken;
  await refusedOn('abc');
  expect(useSessionStore.getState().accessToken).toBe(before);
});

test('P-15: the backend policy refusal shows under «Yeni parol»; values kept, button active again', async () => {
  const { user } = await openForm();
  // The mock's own policy: an «ə» is two bytes, 37 of them are 74 bytes.
  const long = 'ə'.repeat(37);
  await fill(user, long);
  await user.click(submitButton());
  await waitFor(() => expect(newField()).toHaveAccessibleDescription('Parol çox uzundur.'));
  expect(newField()).toHaveValue(long);
  expect(confirmField()).toHaveValue(long);
  expect(submitButton()).toBeEnabled();
  expect(screen.queryByRole('heading', { name: t('auth.setPassword.invalidTitle') })).toBeNull();

  // A stricter backend policy: every requirement gets its own text, in the order sent.
  server.use(
    http.post(URL_RESET, () =>
      apiError(422, 'VALIDATION', 'Password does not meet the policy', {
        details: {
          requirements: ['at least 12 characters', 'at least one letter', 'at least one digit'],
        },
      }),
    ),
  );
  await user.click(submitButton());
  await waitFor(() =>
    expect(newField()).toHaveAccessibleDescription(
      [
        t('auth.setPassword.ruleMin', { min: 12 }),
        t('auth.setPassword.ruleLetter'),
        t('auth.setPassword.ruleDigit'),
      ].join(' '),
    ),
  );
  expect(t('auth.setPassword.ruleMin', { min: 12 })).toBe('Ən azı 12 simvol olmalıdır.');
});

test('P-15: a 422 that names the password field, or an unknown requirement, gets the general text', async () => {
  server.use(
    http.post(
      URL_RESET,
      () =>
        apiError(422, 'VALIDATION', 'Validation failed', {
          details: [{ field: 'password', constraints: ['password must be a string'] }],
        }),
      { once: true },
    ),
    http.post(URL_RESET, () =>
      apiError(422, 'VALIDATION', 'Password does not meet the policy', {
        details: { requirements: ['not on the breached list'] },
      }),
    ),
  );
  const { user } = await openForm();
  await fill(user, 'bagbag2026');
  await user.click(submitButton());
  await waitFor(() =>
    expect(newField()).toHaveAccessibleDescription('Parol qəbul edilmədi — başqa parol yazın.'),
  );
  await user.click(submitButton());
  await waitFor(() => expect(submitButton()).toBeEnabled());
  expect(newField()).toHaveAccessibleDescription(t('auth.setPassword.rejected'));
});

test('P-16: 429 shows the rate-limit callout; values kept; a later submit is sent', async () => {
  server.use(http.post(URL_RESET, () => apiError(429, 'RATE_LIMITED', 'Too many'), { once: true }));
  const sent = recordRequests('POST', '/auth/reset-password');
  const { user } = await openForm();
  await fill(user, 'bagbag2026');
  await user.click(submitButton());
  expect(await screen.findByText(t('common.errors.rateLimited'))).toBeInTheDocument();
  expect(newField()).toHaveValue('bagbag2026');
  expect(confirmField()).toHaveValue('bagbag2026');
  await user.click(submitButton());
  await screen.findByRole('heading', { name: t('auth.setPassword.doneTitle') });
  expect(sent).toHaveLength(2);
});

test('P-17: a network failure shows its callout; the next submit succeeds', async () => {
  server.use(http.post(URL_RESET, () => HttpResponse.error(), { once: true }));
  const { user } = await openForm();
  await fill(user, 'bagbag2026');
  await user.click(submitButton());
  expect(await screen.findByText(t('common.errors.network'))).toBeInTheDocument();
  expect(newField()).toHaveValue('bagbag2026');
  await user.click(submitButton());
  await screen.findByRole('heading', { name: t('auth.setPassword.doneTitle') });
});

test('P-18: a 500 shows the generic callout; values kept', async () => {
  server.use(http.post(URL_RESET, () => apiError(500, 'INTERNAL', 'Boom')));
  const { user } = await openForm();
  await fill(user, 'bagbag2026');
  await user.click(submitButton());
  expect(await screen.findByText(t('common.errors.generic'))).toBeInTheDocument();
  expect(newField()).toHaveValue('bagbag2026');
  expect(confirmField()).toHaveValue('bagbag2026');
  expect(submitButton()).toBeEnabled();
});

test('P-19: «EN» switches every text; the token and the typed values stay', async () => {
  const { user, router } = await openForm();
  await fill(user, 'bagbag2026', 'bagbag20');
  try {
    await user.click(screen.getByRole('button', { name: t('shell.switchLanguage') }));
    await screen.findByRole('heading', { name: 'Set a new password' });
    expect(screen.getByLabelText('New password')).toHaveValue('bagbag2026');
    expect(screen.getByLabelText('Repeat the password')).toHaveValue('bagbag20');
    expect(screen.getByRole('button', { name: 'Set password' })).toBeInTheDocument();
    expect(router.state.location.search).toBe(`?token=${INVITE}`);
  } finally {
    useLanguageStore.setState({ language: 'az' });
    await i18n.changeLanguage('az');
  }
});

test('P-20: a signed-in visitor sees the page; after success «Daxil ol» goes on to the dashboard', async () => {
  signInAs('sahib@shoomla.az');
  const before = useSessionStore.getState().accessToken;
  const { user, router } = await openForm();
  expect(router.state.location.pathname).toBe(ROUTES.setPassword);
  await fill(user, 'bagbag2026');
  await user.click(submitButton());
  await user.click(await screen.findByRole('link', { name: t('auth.submit') }));
  await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.dashboard));
  expect(useSessionStore.getState().accessToken).toBe(before);
});

test('P-21: both inputs are new-password fields; the token goes out exactly as read from the URL', async () => {
  const bodies = recordBodies();
  const token = ' Ab+c/=Z ';
  const { user } = await openForm(token);
  for (const input of [newField(), confirmField()]) {
    expect(input).toHaveAttribute('type', 'password');
    expect(input).toHaveAttribute('autocomplete', 'new-password');
  }
  await fill(user, 'bagbag2026');
  await user.click(submitButton());
  await waitFor(() => expect(bodies).toHaveLength(1));
  expect(JSON.parse(bodies[0]?.body ?? '{}')).toEqual({ token, password: 'bagbag2026' });
});

describe('P-22: mock reset-password handler', () => {
  const post = (body: unknown) =>
    fetch(URL_RESET, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

  test('an undeclared body key is refused 422 (the contract guard)', async () => {
    const response = await post({ token: INVITE, password: 'bagbag2026', confirm: 'bagbag2026' });
    expect(response.status).toBe(422);
  });

  test('the policy before the token: short and over 72 bytes are 422 requirements; the link is not spent', async () => {
    const short = await post({ token: 'abc', password: 'abc1234' });
    expect(short.status).toBe(422);
    expect(await short.json()).toMatchObject({
      error: { code: 'VALIDATION', details: { requirements: ['at least 8 characters'] } },
    });
    const long = await post({ token: INVITE, password: 'ə'.repeat(37) });
    expect(await long.json()).toMatchObject({
      error: { details: { requirements: ['at most 72 bytes'] } },
    });
    expect((await post({ token: INVITE, password: 'bagbag2026' })).status).toBe(200);
  });

  test('unknown and expired links are 401 UNAUTHORIZED', async () => {
    for (const token of ['abc', 'demo-expired']) {
      const response = await post({ token, password: 'bagbag2026' });
      expect(response.status).toBe(401);
      expect(await response.json()).toMatchObject({
        error: { code: 'UNAUTHORIZED', message: 'The link is invalid or has expired' },
      });
    }
  });

  test('success: 200 {data: {passwordSet: true}, meta}; invite accepted; a second use is 401', async () => {
    const response = await post({ token: INVITE, password: 'bagbag2026' });
    expect(response.status).toBe(200);
    const body = z
      .object({
        data: z.object({ passwordSet: z.boolean() }),
        meta: z.object({ requestId: z.string() }),
      })
      .strict()
      .parse(await response.json());
    expect(body.data).toEqual({ passwordSet: true });
    expect(ACCOUNTS['u-aysel']?.invitePending).toBe(false);
    expect((await post({ token: INVITE, password: 'bagbag2026' })).status).toBe(401);
  });

  test('a reset revokes every session of that user and changes the password', async () => {
    const { accessToken } = issueSession('u-owner');
    expect((await post({ token: 'demo-reset-sahib', password: 'yeniparol9' })).status).toBe(200);
    expect(db.tokens.has(accessToken)).toBe(false);
    expect(refreshCookie.read()).toBeNull();
    const login = (password: string) =>
      fetch(`${env.apiBaseUrl}/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'sahib@shoomla.az', password }),
      });
    expect((await login(MOCK_PASSWORD)).status).toBe(401);
    expect((await login('yeniparol9')).status).toBe(200);
  });
});
