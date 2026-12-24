import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { env } from '@/shared/config/env';
import { server } from './server';
import { restoreSession, useSessionStore } from '@/features/auth';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests, slowDoubleClick } from './requests';

const t = i18n.t.bind(i18n);

async function fillLogin(
  user: ReturnType<typeof renderApp>['user'],
  email: string,
  password: string,
) {
  await user.type(await screen.findByLabelText(t('auth.email')), email);
  await user.type(screen.getByLabelText(t('auth.password')), password);
  await user.click(screen.getByRole('button', { name: t('auth.submit') }));
}

test('an unauthenticated visit is sent to the login page', async () => {
  const { router } = renderApp(MODULE_PATHS.finance);
  expect(await screen.findByRole('heading', { name: t('auth.loginTitle') })).toBeInTheDocument();
  expect(router.state.location.pathname).toBe(ROUTES.login);
});

test('after sign-in the user comes back to the full address, query included', async () => {
  const { user, router } = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await screen.findByRole('heading', { name: t('auth.loginTitle') });
  await fillLogin(user, 'sahib@shoomla.az', MOCK_PASSWORD);
  await screen.findByRole('heading', { name: t('shell.nav.finance') });
  expect(router.state.location.search).toBe('?tab=cash');
});

test('wrong credentials show one generic error banner', async () => {
  const { user } = renderApp(ROUTES.login);
  await fillLogin(user, 'sahib@shoomla.az', 'wrong-password');
  expect(await screen.findByText(t('auth.invalidCredentials'))).toBeInTheDocument();
});

test('the owner lands on the dashboard after login', async () => {
  const { user, router } = renderApp(ROUTES.login);
  await fillLogin(user, 'sahib@shoomla.az', MOCK_PASSWORD);
  expect(
    await screen.findByRole('heading', { name: t('shell.nav.dashboard') }),
  ).toBeInTheDocument();
  expect(router.state.location.pathname).toBe(MODULE_PATHS.dashboard);
});

test('an operator lands on field work, their first visible module', async () => {
  const { user, router } = renderApp(ROUTES.login);
  await fillLogin(user, 'operator@shoomla.az', MOCK_PASSWORD);
  expect(
    await screen.findByRole('heading', { name: t('shell.nav.fieldWork') }),
  ).toBeInTheDocument();
  expect(router.state.location.pathname).toBe(MODULE_PATHS.fieldWork);
});

test('the nav shows only the modules the role may see', async () => {
  signInAs('operator@shoomla.az');
  renderApp(MODULE_PATHS.fieldWork);
  const nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
  expect(within(nav).getByRole('link', { name: t('shell.nav.fieldWork') })).toBeInTheDocument();
  expect(within(nav).queryByRole('link', { name: t('shell.nav.finance') })).not.toBeInTheDocument();
  expect(
    within(nav).queryByRole('link', { name: t('shell.nav.registry') }),
  ).not.toBeInTheDocument();
});

test('a module outside the role is redirected to the landing module', async () => {
  signInAs('operator@shoomla.az');
  const { router } = renderApp(MODULE_PATHS.finance);
  expect(
    await screen.findByRole('heading', { name: t('shell.nav.fieldWork') }),
  ).toBeInTheDocument();
  expect(router.state.location.pathname).toBe(MODULE_PATHS.fieldWork);
});

/** What a page reload does: everything in memory is gone, only the (mock) httpOnly refresh cookie survives. */
function simulateReload() {
  cleanup();
  useSessionStore.getState().endSession();
}

// BS6 (docs/backend/sync-2026-12/bs6-security.md F-1): a link such as `https://app//host/finance` was kept as the way back;
// the router refuses `//host/...` as an external address, so the person stayed on the sign-in page.
test('a link that starts with // does not block the sign-in', async () => {
  const { user, router } = renderApp('//evil.example/finance');
  await fillLogin(user, 'sahib@shoomla.az', MOCK_PASSWORD);
  await waitFor(() => expect(router.state.location.pathname).toBe('/evil.example/finance'));
});

test('a reload restores the session from the refresh cookie', async () => {
  const { user } = renderApp(ROUTES.login);
  await fillLogin(user, 'sahib@shoomla.az', MOCK_PASSWORD);
  await screen.findByRole('heading', { name: t('shell.nav.dashboard') });

  simulateReload();
  expect(await restoreSession()).toBe(true);
  renderApp(MODULE_PATHS.finance);
  expect(await screen.findByRole('heading', { name: t('shell.nav.finance') })).toBeInTheDocument();
});

test('after logout a reload does not bring the session back', async () => {
  const { user, router } = renderApp(ROUTES.login);
  await fillLogin(user, 'sahib@shoomla.az', MOCK_PASSWORD);
  await user.click(await screen.findByRole('button', { name: t('auth.logout') }));
  await screen.findByRole('heading', { name: t('auth.loginTitle') });
  expect(router.state.location.pathname).toBe(ROUTES.login);

  simulateReload();
  expect(await restoreSession()).toBe(false);
});

// MX-6 (docs/inventory/drafts/mx-mutate-remount.md): the logout ends the session before «Çıxış» settles, the guard
// unmounts the shell and sends to the login page with the page it left; the next user still lands on their own start.
test('MX-6: after logout from Maliyyə the next sign-in lands on its own start page, not Maliyyə', async () => {
  signInAs('sahib@shoomla.az');
  const { user, router } = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await screen.findByRole('heading', { name: t('shell.nav.finance') });
  await user.click(screen.getAllByRole('button', { name: t('auth.logout') })[0]!);
  await screen.findByRole('heading', { name: t('auth.loginTitle') });
  // Without the fix the guard's `{ from: '/finance?tab=cash' }` stays and the Aqronom lands on /finance?tab=cash.
  await waitFor(() => expect(router.state.location.state).toBeNull());
  await fillLogin(user, 'aqronom@shoomla.az', MOCK_PASSWORD);
  await waitFor(() => expect(router.state.location.pathname).not.toBe(ROUTES.login));
  expect(router.state.location.pathname).not.toBe(MODULE_PATHS.finance);
});

test('a failed logout request still prevents the session from coming back on reload', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/auth/logout`, () => new HttpResponse(null, { status: 503 })),
  );
  const { user } = renderApp(ROUTES.login);
  await fillLogin(user, 'sahib@shoomla.az', MOCK_PASSWORD);
  await user.click(await screen.findByRole('button', { name: t('auth.logout') }));
  await screen.findByRole('heading', { name: t('auth.loginTitle') });

  simulateReload();
  expect(await restoreSession()).toBe(false);
});

// S4 (owner rule 2026-11-09): one request per click on a busy machine, a spinner while it runs.
describe('S4 request buttons', () => {
  test('RB-1: «Daxil ol» sends one login, busy while it runs', async () => {
    const logins = recordRequests('POST', '/login');
    const { user } = renderApp(ROUTES.login);
    await user.type(await screen.findByLabelText(t('auth.email')), 'sahib@shoomla.az');
    await user.type(screen.getByLabelText(t('auth.password')), MOCK_PASSWORD);
    const submit = screen.getByRole('button', { name: t('auth.submit') });
    const release = holdRequests('post', '/v1/auth/login');
    await slowDoubleClick(submit);
    expect(submit).toHaveAttribute('aria-busy', 'true');
    release();
    await screen.findByRole('heading', { name: t('shell.nav.dashboard') });
    expect(logins).toHaveLength(1);
  });

  test('RB-1: after a refused login the button is usable again', async () => {
    const { user } = renderApp(ROUTES.login);
    await fillLogin(user, 'sahib@shoomla.az', 'wrong-password');
    await screen.findByText(t('auth.invalidCredentials'));
    const submit = screen.getByRole('button', { name: t('auth.submit') });
    expect(submit).toBeEnabled();
    expect(submit).not.toHaveAttribute('aria-busy');
  });

  test('RB-2, RB-3: «Bərpa linki göndər» and «Yenidən göndər» each send once', async () => {
    const sends = recordRequests('POST', '/forgot-password');
    const { user } = renderApp(ROUTES.forgotPassword);
    await user.type(await screen.findByLabelText(t('auth.email')), 'sahib@shoomla.az');
    const send = screen.getByRole('button', { name: t('auth.sendLink') });
    await slowDoubleClick(send);
    expect(send).toHaveAttribute('aria-busy', 'true');
    await screen.findByRole('heading', { name: t('auth.sentTitle') });
    expect(sends).toHaveLength(1);

    // The mock answers 204 at once; hold it so the busy state can be seen.
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      http.post(`${env.apiBaseUrl}/v1/auth/forgot-password`, async () => {
        await held;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const resend = screen.getByRole('button', { name: t('auth.resend') });
    await slowDoubleClick(resend);
    expect(resend).toHaveAttribute('aria-busy', 'true');
    expect(resend).toBeDisabled();
    release();
    await waitFor(() => expect(resend).toBeEnabled());
    expect(sends).toHaveLength(2);
  });

  test('RB-4: «Çıxış» sends one logout, busy while it runs', async () => {
    const logouts = recordRequests('POST', '/logout');
    signInAs('sahib@shoomla.az');
    renderApp(MODULE_PATHS.dashboard);
    await screen.findByRole('heading', { name: t('shell.nav.dashboard') });
    const logout = screen.getAllByRole('button', { name: t('auth.logout') })[0]!;
    const release = holdRequests('post', '/v1/auth/logout');
    await slowDoubleClick(logout);
    expect(logout).toHaveAttribute('aria-busy', 'true');
    release();
    await screen.findByRole('heading', { name: t('auth.loginTitle') });
    expect(logouts).toHaveLength(1);
  });
});
