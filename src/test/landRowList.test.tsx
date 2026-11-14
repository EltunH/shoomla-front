import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 B16a (docs/inventory/drafts/land-rows-list-b16a.md, map wiki/prototype/Land Kvartal Detail Logic.md §2.2, §4):
// the per-row list «Cərgələr → sort» from AN-19 `GET /v1/parcels/{id}/row-list`, the empty-row banner and the
// empty-section chips. Seed: f1k1 84 rows × 210 m, 70 trees a row; Golden 1-9 11-19 … 41-59 76-84, Rozblov 10 20 30
// 40 (row 10 lost 20), Fuji 60-75 (150 lost on 60-62: rows 60, 61 cleared, row 62 −10). f4k1 (sezon@): Golden 1-12,
// Fuji 13-16 all lost, 17-20 empty. f4k3: two sections (60 + 40 m), Golden on section 1 of rows 1-6 only.
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) => (text ?? '').replace(/[  ]/g, ' ');
const d = (key: string) => t(`plantings.drawer.${key}` as never) as unknown as string;

const open = (
  parcelId: string,
  { login = 'sahib@shoomla.az', selection = 'f1' }: { login?: string; selection?: string } = {},
) => {
  useFarmScopeStore.setState({ selection });
  signInAs(login);
  return renderApp(ROUTES.parcel(parcelId));
};
const lines = () => screen.queryAllByTestId('row-line');
const line = async (n: number) => {
  const all = await screen.findAllByTestId('row-line');
  const found = all.find((item) => item.getAttribute('data-row') === String(n));
  if (!found) throw new Error(`no row ${String(n)}`);
  return found;
};
const parts = (row: HTMLElement) =>
  [...row.querySelectorAll('[data-part]')].map((part) => plain(part.textContent));

test('I-1 / I-4: the head and the caption of the rows card', async () => {
  open('f1k1');
  expect(await screen.findByRole('heading', { name: 'Cərgələr → sort' })).toBeInTheDocument();
  expect(
    screen.getByText('Cərgəyə klikləyin — sort bölgüsü və materiallar açılır.'),
  ).toBeInTheDocument();
  expect(screen.queryByText(/Əkmələr modulu ilə gələcək/)).not.toBeInTheDocument();
});

test('B-1: one line per row from the API, texts as the prototype', async () => {
  open('f1k1');
  expect(parts(await line(1))).toEqual(['Cərgə 1', 'Golden', '210 m · × 70 ağac']);
  expect(lines()).toHaveLength(84);
  expect(parts(await line(10))).toEqual(['Cərgə 10', 'Rozblov', '210 m · × 50 ağac · −20 itki']);
  expect(parts(await line(62))).toEqual(['Cərgə 62', 'Fuji', '210 m · × 60 ağac · −10 itki']);
  expect(parts(await line(64))).toEqual(['Cərgə 64', 'Fuji', '210 m · × 70 ağac']);
});

test('B-2: two live sorts on a row: the API label, the dot of the first', async () => {
  const fuji = db.plantings.find((item) => item.id === 'e7')!;
  db.plantings.push({
    ...fuji,
    id: 'e-x',
    parcelId: 'f1k1',
    rowRanges: [{ fromRow: 1, toRow: 1 }],
  });
  open('f1k1');
  const row = await line(1);
  expect(parts(row)).toEqual(['Cərgə 1', 'Golden, Fuji', '210 m · × 140 ağac']);
  expect(row.querySelector('[data-dot]')).toHaveStyle({ backgroundColor: '#16a34a' });
});

test('B-3 / B-4: an empty row and a row whose trees are all lost', async () => {
  open('f4k1', { login: 'sezon@shoomla.az', selection: 'f4' });
  const cleared = await line(13);
  expect(parts(cleared)).toEqual(['Cərgə 13', 'boş · əvvəl Fuji', '100 m · × 0 ağac · −30 itki']);
  expect(cleared.querySelector('[data-state="CLEARED"]')).not.toBeNull();
  const empty = await line(17);
  expect(parts(empty)[1]).toBe('sortsuz');
  expect(parts(empty)[2]).toMatch(/^100 m · tutum ≈\d+ ağac$/);
  expect(empty.querySelector('[data-state="EMPTY"]')).not.toBeNull();
});

test('B-6: a click selects the row in the URL; another switches; the same stays', async () => {
  const { user, router } = open('f1k1');
  await user.click(await line(3));
  expect(router.state.location.search).toBe('?row=3');
  expect(await line(3)).toHaveAttribute('aria-current', 'true');
  await user.click(await line(5));
  expect(router.state.location.search).toBe('?row=5');
  expect(await line(3)).not.toHaveAttribute('aria-current');
  await user.click(await line(5));
  expect(router.state.location.search).toBe('?row=5');
  await router.navigate(-1);
  await waitFor(() => expect(router.state.location.search).toBe('?row=3'));
});

test('B-7: a row is a button: Tab reaches it, Enter and Space open it', async () => {
  const { user, router } = open('f1k1');
  const row = await line(2);
  expect(row.tagName).toBe('BUTTON');
  row.focus();
  await user.keyboard('{Enter}');
  expect(router.state.location.search).toBe('?row=2');
  (await line(4)).focus();
  await user.keyboard(' ');
  expect(router.state.location.search).toBe('?row=4');
});

test('B-8: section plantings only: a chip per empty section and the empty-row banner', async () => {
  open('f4k3', { login: 'sezon@shoomla.az', selection: 'f4' });
  expect(
    await screen.findByRole('button', { name: '2-ci seksiya boşdur — əkmə qeyd et' }),
  ).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /1-ci seksiya boşdur/ })).not.toBeInTheDocument();
  expect(screen.getByText('14 cərgə sortsuz — əkməni qeyd edin')).toBeInTheDocument();
});

test('B-9: a whole-row planting anywhere: no chip; no empty row: no banner', async () => {
  open('f1k1');
  await line(1);
  expect(screen.queryByText(/boşdur/)).not.toBeInTheDocument();
  expect(screen.queryByText(/cərgə sortsuz/)).not.toBeInTheDocument();
});

test('B-10: chip click opens «Yeni əkmə» with that section and rows 1 – {rows}', async () => {
  const { user } = open('f4k3', { login: 'sezon@shoomla.az', selection: 'f4' });
  await user.click(
    await screen.findByRole('button', { name: '2-ci seksiya boşdur — əkmə qeyd et' }),
  );
  const drawer = await screen.findByRole('dialog', { name: d('newTitle') });
  await waitFor(() =>
    expect(within(drawer).getByLabelText(d('scope'))).toHaveDisplayValue(/^2-ci seksiya/),
  );
  expect(within(drawer).getAllByLabelText(d('fromRow'))[0]).toHaveValue('1');
  expect(within(drawer).getAllByLabelText(d('toRow'))[0]).toHaveValue('20');
  expect(within(drawer).getByLabelText(/^Sort/)).toHaveDisplayValue('Golden');
});

test('B-11: the banner button is the head «Əkmə qeyd et» (no section, empty range)', async () => {
  const { user } = open('f4k1', { login: 'sezon@shoomla.az', selection: 'f4' });
  const banner = (await screen.findByText('4 cərgə sortsuz — əkməni qeyd edin')).parentElement!;
  await user.click(within(banner).getByRole('button', { name: 'Əkmə qeyd et' }));
  const drawer = await screen.findByRole('dialog', { name: d('newTitle') });
  expect(within(drawer).getAllByLabelText(d('fromRow'))[0]).toHaveValue('');
});

test('B-12: a view role and «Bütün bağlar» read the chips and the banner as text, no button (Q125 a)', async () => {
  open('f4k3', { login: 'sezonbaxis@shoomla.az', selection: 'f4' });
  expect(await screen.findByText('2-ci seksiya boşdur')).toBeInTheDocument();
  expect(screen.getByText('14 cərgə sortsuz')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /boşdur/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Əkmə qeyd et' })).not.toBeInTheDocument();
});

test('B-12: «Bütün bağlar» as a writer: text only', async () => {
  open('f4k3', { login: 'teskilat@shoomla.az', selection: 'all' });
  expect(await screen.findByText('2-ci seksiya boşdur')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /boşdur/ })).not.toBeInTheDocument();
});

test('I-17: the read fails: an error with retry inside the card', async () => {
  server.use(
    http.get(`${v1}/parcels/:id/row-list`, () =>
      HttpResponse.json({ code: 'UNAVAILABLE', message: 'down' }, { status: 503 }),
    ),
  );
  open('f1k1');
  expect(
    await screen.findByRole('button', { name: t('common.actions.retry') }),
  ).toBeInTheDocument();
  expect(lines()).toHaveLength(0);
});
