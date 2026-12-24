import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { useSortFinderStore } from '@/features/land/store/useSortFinderStore';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 B14d «LND-27» (docs/inventory/drafts/land-aqronom-reads.md): Aqronom reads the whole land module, view only,
// as the Viewer (owner answer LND-27, docs/OWNER_QUESTIONS_2026-11-03.md:438; prototype qa-aqronom = qa-baxis).
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const AQRONOM = 'aqronom@shoomla.az';
const findTable = () => screen.findByRole('table');
const heading = (name: RegExp) => screen.findByRole('heading', { name });
const open = (path: string, login = AQRONOM, selection = 'f1') => {
  useFarmScopeStore.setState({ selection });
  signInAs(login);
  return renderApp(path);
};
const varietiesOf = async () => {
  const label = await screen.findByText(t('land.detail.varieties'), { selector: 'dt' });
  await waitFor(() => expect(label.nextElementSibling).toHaveTextContent('Golden, Fuji, Rozblov'));
  return label;
};

test('B-1: Aqronom gets the banner, the KPI row, the orchard summary, the group totals and the lakes card', async () => {
  open(MODULE_PATHS.orchards);
  expect(await screen.findByText('Mülkiyyət 48% · İcarə 52%')).toBeInTheDocument();
  expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
  const table = await findTable();
  expect(await within(table).findByText('4 kvartal · 11,1 ha · 15 446 ağac')).toBeInTheDocument();
  expect(within(table).getByText('3 kvartal · 9,7 ha · 14 526 ağac')).toBeInTheDocument();
  expect(await screen.findByText(t('land.lakes.title'))).toBeInTheDocument();
  expect(screen.getByRole('link', { name: t('land.lakes.link') })).toBeInTheDocument();
});

test('B-2: a ledger row is a link with the caret and the «Aç» header; Enter opens the detail', async () => {
  const { user, router } = open(MODULE_PATHS.orchards);
  const table = await findTable();
  const [link] = await within(table).findAllByRole('link', { name: '1-ci kvartal' });
  if (!link) throw new Error('no link');
  expect(table.querySelectorAll('[role="columnheader"]')[7]).toHaveTextContent('Aç');
  const row = link.closest('[role="row"]');
  if (!(row instanceof HTMLElement)) throw new Error('no row');
  expect(within(row).getAllByRole('cell')[7]?.querySelector('svg')).not.toBeNull();
  link.focus();
  await user.keyboard('{Enter}');
  expect(await heading(/1-ci kvartal · Alma/)).toBeInTheDocument();
  expect(router.state.location.pathname).toBe(ROUTES.parcel('f1k1'));
});

test('B-3, B-4, B-12: the detail opens by URL with the banner, breadcrumb, «Sortlar», water source and history', async () => {
  const { router } = open(ROUTES.parcel('f1k1'));
  expect(await heading(/1-ci kvartal · Alma/)).toBeInTheDocument();
  expect(router.state.location.pathname).toBe(ROUTES.parcel('f1k1'));
  expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
  const crumb = screen.getByRole('navigation', { name: t('land.detail.breadcrumb') });
  expect(within(crumb).getByRole('link', { name: 'Quba Bağı' })).toBeInTheDocument();
  expect(within(crumb).getByRole('link', { name: 'Alma bağı' })).toBeInTheDocument();
  await varietiesOf();
  expect((await screen.findAllByText(/Göl №1/)).length).toBeGreaterThan(0);
  expect(await screen.findByText(t('land.lakes.title'))).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

// FX2 (backend cdf4568, C 2.1): tenure money is the finance read's; the Aqronom has none, so no fee and no schedule.
test('B-5: a lease kvartal shows the lease terms without the fee and the annual amount', async () => {
  open(ROUTES.parcel('f1k2'));
  expect(await heading(/2-ci kvartal/)).toBeInTheDocument();
  expect(await screen.findByText(/^müqavilə: 1 Mart 2021 → 1 Mart 2031$/)).toBeInTheDocument();
  expect(screen.queryByText(/₼\/ha\/il|illik ≈/)).not.toBeInTheDocument();
  // The landowner's name, as the Viewer reads it (live: no failed request for Aqronom).
  expect(await screen.findByText('İcarə — Quba Bələdiyyəsi')).toBeInTheDocument();
});

test('B-6: no write button on the list or the detail', async () => {
  open(ROUTES.parcel('f1k1'));
  await heading(/1-ci kvartal · Alma/);
  await varietiesOf();
  for (const key of [
    'land.detail.addPlanting',
    'land.detail.edit',
    'land.detail.delete',
    'land.detail.archive',
  ] as const)
    expect(screen.queryByRole('button', { name: t(key) })).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: t('land.add', { term: 'Kvartal' }) }),
  ).not.toBeInTheDocument();
});

test('B-7: the archive section lists an archived kvartal, without «Geri qaytar»', async () => {
  db.parcels.find((parcel) => parcel.id === 'f1k3')!.status = 'ARCHIVED';
  const { user } = open(MODULE_PATHS.orchards);
  const summary = await screen.findByText(t('land.archived.title', { count: 1, term: 'kvartal' }), {
    exact: false,
  });
  await user.click(summary);
  const details = summary.closest('details');
  if (!details) throw new Error('no archive');
  expect(within(details).getByText(/3-cü kvartal/)).toBeVisible();
  expect(
    screen.queryByRole('button', { name: t('land.archived.restore') }),
  ).not.toBeInTheDocument();
});

test('B-8: a sort finder hit is a link to the kvartal detail', async () => {
  useSortFinderStore.setState({ open: true, variety: 'Fuji' });
  const { user } = open(MODULE_PATHS.orchards);
  const hit = await screen.findByRole('link', { name: /Alma bağı · 1-ci kvartal/ });
  await user.click(hit);
  expect(await heading(/1-ci kvartal · Alma/)).toBeInTheDocument();
});

test('B-9: on a phone the cards are links with the caret', async () => {
  // jsdom draws both layouts (CSS picks one); the phone card is the link inside a list item.
  open(MODULE_PATHS.orchards);
  await findTable();
  const cards = (await screen.findAllByRole('link', { name: /1-ci kvartal/ })).filter((link) =>
    link.parentElement?.matches('li'),
  );
  expect(cards).toHaveLength(2);
  for (const card of cards) expect(card.querySelector('svg')).not.toBeNull();
});

test('B-10: under «Bütün bağlar» the KPI row, the orchard summaries and the links are there', async () => {
  open(MODULE_PATHS.orchards, AQRONOM, 'all');
  const table = await findTable();
  expect(await within(table).findByText('4 kvartal · 11,1 ha · 15 446 ağac')).toBeInTheDocument();
  expect(await screen.findByText(t('land.kpi.tenure'))).toBeInTheDocument();
  expect(within(table).getAllByRole('link', { name: '1-ci parsel' }).length).toBeGreaterThan(0);
});

test('B-12: Mühasib sees «Sortlar» on the detail', async () => {
  open(ROUTES.parcel('f1k1'), 'muhasib@shoomla.az');
  await heading(/1-ci kvartal · Alma/);
  await varietiesOf();
});

test('B-13: a failed parcel read shows the error with retry, no redirect', async () => {
  let isDown = true;
  server.use(
    http.get(`${v1}/parcels/:id`, () =>
      isDown
        ? HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 503 })
        : undefined,
    ),
  );
  const { user, router } = open(ROUTES.parcel('f1k1'));
  const retry = await screen.findByRole(
    'button',
    { name: t('common.actions.retry') },
    { timeout: 4000 },
  );
  expect(router.state.location.pathname).toBe(ROUTES.parcel('f1k1'));
  isDown = false;
  await user.click(retry);
  expect(await heading(/1-ci kvartal · Alma/)).toBeInTheDocument();
});

test('B-14: Operator is sent away from the land detail', async () => {
  const { router } = open(ROUTES.parcel('f1k1'), 'operator@shoomla.az');
  await waitFor(() => expect(router.state.location.pathname).not.toMatch(/^\/orchards/));
});

test('B-16: the mock answers Aqronom’s land reads and refuses its writes', async () => {
  const user = USERS.find((item) => item.email === AQRONOM);
  if (!user) throw new Error('no aqronom');
  const { accessToken } = issueSession(user.id);
  const headers = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' };
  for (const path of [
    '/farms/f1',
    '/farms/rollup',
    '/parcels/f1k1?farmId=f1',
    '/parcels/f1k1/rows?farmId=f1',
    '/parcels/f1k1/timeline?farmId=f1&group=ALL',
    '/parcels/f1k1/tenure?farmId=f1',
    '/lakes?farmId=f1',
    '/plantings?farmId=f1',
    '/varieties?farmId=f1',
  ])
    expect((await fetch(`${v1}${path}`, { headers })).status, path).toBe(200);
  // FX2: the lease schedule is money only, refused without the finance read (BE tenure.service.ts:61-63).
  expect((await fetch(`${v1}/parcels/f1k2/lease-schedule?farmId=f1`, { headers })).status).toBe(
    403,
  );
  // The parcel writes take their farm in the body (BW8e3, drift #11 and #16 gone): still the Aqronom's 403.
  const farmBody = JSON.stringify({ farmId: 'f1' });
  expect((await fetch(`${v1}/parcels`, { method: 'POST', headers, body: farmBody })).status).toBe(
    403,
  );
  expect(
    (await fetch(`${v1}/parcels/f1k1`, { method: 'PATCH', headers, body: farmBody })).status,
  ).toBe(403);
  // The tenure write takes its farm in the body (BW8e2, drift #14 gone): still the Aqronom's 403.
  expect(
    (
      await fetch(`${v1}/parcels/f1k1/tenure`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ farmId: 'f1', tenure: 'OWNED' }),
      })
    ).status,
  ).toBe(403);
  // The party registry is not the Aqronom's; the tenure card names its landowner itself (`ownerName`, BW8e2).
  for (const type of ['CUSTOMER', 'LANDOWNER'])
    expect((await fetch(`${v1}/parties?farmId=f1&type=${type}`, { headers })).status).toBe(403);
});
