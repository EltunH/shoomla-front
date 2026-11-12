import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import i18n from 'i18next';
import { createSessionBridge, useSessionStore } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { allParcelsQueryOptions } from '@/features/land';
import { useDeletePlantingMutation } from '@/features/plantings/api/usePlantingMutations';
import { db } from '@/mocks/db';
import { page } from '@/mocks/respond';
import { configureApiAuth, createQueryClient } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 B12b (docs/inventory/drafts/land-list-b12b.md): «Meyvə · Sort», variety band, per-group paging.
const t = i18n.t.bind(i18n);
const findTable = () => screen.findByRole('table');

const rowOf = (table: HTMLElement, label: string, nth = 0) => {
  const row = within(table).getAllByText(label)[nth]?.closest('[role="row"]');
  if (!(row instanceof HTMLElement)) throw new Error(`no row ${label}`);
  return row;
};
const sortCell = (row: HTMLElement) => within(row).getAllByRole('cell')[1];
const runs = (root: HTMLElement) =>
  [...within(root).getByTestId('variety-band').children].map((segment) => {
    const style = (segment as HTMLElement).style;
    return `${style.flexGrow}|${style.backgroundColor || 'none'}`;
  });
/** The desktop row group of a fruit group, found by its header «{fruit} bağı». */
const groupBody = (table: HTMLElement, fruit: string) => {
  const body = within(table)
    .getByRole('columnheader', { name: new RegExp(`^${fruit} bağı`) })
    .closest<HTMLElement>('[role="rowgroup"]');
  if (!body) throw new Error(`no group ${fruit}`);
  return body;
};
/** Parcel rows a group shows (its header row holds a columnheader, its paging row a button). */
const shown = (body: HTMLElement) =>
  within(body)
    .getAllByRole('row')
    .filter((row) => !row.querySelector('[role="columnheader"], button')).length;
const pagingButton = (body: HTMLElement) =>
  within(body).queryByRole('button', { name: /^(Göstər — |Daha \d+ )/ });

const GOLDEN = 'rgb(22, 163, 74)';
const FUJI = 'rgb(245, 158, 11)';
const ROZBLOV = 'rgb(239, 68, 68)';

test('I-10, B-12: the column reads «Meyvə · Sort» and each row «{fruit} · {live sorts}» in planting order', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  expect(within(table).getByRole('columnheader', { name: 'Meyvə · Sort' })).toBeInTheDocument();
  expect(sortCell(rowOf(table, '1-ci kvartal'))?.textContent).toBe('Alma · Golden, Fuji, Rozblov');
  expect(sortCell(rowOf(table, '2-ci kvartal'))?.textContent).toBe('Alma · Golden, Gala');
  expect(sortCell(rowOf(table, '3-cü kvartal'))?.textContent).toBe('Alma · Golden, Fuji');
  expect(sortCell(rowOf(table, '1-ci kvartal', 1))?.textContent).toBe(
    'Şaftalı · Cresthaven, Redhaven',
  );
  // Phone card second line (P:836): one text, «{fruit} · {sorts}».
  expect(
    screen.getByText('Alma · Golden, Fuji, Rozblov', { selector: 'span' }),
  ).toBeInTheDocument();
  expect(
    screen.getByText('Şaftalı · Cresthaven, Redhaven', { selector: 'span' }),
  ).toBeInTheDocument();
});

test('B-12: one sort planted twice is named once; a parcel with no live sort reads «—»', async () => {
  useFarmScopeStore.setState({ selection: 'f2' });
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  expect(sortCell(rowOf(table, '1-ci parsel', 1))?.textContent).toBe('Alma · Golden');
  expect(sortCell(rowOf(table, '2-ci parsel', 1))?.textContent).toBe('Alma · —');
  expect(screen.getByText('Alma · —', { selector: 'span' })).toBeInTheDocument();
});

test('B-13: the band has one segment per colour run, sized by rows; unplanted rows are a grey run', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  expect(runs(rowOf(table, '1-ci kvartal'))).toEqual([
    `9|${GOLDEN}`,
    `1|${ROZBLOV}`,
    `9|${GOLDEN}`,
    `1|${ROZBLOV}`,
    `9|${GOLDEN}`,
    `1|${ROZBLOV}`,
    `9|${GOLDEN}`,
    `1|${ROZBLOV}`,
    `19|${GOLDEN}`,
    `16|${FUJI}`,
    `9|${GOLDEN}`,
  ]);
});

test('B-13, B-14: a sort with every tree lost leaves the text but keeps its colour; a bare parcel is one grey run', async () => {
  useFarmScopeStore.setState({ selection: 'f4' });
  signInAs('sezon@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  const first = rowOf(table, '1-ci kvartal');
  expect(sortCell(first)?.textContent).toBe('Alma · Golden');
  expect(runs(first)).toEqual([`12|${GOLDEN}`, `4|${FUJI}`, '4|none']);
  const bare = rowOf(table, '2-ci kvartal');
  expect(sortCell(bare)?.textContent).toBe('Alma · —');
  expect(runs(bare)).toEqual(['20|none']);
});

test('B-16, I-20: a small orchard shows every parcel with no paging button and no list-wide «more»', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  expect(shown(groupBody(table, 'Alma'))).toBe(3);
  expect(shown(groupBody(table, 'Şaftalı'))).toBe(1);
  expect(screen.queryByRole('button', { name: /^(Göstər — |Daha \d+ )/ })).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: t('common.actions.loadMore') }),
  ).not.toBeInTheDocument();
});

test('B-17, B-18: 10, 6, 8 shown, then «Göstər — n kvartal» on the groups the budget of 25 does not reach', async () => {
  useFarmScopeStore.setState({ selection: 'f4' });
  signInAs('sezon@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  expect(shown(groupBody(table, 'Alma'))).toBe(10);
  expect(pagingButton(groupBody(table, 'Alma'))).toBeNull();
  expect(shown(groupBody(table, 'Armud'))).toBe(6);
  expect(shown(groupBody(table, 'Gilas'))).toBe(8);
  for (const [fruit, more] of [
    ['Şaftalı', 5],
    ['Qoz-fındıq', 5],
    ['Albalı', 4],
  ] as const) {
    expect(shown(groupBody(table, fruit))).toBe(0);
    expect(pagingButton(groupBody(table, fruit))).toHaveTextContent(`Göstər — ${more} kvartal`);
  }
  // Phone list: the same budget (live equal at 1280 and 390).
  const phoneGroup = screen.getAllByText('Şaftalı bağı', { selector: 'h3' })[0]?.closest('section');
  if (!phoneGroup) throw new Error('no phone group');
  expect(within(phoneGroup).queryAllByRole('listitem')).toHaveLength(0);
  expect(
    within(phoneGroup).getByRole('button', { name: 'Göstər — 5 kvartal' }),
  ).toBeInTheDocument();
});

test('B-19: each click opens its own group only', async () => {
  useFarmScopeStore.setState({ selection: 'f4' });
  signInAs('sezon@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  const saftali = pagingButton(groupBody(table, 'Şaftalı'));
  if (!saftali) throw new Error('no button');
  await user.click(saftali);
  expect(shown(groupBody(table, 'Şaftalı'))).toBe(5);
  expect(pagingButton(groupBody(table, 'Şaftalı'))).toBeNull();
  expect(shown(groupBody(table, 'Qoz-fındıq'))).toBe(0);
  expect(shown(groupBody(table, 'Albalı'))).toBe(0);
  await user.click(pagingButton(groupBody(table, 'Qoz-fındıq')) as HTMLElement);
  expect(shown(groupBody(table, 'Qoz-fındıq'))).toBe(5);
  expect(shown(groupBody(table, 'Albalı'))).toBe(0);
  await user.click(pagingButton(groupBody(table, 'Albalı')) as HTMLElement);
  expect(shown(groupBody(table, 'Albalı'))).toBe(4);
  expect(screen.queryByRole('button', { name: /^(Göstər — |Daha \d+ )/ })).not.toBeInTheDocument();
});

test('B-20, B-21, B-21b, I-19: «Daha 25 parsel göstər (30 qalıb)» steps by 25 and the budget closes the next group', async () => {
  useFarmScopeStore.setState({ selection: 'f5' });
  signInAs('sezon@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  expect(shown(groupBody(table, 'Alma'))).toBe(10);
  expect(shown(groupBody(table, 'Armud'))).toBe(3);
  const first = pagingButton(groupBody(table, 'Alma'));
  expect(first).toHaveTextContent('Daha 25 parsel göstər (30 qalıb)');
  await user.click(first as HTMLElement);
  expect(shown(groupBody(table, 'Alma'))).toBe(35);
  expect(pagingButton(groupBody(table, 'Alma'))).toHaveTextContent(
    'Daha 5 parsel göstər (5 qalıb)',
  );
  // 25 − 35 leaves no budget: the next group without an override shows 0 (P:7531).
  expect(shown(groupBody(table, 'Armud'))).toBe(0);
  expect(pagingButton(groupBody(table, 'Armud'))).toHaveTextContent('Göstər — 3 parsel');
  await user.click(pagingButton(groupBody(table, 'Alma')) as HTMLElement);
  expect(shown(groupBody(table, 'Alma'))).toBe(40);
  expect(pagingButton(groupBody(table, 'Alma'))).toBeNull();
});

test('B-22: an opened group stays open across an orchard switch and closes on sign-out', async () => {
  useFarmScopeStore.setState({ selection: 'f4' });
  signInAs('sezon@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.orchards);
  let table = await findTable();
  await user.click(pagingButton(groupBody(table, 'Şaftalı')) as HTMLElement);
  expect(shown(groupBody(table, 'Şaftalı'))).toBe(5);
  act(() => {
    useFarmScopeStore.setState({ selection: 'f5' });
  });
  table = await findTable();
  expect(
    await within(table).findByRole('columnheader', { name: /^Alma bağı/ }),
  ).toBeInTheDocument();
  expect(within(table).queryByRole('columnheader', { name: /^Şaftalı bağı/ })).toBeNull();
  act(() => {
    useFarmScopeStore.setState({ selection: 'f4' });
  });
  table = await findTable();
  await within(table).findByRole('columnheader', { name: /^Şaftalı bağı/ });
  expect(shown(groupBody(table, 'Şaftalı'))).toBe(5);
  // A sign-out forgets it (OQ-B12-2 default, Q100): the next sign-in starts closed.
  act(() => useSessionStore.getState().endSession());
  signInAs('sezon@shoomla.az');
  useFarmScopeStore.setState({ selection: 'f4' });
  renderApp(MODULE_PATHS.orchards);
  const fresh = (await screen.findAllByRole('table')).at(-1) as HTMLElement;
  await within(fresh).findByRole('columnheader', { name: /^Şaftalı bağı/ });
  expect(shown(groupBody(fresh, 'Şaftalı'))).toBe(0);
});

test('B-23 (gate G-5): a view role pages a group (UI state, no write)', async () => {
  useFarmScopeStore.setState({ selection: 'f4' });
  signInAs('sezonbaxis@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  await user.click(pagingButton(groupBody(table, 'Şaftalı')) as HTMLElement);
  expect(shown(groupBody(table, 'Şaftalı'))).toBe(5);
  expect(screen.queryByRole('alert')).toBeNull();
});

test('B-24: a double click opens the group once', async () => {
  useFarmScopeStore.setState({ selection: 'f4' });
  signInAs('sezon@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  await user.dblClick(pagingButton(groupBody(table, 'Şaftalı')) as HTMLElement);
  expect(shown(groupBody(table, 'Şaftalı'))).toBe(5);
  expect(shown(groupBody(table, 'Qoz-fındıq'))).toBe(0);
  expect(pagingButton(groupBody(table, 'Qoz-fındıq'))).toHaveTextContent('Göstər — 5 kvartal');
});

test('B-25: the list reads every backend page, so the budget runs over the whole orchard', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/parcels`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const pageNumber = Number(params.get('page') ?? 1);
      const rows = db.parcels.filter(
        (parcel) => parcel.farmId === params.get('farmId') && parcel.status === 'ACTIVE',
      );
      // Pages of 20 whatever the limit asked, so 38 parcels take two reads.
      return page(rows.slice((pageNumber - 1) * 20, pageNumber * 20), {
        page: pageNumber,
        limit: 20,
        total: rows.length,
      });
    }),
  );
  useFarmScopeStore.setState({ selection: 'f4' });
  signInAs('sezon@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  await within(table).findByRole('columnheader', { name: /^Albalı bağı/ });
  expect(pagingButton(groupBody(table, 'Albalı'))).toHaveTextContent('Göstər — 4 kvartal');
  expect(shown(groupBody(table, 'Gilas'))).toBe(8);
  expect(
    screen.queryByRole('button', { name: t('common.actions.loadMore') }),
  ).not.toBeInTheDocument();
});

test('gate G-1: a planting write marks the land list stale, so its sorts and band refresh', async () => {
  signInAs('sezon@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const client = createQueryClient();
  const list = allParcelsQueryOptions('f4', 'ACTIVE');
  await client.query(list);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useDeletePlantingMutation('f4'), { wrapper });
  await act(async () => {
    await result.current.mutateAsync('e-s1').catch(() => undefined);
  });
  await waitFor(() => expect(client.getQueryState(list.queryKey)?.isInvalidated).toBe(true));
});

test('gate G-2: on the phone a later fruit heading keeps 20px above it, the first 2px (P:10886)', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const first = await screen.findByText('Alma bağı', { selector: 'h3' });
  const later = screen.getByText('Şaftalı bağı', { selector: 'h3' });
  expect(first).not.toHaveClass('mt-5');
  expect(later).toHaveClass('mt-5');
});
