import { act, screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useSessionStore } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { useStockViewStore } from '@/features/materials/store/useStockViewStore';
import { ALL_FARMS } from '@/features/farm-scope';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

// S3 B10b (audit M-05, AN-176): the Texnika / Aqreqat cards open the «Reyestrə güzgü» machine list (inventory
// docs/inventory/drafts/materials-machine-mirror.md, map wiki/prototype/Materials Stock Logic.md §5, §6, P:2921-2938,
// P:11125-11133). Mock: Quba Bağı «Belarus MTZ-82» (Traktor, model Trl-45) and «Çiləyici» (implement, no model);
// Şamaxı Bağı «Belarus MTZ-892» only.
const t = i18n.t.bind(i18n);
const MIRROR_SUB =
  'Reyestrə güzgü — fiziki maşınlar anbar stoku kimi sayılmır (ikili uçotdan qaçış)';
const EMPTY = 'Bu bağda texnika/aqreqat qeydi yoxdur — Texnika bölməsindən əlavə edin.';

async function openStock(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
  // The stock is in (the foot note names the selected orchard's term, owner Q128).
  await screen.findByText(/^Yararsız kimi işarələnməyən material sistemdə mövcud görünür/);
  return view;
}
const card = (label: string) => screen.getByRole('button', { name: new RegExp(`^${label}`) });
const mirror = () => screen.findByRole('region', { name: /^(Texnika|Aqreqat)$/ });

test('I-1, I-4, I-5: Texnika on: the card is active, the stock blocks go, the mirror shows its header', async () => {
  const { user } = await openStock();
  await user.click(card('Texnika'));
  expect(card('Texnika')).toHaveAttribute('aria-pressed', 'true');
  const box = within(await mirror());
  expect(box.getByRole('heading', { name: 'Texnika' })).toBeVisible();
  // LT (owner 2026-12-20): the caption moved into the «i» (ltMaterialsText.test.tsx reads it).
  expect(box.queryByText(MIRROR_SUB)).toBeNull();
  expect(box.getByRole('button', { name: 'İzah' })).toBeVisible();
  expect(screen.queryByText(t('materials.stock.value'))).toBeNull();
  expect(screen.queryByRole('textbox', { name: t('materials.stock.searchLabel') })).toBeNull();
  expect(screen.queryByText(t('materials.stock.footNote', BASE_TERMS))).toBeNull();
  expect(
    screen.queryByRole('button', {
      name: new RegExp(`^${t('materials.stock.states.IN_STOCK.label')}`),
    }),
  ).toBeNull();
});

test('I-6 .. I-9: a row per machine of the kind: name, badge, «{type}[ · {model}] · {farm}», «Reyestrdə bax»', async () => {
  const { user } = await openStock();
  await user.click(card('Texnika'));
  const box = within(await mirror());
  // TX1 seed: Quba Bağı has «Belarus MTZ-82» and «MTZ-80», in the backend's name order.
  const rows = await box.findAllByRole('link');
  expect(rows).toHaveLength(2);
  expect(within(rows[0]!).getByText('Belarus MTZ-82')).toBeVisible();
  expect(within(rows[0]!).getByText('Özügedən')).toBeVisible();
  expect(await within(rows[0]!).findByText('Traktor · Trl-45 · Quba Bağı')).toBeVisible();
  expect(within(rows[0]!).getByText('Reyestrdə bax')).toBeVisible();
  await user.click(card('Aqreqat'));
  const implement = within(await screen.findByRole('region', { name: 'Aqreqat' }));
  expect(implement.getByText('Çiləyici · Quba Bağı')).toBeVisible();
  expect(implement.getByText('Aqreqat', { selector: 'span' })).toBeVisible();
});

test('I-2, I-3: the active card again → the stock back; Texnika then İnventar → İnventar', async () => {
  const { user } = await openStock();
  await user.click(card('Texnika'));
  await mirror();
  await user.click(card('Texnika'));
  expect(await screen.findByText(t('materials.stock.footNote', BASE_TERMS))).toBeVisible();
  expect(screen.queryByRole('region', { name: 'Texnika' })).toBeNull();
  await user.click(card('Texnika'));
  await mirror();
  await user.click(card(t('materials.stock.categories.INVENTORY.label')));
  expect(card(t('materials.stock.categories.INVENTORY.label'))).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(card('Texnika')).toHaveAttribute('aria-pressed', 'false');
  expect(screen.queryByRole('region', { name: 'Texnika' })).toBeNull();
});

test('I-1: a machine card clears the state card filter', async () => {
  const { user } = await openStock();
  const unusable = screen.getByRole('button', {
    name: new RegExp(`^${t('materials.stock.states.UNUSABLE.label')}`),
  });
  await user.click(unusable);
  expect(unusable).toHaveAttribute('aria-pressed', 'true');
  await user.click(card('Texnika'));
  await mirror();
  await user.click(card('Texnika'));
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  expect(
    screen.getByRole('button', {
      name: new RegExp(`^${t('materials.stock.states.UNUSABLE.label')}`),
    }),
  ).toHaveAttribute('aria-pressed', 'false');
});

test('I-10: a row opens the Texnika view', async () => {
  const { user } = await openStock();
  await user.click(card('Texnika'));
  const box = within(await mirror());
  await user.click(await box.findByRole('link', { name: /^Belarus MTZ-82/ }));
  // The Texnika page (TX1) has no title; it opens on «Özügedən».
  expect(await screen.findByRole('tab', { name: /^Özügedən/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('I-11: no machine of the kind → the empty text', async () => {
  useFarmScopeStore.setState({ selection: 'f2' });
  const { user } = await openStock();
  await user.click(card('Aqreqat'));
  const box = within(await screen.findByRole('region', { name: 'Aqreqat' }));
  expect(await box.findByText(EMPTY)).toBeVisible();
  expect(box.queryAllByRole('link')).toHaveLength(0);
});

test('I-12: «Bütün bağlar» lists the machines of every farm with their farm', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const { user } = await openStock();
  await user.click(card('Texnika'));
  const box = within(await mirror());
  expect(await box.findByText('Traktor · Trl-45 · Quba Bağı')).toBeVisible();
  expect(box.getByText('Traktor · Şamaxı Bağı')).toBeVisible();
});

test('I-13: a role without money sees the same rows', async () => {
  const { user } = await openStock('baxis@shoomla.az');
  await user.click(card('Texnika'));
  const box = within(await mirror());
  expect(await box.findByText('Traktor · Trl-45 · Quba Bağı')).toBeVisible();
});

test('TX1: the Operator (no MACHINERY read, BE 403 on /v1/machines) names the rows from /machines/options, no model', async () => {
  const { user } = await openStock('operator@shoomla.az');
  await user.click(card('Texnika'));
  const box = within(await mirror());
  expect(await box.findAllByText('Traktor · Quba Bağı')).toHaveLength(2);
});

test('I-15: the list read fails → an error with retry', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/machines`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 }),
    ),
  );
  const { user } = await openStock();
  await user.click(card('Texnika'));
  const box = within(await mirror());
  expect(await box.findByRole('button', { name: t('common.actions.retry') })).toBeVisible();
});

// ---- gate round 1 ----

test('G-1: a farm switch keeps the mirror and shows the new farm (P:8652: no filter reset)', async () => {
  const { user } = await openStock();
  await user.click(card('Texnika'));
  await mirror();
  act(() => useFarmScopeStore.getState().select('f2'));
  const box = within(await mirror());
  expect(await box.findByText('Traktor · Şamaxı Bağı')).toBeVisible();
  expect(card('Texnika')).toHaveAttribute('aria-pressed', 'true');
});

test('G-2: leaving the module and coming back keeps the mirror, the search too', async () => {
  const { user, router } = await openStock();
  await user.type(screen.getByRole('textbox', { name: t('materials.stock.searchLabel') }), 'Anker');
  act(() => useFarmScopeStore.getState().select('f2'));
  expect(
    await screen.findByRole('textbox', { name: t('materials.stock.searchLabel') }),
  ).toHaveValue('Anker');
  await user.click(card('Texnika'));
  await mirror();
  await act(() => router.navigate(MODULE_PATHS.finance));
  await act(() => router.navigate(MODULE_PATHS.materials));
  expect(await mirror()).toBeVisible();
  await user.click(card('Texnika'));
  expect(
    await screen.findByRole('textbox', { name: t('materials.stock.searchLabel') }),
  ).toHaveValue('Anker');
});

test('G-4: a row draws its focus ring inside the card (overflow hidden)', async () => {
  const { user } = await openStock();
  await user.click(card('Texnika'));
  const row = within(await mirror()).getByRole('link', { name: /^Belarus MTZ-82/ });
  expect(row).toHaveClass('focus-visible:-outline-offset-2');
});

test('gate R2 G-12: a sign-out clears the view for the next user (owner Q66 b reason, Q87)', async () => {
  const { user } = await openStock();
  await user.click(card('Texnika'));
  await mirror();
  act(() => useSessionStore.getState().endSession());
  expect(useStockViewStore.getState()).toMatchObject({ machine: null, category: null, search: '' });
});
