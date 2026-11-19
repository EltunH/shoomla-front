// Group AU, slice AU4 (audit AR-25, AR-26; inventory docs/inventory/drafts/auth-forgot-refusals-au4.md P-1 .. P-8,
// L-1 .. L-8, B-1 .. B-12): «Parolu unutmusunuz?» opens the forgot form with the login e-mail and gives it back on the
// way home (P:16739); a deactivated account gets its own text after a correct password only (owner OQ-7 a, P:16722),
// in the red box above the fields (Q429 a); every other refusal (unknown e-mail, wrong password, locked, invite not
// accepted, deactivated with a wrong password) keeps the one generic text, so the form never tells whether an e-mail
// exists (Q430 a). The backend's 403 `rule: '3.1-deactivated'` is AN-AU-2 in docs/API_NEEDS.md.
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useSessionStore } from '@/features/auth';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { refreshCookie } from '@/mocks/session';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

const t = i18n.t.bind(i18n);
type User = ReturnType<typeof renderApp>['user'];

async function signIn(user: User, email: string, password: string) {
  await user.type(await screen.findByLabelText(t('auth.email')), email);
  await user.type(screen.getByLabelText(t('auth.password')), password);
  await user.click(screen.getByRole('button', { name: t('auth.submit') }));
}

/** What the login screen shows after a refused sign-in: the box text and every other alert / error on the page. */
async function refusalOf(email: string, password: string) {
  const { user, router } = renderApp(ROUTES.login);
  await signIn(user, email, password);
  const texts = [t('auth.invalidCredentials'), t('auth.deactivated')];
  const box = await screen.findByText((content) => texts.includes(content));
  const shown = {
    text: box.textContent,
    path: router.state.location.pathname,
    fieldErrors: screen.queryAllByRole('alert').map((item) => item.textContent),
  };
  cleanup();
  return shown;
}

test('P-1 (B-1): «Parolu unutmusunuz?» opens the forgot form with the login e-mail', async () => {
  const { user } = renderApp(ROUTES.login);
  await user.type(await screen.findByLabelText(t('auth.email')), 'qa@shoomla.az');
  await user.click(screen.getByRole('link', { name: t('auth.forgotLink') }));
  await screen.findByRole('heading', { name: t('auth.forgotTitle') });
  expect(screen.getByLabelText(t('auth.email'))).toHaveValue('qa@shoomla.az');
});

test('P-2 (B-2): emptied, back to login, forgot again: refilled from the login e-mail', async () => {
  const { user } = renderApp(ROUTES.login);
  await user.type(await screen.findByLabelText(t('auth.email')), 'qa@shoomla.az');
  await user.click(screen.getByRole('link', { name: t('auth.forgotLink') }));
  await screen.findByRole('heading', { name: t('auth.forgotTitle') });
  await user.clear(screen.getByLabelText(t('auth.email')));
  await user.click(screen.getByRole('link', { name: t('auth.backToLogin') }));
  await screen.findByRole('heading', { name: t('auth.loginTitle') });
  expect(screen.getByLabelText(t('auth.email'))).toHaveValue('qa@shoomla.az');
  await user.click(screen.getByRole('link', { name: t('auth.forgotLink') }));
  await screen.findByRole('heading', { name: t('auth.forgotTitle') });
  expect(screen.getByLabelText(t('auth.email'))).toHaveValue('qa@shoomla.az');
});

test('P-1: an empty login e-mail opens an empty forgot form; a direct visit too', async () => {
  const { user } = renderApp(ROUTES.login);
  await user.click(await screen.findByRole('link', { name: t('auth.forgotLink') }));
  await screen.findByRole('heading', { name: t('auth.forgotTitle') });
  expect(screen.getByLabelText(t('auth.email'))).toHaveValue('');
  cleanup();
  renderApp(ROUTES.forgotPassword);
  await screen.findByRole('heading', { name: t('auth.forgotTitle') });
  expect(screen.getByLabelText(t('auth.email'))).toHaveValue('');
});

test('P-3 (Q428 a), P-8: «Yenidən göndər» sends again in place, one request per click; «Girişə qayıt» keeps the e-mail', async () => {
  const seen = recordRequests('POST', '/auth/forgot-password');
  const { user } = renderApp(ROUTES.login);
  await user.type(await screen.findByLabelText(t('auth.email')), 'qa@shoomla.az');
  await user.click(screen.getByRole('link', { name: t('auth.forgotLink') }));
  await user.click(await screen.findByRole('button', { name: t('auth.sendLink') }));
  await screen.findByRole('heading', { name: t('auth.sentTitle') });
  await user.click(screen.getByRole('button', { name: t('auth.resend') }));
  await waitFor(() => expect(seen).toHaveLength(2));
  expect(screen.getByRole('heading', { name: t('auth.sentTitle') })).toBeInTheDocument();
  await user.click(screen.getByRole('link', { name: t('auth.backToLogin') }));
  await screen.findByRole('heading', { name: t('auth.loginTitle') });
  expect(screen.getByLabelText(t('auth.email'))).toHaveValue('qa@shoomla.az');
});

test('L-3 (OQ-7 a, Q429 a): a deactivated account with the right password gets its own text in the red box', async () => {
  const shown = await refusalOf('sebuhi@shoomla.az', MOCK_PASSWORD);
  expect(shown.text).toBe('Bu hesab deaktiv edilib — giriş bağlıdır. Sahiblə əlaqə saxlayın.');
  expect(shown.path).toBe(ROUTES.login);
});

test('L-1, L-2, L-5 .. L-7 (Q430 a): every other refusal is the same generic text; nothing tells the e-mail exists', async () => {
  const cases = [
    ['unknown e-mail', 'yox@shoomla.az', MOCK_PASSWORD],
    ['unknown e-mail, wrong password', 'yox@shoomla.az', 'yanlis-parol'],
    ['existing e-mail, wrong password', 'sahib@shoomla.az', 'yanlis-parol'],
    ['deactivated, wrong password', 'sebuhi@shoomla.az', 'yanlis-parol'],
    ['locked, right password', 'elsen@shoomla.az', MOCK_PASSWORD],
    ['locked, wrong password', 'elsen@shoomla.az', 'yanlis-parol'],
    ['invite not accepted', 'aysel@shoomla.az', MOCK_PASSWORD],
  ] as const;
  const results = [];
  for (const [label, email, password] of cases) {
    const { text, path, fieldErrors } = await refusalOf(email, password);
    results.push({ label, text, path, fieldErrors });
  }
  // One shape for all: the same text, the login page, no other message.
  expect(results).toEqual(
    cases.map(([label]) => ({
      label,
      text: t('auth.invalidCredentials'),
      path: ROUTES.login,
      fieldErrors: [],
    })),
  );
});

test('L-1: the demo logins still sign in (e2e uses them)', async () => {
  for (const email of [
    'sahib@shoomla.az',
    'muhasib@shoomla.az',
    'menecer@shoomla.az',
    'aqronom@shoomla.az',
    'operator@shoomla.az',
    'baxis@shoomla.az',
    'yeni@shoomla.az',
    'sezon@shoomla.az',
    'sezonbaxis@shoomla.az',
    'teskilat@shoomla.az',
    'bos@shoomla.az',
  ]) {
    const { user, router } = renderApp(ROUTES.login);
    await signIn(user, email, MOCK_PASSWORD);
    await waitFor(() => expect(router.state.location.pathname).not.toBe(ROUTES.login));
    expect(Object.values(MODULE_PATHS)).toContain(router.state.location.pathname);
    cleanup();
    // Signed out again for the next account (the setup does this after each test).
    useSessionStore.getState().endSession();
    configureApiAuth(null);
    refreshCookie.clear();
  }
});

test('B-11: a failed request keeps its own error text in the box', async () => {
  server.use(http.post(`${env.apiBaseUrl}/v1/auth/login`, () => HttpResponse.error()));
  const { user } = renderApp(ROUTES.login);
  await signIn(user, 'sahib@shoomla.az', MOCK_PASSWORD);
  expect(await screen.findByText(t('common.errors.network'))).toBeInTheDocument();
  expect(screen.queryByText(t('auth.invalidCredentials'))).not.toBeInTheDocument();
  expect(within(document.body).queryByText(t('auth.deactivated'))).not.toBeInTheDocument();
});
