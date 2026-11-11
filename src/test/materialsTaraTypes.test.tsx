import { act, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

// S3 B11a (audit M-02, AN-90, owner Q49 a): the Tara tab frame and the «Tara növləri» table (inventory
// docs/inventory/drafts/materials-tara-types.md, map wiki/prototype/Materials Tara Logic.md §1-§6, §9). Mock seed (Quba
// Bağı): «Plastik yeşik» 48 in the orchard + 30 at «Bakı Marketləri ASC», 3 ₼; «Taxta palet» 11 + 8, 15 ₼; «Bim» 635,
// 1 ₼; «Köhnə səbət» off, no price, no receipts. Şamaxı Bağı: «Plastik yeşik», «Bim». Test Bağı (yeni@): no type.
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/[  ]/g, ' ');
const INTRO =
  'Hərəkət yalnız qəbzlə («Yeni tara qəbzi» — yuxarı sağda) — düzəliş əks qəbzdir; sayımda cəmi yazırsınız, fərqi sistem tapır.';
const ALL_FARMS_TOAST =
  'Əvvəl bağ seçin — tara növləri bağa məxsusdur («Bütün bağlar» yalnız baxışdır).';

async function openTara(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote'));
  await view.user.click(screen.getByRole('button', { name: 'Tara' }));
  await screen.findByText(INTRO);
  return view;
}
const typesCard = async () =>
  within((await screen.findByRole('heading', { name: /^Tara növləri/ })).closest('section')!);
const rowText = (row: HTMLElement) => plain(row.textContent);

test('I-1, I-6, I-11, I-13, I-14: the Tara tab and its types with the backend counts', async () => {
  await openTara();
  expect(screen.getByRole('button', { name: 'Tara' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Anbar' })).toHaveAttribute('aria-pressed', 'false');
  expect(screen.queryByText(t('materials.stock.footNote'))).toBeNull();
  const card = await typesCard();
  expect(plain(card.getByRole('heading', { name: /^Tara növləri/ }).textContent)).toBe(
    'Tara növləri · Quba Bağı',
  );
  expect(
    card.getByText('Hər bağın öz növü və qiyməti — qiymət itki/maya hesabına gedir'),
  ).toBeVisible();
  expect(card.getByText('AD')).toBeVisible();
  const rows = await card.findAllByRole('listitem');
  expect(rows.map(rowText)).toEqual([
    expect.stringMatching(/^Plastik yeşik.*78 ədəd.*bağda 48 · kənarda 30.*3 ₼/),
    expect.stringMatching(/^Taxta palet.*19 ədəd.*bağda 11 · kənarda 8.*15 ₼/),
    expect.stringMatching(/^Bim.*635 ədəd.*bağda 635 · kənarda 0.*1 ₼/),
    expect.stringMatching(/^Köhnə səbət.*0 ədəd.*bağda 0 · kənarda 0.*—/),
  ]);
  expect(rows[3]).toHaveClass('opacity-55');
});

test('I-2: the Tara tab survives a farm switch and a module round trip', async () => {
  const { router } = await openTara();
  act(() => useFarmScopeStore.getState().select('f2'));
  expect(
    plain((await screen.findByRole('heading', { name: /^Tara növləri · Şamaxı/ })).textContent),
  ).toBe('Tara növləri · Şamaxı Bağı');
  await act(() => router.navigate(MODULE_PATHS.finance));
  await act(() => router.navigate(MODULE_PATHS.materials));
  expect(await screen.findByText(INTRO)).toBeVisible();
});

test('I-7, I-12: no type, no balance → the empty card and «Növ yoxdur»', async () => {
  await openTara('yeni@shoomla.az');
  expect(await screen.findByText('Hələ tara balansı yoxdur')).toBeVisible();
  expect(
    screen.getByText(
      'Əvvəl «+ Tara növü» ilə növləri reyestrdən əlavə edin (bim, yeşik, palet…), sonra «Yeni qəbz» → Alış ilə başlanğıc sayı yazın.',
    ),
  ).toBeVisible();
  const card = await typesCard();
  expect(
    await card.findByText('Növ yoxdur — «+ Tara növü» ilə əlavə edin (məs. bim, yeşik, palet).'),
  ).toBeVisible();
  expect(card.getByText('AD')).toBeVisible();
});

test('I-16: the toggle flips the type with one request and its toast', async () => {
  const sent = recordRequests('PATCH', '/tara/types/');
  const { user } = await openTara();
  const card = await typesCard();
  const bim = (await card.findAllByRole('listitem')).find((row) => rowText(row).startsWith('Bim'))!;
  const release = holdRequests('patch', '/v1/tara/types/:id');
  await slowDoubleClick(within(bim).getByRole('button', { name: 'Aktiv' }));
  expect(within(bim).getByRole('button', { name: 'Aktiv' })).toBeDisabled();
  release();
  expect(await screen.findByText('Bim deaktiv edildi')).toBeVisible();
  expect(sent).toHaveLength(1);
  await waitFor(() => expect(within(bim).getByRole('button', { name: 'Deaktiv' })).toBeVisible());
  expect(bim).toHaveClass('opacity-55');
  await user.click(within(bim).getByRole('button', { name: 'Deaktiv' }));
  expect(await screen.findByText('Bim aktivləşdi')).toBeVisible();
});

test('I-14, I-17: «Bütün bağlar» names each type with its farm; the toggle asks for a farm and writes nothing', async () => {
  const sent = recordRequests('PATCH', '/tara/types/');
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const { user } = await openTara();
  const card = await typesCard();
  expect(plain(card.getByRole('heading', { name: /^Tara növləri/ }).textContent)).toBe(
    'Tara növləri · bütün bağlar',
  );
  const rows = await card.findAllByRole('listitem');
  expect(rows.map(rowText)).toContainEqual(expect.stringMatching(/^Plastik yeşik · Quba Bağı/));
  expect(rows.map(rowText)).toContainEqual(expect.stringMatching(/^Plastik yeşik · Şamaxı Bağı/));
  await user.click(within(rows[0]!).getByRole('button', { name: 'Aktiv' }));
  expect(await screen.findByText(ALL_FARMS_TOAST)).toBeVisible();
  expect(sent).toHaveLength(0);
});

test('I-19, I-20, I-3, I-5: a reader sees no write control and, without money, no price', async () => {
  await openTara('operator@shoomla.az');
  const card = await typesCard();
  const box = (await card.findAllByRole('listitem')).find((row) =>
    rowText(row).startsWith('Plastik'),
  )!;
  expect(within(box).queryByRole('button')).toBeNull();
  expect(within(box).getByText('Aktiv')).toBeVisible();
  expect(rowText(box)).not.toMatch(/₼/);
  expect(screen.queryByRole('button', { name: 'Yeni tara qəbzi' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Tara növü' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Sayım' })).toBeNull();
});

test('I-3, I-5: a writer gets «Yeni tara qəbzi» (not «Alış»), «Sayım» and «Tara növü» on Tara', async () => {
  await openTara();
  expect(screen.getByRole('button', { name: 'Yeni tara qəbzi' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: t('materials.purchase') })).toBeNull();
  expect(screen.getByRole('button', { name: 'Sayım' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Tara növü' })).toBeInTheDocument();
});

test('I-22: a failed types read shows an error with retry', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/tara/types`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 }),
    ),
  );
  await openTara();
  expect(await screen.findByRole('button', { name: t('common.actions.retry') })).toBeVisible();
});

// ---- gate round 1 ----

test('G-1: the later blocks show «Tezliklə» with their heads (AN-90)', async () => {
  await openTara();
  for (const name of ['Bağlararası köçürmə', 'Balans — kimdə nə var', 'Qəbz jurnalı']) {
    const block = within(screen.getByRole('heading', { name }).closest('section')!);
    expect(block.getByText(t('common.soon'), { selector: 'span:not(.sr-only)' })).toBeVisible();
  }
  const card = await typesCard();
  const bim = (await card.findAllByRole('listitem')).find((row) => rowText(row).startsWith('Bim'))!;
  expect(within(bim).getByText('Bim').closest('[title]')).toHaveAttribute(
    'title',
    t('common.soon'),
  );
});

test('G-2: a type row keeps the 20px spacer of the column header (P:3093)', async () => {
  await openTara();
  const card = await typesCard();
  const row = (await card.findAllByRole('listitem'))[0]!;
  expect(row.querySelector(':scope > .w-5')).not.toBeNull();
});

test('G-3: a failed summary read shows an error with retry', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/tara/summary`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 }),
    ),
  );
  await openTara();
  expect(await screen.findByRole('button', { name: t('common.actions.retry') })).toBeVisible();
});

test('G-6: «Bütün bağlar» on Tara shows no «Alış» notice', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  await openTara();
  await typesCard();
  expect(screen.queryByText(t('materials.allFarmsNotice'))).toBeNull();
});

test('G-8: a price of 0 reads «—» (P:11487)', async () => {
  db.taraTypes = db.taraTypes.map((type) =>
    type.id === 'tt-f1-bim' ? { ...type, price: 0 } : type,
  );
  await openTara();
  const card = await typesCard();
  const bim = (await card.findAllByRole('listitem')).find((row) => rowText(row).startsWith('Bim'))!;
  expect(rowText(bim)).toMatch(/—/);
  expect(rowText(bim)).not.toMatch(/₼/);
});
