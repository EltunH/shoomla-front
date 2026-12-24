import { act, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { env } from '@/shared/config/env';
import { formatDate } from '@/shared/lib/format';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 B11b (audit M-02, AN-90): «Balans — kimdə nə var», the location detail and «{type} — harada nə qədər» (inventory
// docs/inventory/drafts/materials-tara-balance.md, maps wiki/prototype/Materials Tara Logic.md §8, Materials Tara Modals
// Logic.md §1-§2). Mock seed (Quba Bağı): the orchard 43 yeşik + 11 palet + 630 bim; «Bakı Marketləri ASC» 35 yeşik in two
// batches (05.08.2026 and today), open deposit 90 ₼; «Fermer Kooperativi» 8 palet (12.08.2026); «Aaf Meyvə MMC» 5 bim in
// five batches 20, 16, 12, 8 and 4 days ago.
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/[  ]/g, ' ');
// LT (owner 2026-12-20): the tara intro moved into the journal «i»; its title marks the view.
const TARA_JOURNAL = 'Qəbz jurnalı';
const daysSince = (iso: string) =>
  Math.round((Date.parse(`${todayIso()}T00:00:00`) - Date.parse(`${iso}T00:00:00`)) / 86_400_000);

async function openTara(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(/^Yararsız kimi işarələnməyən material sistemdə mövcud görünür/);
  await view.user.click(screen.getByRole('button', { name: 'Tara' }));
  await screen.findByRole('heading', { name: TARA_JOURNAL });
  return view;
}
const balance = async () =>
  within(
    (await screen.findByRole('heading', { name: 'Balans — kimdə nə var' })).closest('section')!,
  );
const placeRows = async () => {
  const card = await balance();
  return card.getAllByRole('listitem');
};
const text = (element: HTMLElement) => plain(element.textContent);

test('I-1 .. I-3, I-7 .. I-9: the block, its sums, rows in order with tags, ages and the deposit', async () => {
  await openTara();
  const card = await balance();
  // LT (owner 2026-12-20): the click hint is gone.
  expect(card.queryByText('yer sətrinə klik → ətraflı + qaytarma')).toBeNull();
  expect(plain(card.getByText(/^Bizdə /).textContent)).toBe('Bizdə 684 · Kənarda 48 — 3 tərəfdə');
  await card.findAllByRole('listitem');
  const list = await placeRows();
  // The stores first, then the parties by their total, largest first (P:11536-11538, gate BG5 G-23; the backend sends
  // the parties by name).
  expect(list.map(text)).toEqual([
    expect.stringMatching(/^Quba Bağıbağ.*684 ədəd · 3 növ$/),
    expect.stringMatching(
      new RegExp(
        `^Bakı Marketləri ASCtərəf${daysSince('2026-08-05')} gündür kənarda · açıq depozit 90 ₼35 ədəd · 1 növ$`,
      ),
    ),
    expect.stringMatching(
      new RegExp(
        `^Fermer Kooperativitərəf${daysSince('2026-08-12')} gündür kənarda8 ədəd · 1 növ$`,
      ),
    ),
    expect.stringMatching(/^Aaf Meyvə MMCtərəf20 gündür kənarda5 ədəd · 1 növ$/),
  ]);
  // Over 30 days: the warn background; 20 days: none (P:11567).
  expect(within(list[1]!).getByRole('button')).toHaveClass('bg-warning-faint');
  expect(within(list[3]!).getByRole('button')).not.toHaveClass('bg-warning-faint');
});

test('I-4 .. I-6: the type filter and the place search narrow the rows, not the sums', async () => {
  const { user } = await openTara();
  const card = await balance();
  await card.findAllByRole('listitem');
  await user.selectOptions(card.getByRole('combobox', { name: 'Növ — hamısı' }), 'Plastik yeşik');
  const list = await placeRows();
  // BW8h5: the type's unit by its short (`unitId`).
  expect(list.map(text)).toEqual([
    expect.stringMatching(/^Quba Bağıbağ43 əd$/),
    expect.stringMatching(/^Bakı Marketləri ASCtərəf.*35 əd$/),
  ]);
  expect(plain(card.getByText(/^Bizdə /).textContent)).toBe('Bizdə 684 · Kənarda 48 — 3 tərəfdə');
  await user.selectOptions(card.getByRole('combobox', { name: 'Növ — hamısı' }), '');
  const search = card.getByRole('textbox', { name: 'yer axtar…' });
  await user.type(search, 'AAF');
  expect((await placeRows()).map(text)).toEqual([expect.stringMatching(/^Aaf Meyvə MMC/)]);
  await user.clear(search);
  await user.type(search, 'zzz');
  expect(card.getByText('Axtarışa/filtrə uyğun yer tapılmadı.')).toBeVisible();
});

test('I-10, I-11, I-13, I-12: a party row opens its detail with the batches and «Qaytar»', async () => {
  const { user } = await openTara();
  const card = await balance();
  await user.click(await card.findByRole('button', { name: /^Bakı Marketləri ASC/ }));
  const dialog = within(await screen.findByRole('dialog', { name: /Bakı Marketləri ASC/ }));
  expect(dialog.getByText('35 ədəd · 1 növ')).toBeVisible();
  expect(
    dialog.getByText(`ən köhnəsi ${String(daysSince('2026-08-05'))} gün · 2 partiya`),
  ).toBeVisible();
  expect(
    dialog.getByText(`05.08.2026 — ${String(daysSince('2026-08-05'))} gündür kənarda`),
  ).toBeVisible();
  expect(dialog.getByText(`${formatDate(todayIso())} — bu gün gedib`)).toBeVisible();
  // S3 B11d1: «Qaytar» opens the return receipt (materialsTaraReceiptForm.test.tsx I-3).
  expect(dialog.getByRole('button', { name: 'Qaytar' })).toBeEnabled();
  // OB6 (owner Q717 a): the read-only detail closes on Escape.
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

test('I-13: more than four batches → the first four and «+ daha n partiya»', async () => {
  const { user } = await openTara();
  await user.click(await (await balance()).findByRole('button', { name: /^Aaf Meyvə MMC/ }));
  const dialog = within(await screen.findByRole('dialog', { name: /Aaf Meyvə MMC/ }));
  expect(dialog.getByText('ən köhnəsi 20 gün · 5 partiya')).toBeVisible();
  expect(dialog.getAllByText(/^\d\d\.\d\d\.\d{4} — \d+ gündür kənarda$/)).toHaveLength(4);
  expect(dialog.getByText('+ daha 1 partiya (qəbz jurnalında)')).toBeVisible();
});

test('I-11: the orchard row lists its types as the backend sends them, no «Qaytar»', async () => {
  const { user } = await openTara();
  await user.click(await (await balance()).findByRole('button', { name: /^Quba Bağı/ }));
  const dialog = within(await screen.findByRole('dialog', { name: /Quba Bağı/ }));
  // BW8h5: by type name (the backend order) and the unit short.
  expect(dialog.getAllByRole('listitem').map(text)).toEqual([
    'Bim630 əd',
    'Plastik yeşik43 əd',
    'Taxta palet11 əd',
  ]);
  expect(dialog.queryByRole('button', { name: 'Qaytar' })).toBeNull();
});

test('I-14: a type row opens «harada nə qədər»; a type at zero shows the own store at 0', async () => {
  const { user } = await openTara();
  const types = within(screen.getByRole('heading', { name: /^Tara növləri/ }).closest('section')!);
  await user.click(await types.findByRole('button', { name: /^Plastik yeşik/ }));
  const dialog = within(
    await screen.findByRole('dialog', { name: 'Plastik yeşik — harada nə qədər' }),
  );
  expect(plain(dialog.getByText(/^cəmi /).textContent)).toBe(
    'cəmi 78 əd · 2 yer — Quba Bağı-nın tarası',
  );
  expect(dialog.getAllByRole('listitem').map(text)).toEqual([
    'Quba Bağıbağ43 əd',
    `Bakı Marketləri ASCtərəf${String(daysSince('2026-08-05'))} gündür kənarda35 əd`,
  ]);
  await user.click(dialog.getByRole('button', { name: 'Bağla' }));
  await user.click(await types.findByRole('button', { name: /^Köhnə səbət/ }));
  const zero = within(await screen.findByRole('dialog', { name: 'Köhnə səbət — harada nə qədər' }));
  expect(plain(zero.getByText(/^cəmi /).textContent)).toBe(
    'cəmi 0 əd · 1 yer — Quba Bağı-nın tarası',
  );
  expect(zero.getAllByRole('listitem').map(text)).toEqual(['Quba Bağıbağ0 əd']);
});

// Gate BG5 G-23: the place detail items and the «harada» rows by quantity, the stores first (P:11550, P:11497-11498).
test('F-23: the place detail lists its types by quantity; «harada» the store first, then the places by quantity', async () => {
  const url = `${env.apiBaseUrl}/v1/tara/balances`;
  const row = (partyId: string | null, partyName: string | null, typeId: string, qty: number) => ({
    typeId,
    typeName: typeId === 'tt-f1-box' ? 'Plastik yeşik' : 'Bim',
    unitId: 'unit-piece',
    partyId,
    partyName,
    farmId: 'f1',
    balanceMilli: qty * 1000,
    placeTotalMilli: qty * 1000,
    recountDue: false,
  });
  server.use(
    http.get(url, ({ request }) => {
      const typeId = new URL(request.url).searchParams.get('typeId');
      const rows = typeId
        ? [row(null, null, typeId, 2), row('p-a', 'Aaf', typeId, 5), row('p-b', 'Bakı', typeId, 35)]
        : [
            row(null, null, 'tt-f1-bim', 1),
            row(null, null, 'tt-f1-box', 40),
            row('p-a', 'Aaf', 'tt-f1-bim', 5),
          ];
      return HttpResponse.json({
        data: rows,
        meta: { page: 1, limit: 100, total: rows.length, totalCapped: false },
      });
    }),
  );
  const { user } = await openTara();
  await user.click(await (await balance()).findByRole('button', { name: /^Quba Bağı/ }));
  const detail = within(await screen.findByRole('dialog', { name: /Quba Bağı/ }));
  expect(detail.getAllByRole('listitem').map(text)).toEqual(['Plastik yeşik40 əd', 'Bim1 əd']);
  await user.click(detail.getByRole('button', { name: 'Bağla' }));
  const types = within(screen.getByRole('heading', { name: /^Tara növləri/ }).closest('section')!);
  await user.click(await types.findByRole('button', { name: /^Plastik yeşik/ }));
  const where = within(
    await screen.findByRole('dialog', { name: 'Plastik yeşik — harada nə qədər' }),
  );
  expect(
    where.getAllByRole('listitem').map((item) => text(item).replace(/tərəf.*?(\d+ əd)$/, '$1')),
  ).toEqual(['Quba Bağıbağ2 əd', 'Bakı35 əd', 'Aaf5 əd']);
});

test('I-16: «Bütün bağlar» names the owning farms and the «harada» sum reads «bütün bağlar»', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const { user } = await openTara();
  const card = await balance();
  expect(
    await card.findByText(/^Quba Bağı-dan · \d+ gündür kənarda · açıq depozit 90 ₼$/),
  ).toBeVisible();
  const types = within(screen.getByRole('heading', { name: /^Tara növləri/ }).closest('section')!);
  await user.click(await types.findByRole('button', { name: /^Plastik yeşik · Quba Bağı/ }));
  const dialog = within(
    await screen.findByRole('dialog', { name: 'Plastik yeşik — harada nə qədər' }),
  );
  expect(plain(dialog.getByText(/^cəmi /).textContent)).toMatch(/— bütün bağlar$/);
});

test('I-17: a role without money sees the rows without the deposit', async () => {
  await openTara('operator@shoomla.az');
  const card = await balance();
  const bakı = await card.findByRole('button', { name: /^Bakı Marketləri ASC/ });
  expect(text(bakı)).not.toMatch(/depozit/);
});

test('I-19: a failed balance read shows an error with retry', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/tara/balances`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 }),
    ),
  );
  await openTara();
  const card = await balance();
  expect(await card.findByRole('button', { name: t('common.actions.retry') })).toBeVisible();
});

// ---- gate round 1 ----

test('G-1: a party row keeps its sub on the name line (P:3063-3069)', async () => {
  await openTara();
  const row = await (await balance()).findByRole('button', { name: /^Bakı Marketləri ASC/ });
  const sub = within(row).getByText(/gündür kənarda/);
  expect(sub.parentElement).toBe(within(row).getByText('Bakı Marketləri ASC').parentElement);
});

test('G-2: the type filter lists the types in the types table order (P:11531, P:11571)', async () => {
  await openTara();
  const card = await balance();
  await card.findAllByRole('listitem');
  expect(
    within(card.getByRole('combobox', { name: 'Növ — hamısı' }))
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual(['Növ — hamısı', 'Plastik yeşik', 'Taxta palet', 'Bim']);
});

test('G-3, G-9, G-10: the detail total sits on the header line; the «harada» sum below it; the .44 overlay', async () => {
  const { user } = await openTara();
  await user.click(await (await balance()).findByRole('button', { name: /^Bakı Marketləri ASC/ }));
  const box = await screen.findByRole('dialog', { name: /Bakı Marketləri ASC/ });
  const described = document.getElementById(box.getAttribute('aria-describedby') ?? '');
  expect(described?.textContent ?? '').not.toMatch(/35 ədəd · 1 növ/);
  expect(document.querySelector('.bg-overlay-agri')).not.toBeNull();
  await user.click(within(box).getByRole('button', { name: 'Bağla' }));
  const types = within(screen.getByRole('heading', { name: /^Tara növləri/ }).closest('section')!);
  await user.click(await types.findByRole('button', { name: /^Plastik yeşik/ }));
  const places = await screen.findByRole('dialog', { name: 'Plastik yeşik — harada nə qədər' });
  const placesDescribed = document.getElementById(places.getAttribute('aria-describedby') ?? '');
  expect(placesDescribed?.textContent ?? '').not.toMatch(/^cəmi/);
});

test('G-4: the place search and the type filter survive a farm switch and a tab change', async () => {
  const { user } = await openTara();
  const card = await balance();
  await card.findAllByRole('listitem');
  await user.type(card.getByRole('textbox', { name: 'yer axtar…' }), 'bakı');
  await user.selectOptions(card.getByRole('combobox', { name: 'Növ — hamısı' }), 'Plastik yeşik');
  act(() => useFarmScopeStore.getState().select('f2'));
  act(() => useFarmScopeStore.getState().select('f1'));
  await user.click(screen.getByRole('button', { name: 'Anbar' }));
  await user.click(screen.getByRole('button', { name: 'Tara' }));
  const again = await balance();
  expect(await again.findByRole('textbox', { name: 'yer axtar…' })).toHaveValue('bakı');
  expect(again.getByRole('combobox', { name: 'Növ — hamısı' })).toHaveValue('tt-f1-box');
});

test('G-11, G-16: no hover background on a place row; «Bağla» gives the focus back to the row', async () => {
  const { user } = await openTara();
  const row = await (await balance()).findByRole('button', { name: /^Bakı Marketləri ASC/ });
  expect(row.className).not.toMatch(/hover:bg-/);
  await user.click(row);
  const box = await screen.findByRole('dialog', { name: /Bakı Marketləri ASC/ });
  await user.click(within(box).getByRole('button', { name: 'Bağla' }));
  expect(row).toHaveFocus();
});

test('G-14: an orchard store with no receipt is not a «harada» row: «0 yer» and the empty text', async () => {
  db.taraMoves = db.taraMoves.filter((move) => move.from !== 'f:f2' && move.to !== 'f:f2');
  useFarmScopeStore.setState({ selection: 'f2' });
  const { user } = await openTara();
  const types = within(
    (await screen.findByRole('heading', { name: /^Tara növləri/ })).closest('section')!,
  );
  await user.click(await types.findByRole('button', { name: /^Bim/ }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Bim — harada nə qədər' }));
  expect(plain(dialog.getByText(/^cəmi /).textContent)).toBe(
    'cəmi 0 əd · 0 yer — Şamaxı Bağı-nın tarası',
  );
  expect(dialog.getByText('Bu növdə balans yoxdur — hamısı sıfırdadır.')).toBeVisible();
});

// ---- gate round 2 ----

test('R2 G-17: the party sub wraps instead of being cut, so it reads in full on a phone (P:3066)', async () => {
  await openTara();
  const row = await (await balance()).findByRole('button', { name: /^Bakı Marketləri ASC/ });
  expect(within(row).getByText(/gündür kənarda/)).not.toHaveClass('truncate');
});

test('R2 G-18: the detail header keeps the tag beside the name (P:6389)', async () => {
  const { user } = await openTara();
  await user.click(await (await balance()).findByRole('button', { name: /^Bakı Marketləri ASC/ }));
  const dialog = await screen.findByRole('dialog', { name: /Bakı Marketləri ASC/ });
  const tag = within(dialog).getAllByText('tərəf')[0]!;
  expect(tag.parentElement).not.toHaveClass('flex-wrap');
});

test('B11c G-2: the place search folds I / İ / ı / i to one letter («MARKETLƏRI» finds «Bakı Marketləri ASC»)', async () => {
  const { user } = await openTara();
  const card = await balance();
  await card.findAllByRole('listitem');
  await user.type(card.getByRole('textbox', { name: 'yer axtar…' }), 'MARKETLƏRI');
  expect((await placeRows()).map(text)).toEqual([expect.stringMatching(/^Bakı Marketləri ASC/)]);
});
