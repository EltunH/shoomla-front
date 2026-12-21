import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 B13a (docs/inventory/land-all-orchards.md): the land list under «Bütün bağlar», view only (OQ-2 c).
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const openAll = (login: string) => {
  useFarmScopeStore.setState({ selection: 'all' });
  signInAs(login);
  renderApp(MODULE_PATHS.orchards);
};
const findTable = () => screen.findByRole('table');
const kpiValue = async (label: string) => {
  const card = (
    await screen.findByText(label, { selector: 'span:not([role="columnheader"])' })
  ).closest('div')?.parentElement;
  if (!card) throw new Error(`no KPI card ${label}`);
  return within(card).getByText(/./, { selector: 'p' }).textContent;
};
const groupRow = (table: HTMLElement, name: string, index = 0) => {
  const row = within(table).getAllByText(name)[index]?.closest('[role="row"]');
  if (!(row instanceof HTMLElement)) throw new Error(`no group ${name}`);
  return row;
};

test('B-1: the KPI row is the organisation rollup; a writer sees the view-only notice and no create button', async () => {
  openAll('sahib@shoomla.az');
  expect(await screen.findByText('Mülkiyyət 36% · İcarə 64%')).toBeInTheDocument();
  expect(await kpiValue('Bağ')).toBe('2');
  expect(await kpiValue('Kvartal')).toBe('8');
  expect(screen.getByText('20,7 ha')).toBeInTheDocument();
  expect(screen.getByTestId('tenure-own')).toHaveStyle({ width: '36%' });
  expect(
    screen.getByText(
      t('land.allFarmsViewOnly', {
        term: 'kvartal',
        Term: 'Kvartal',
        term3: 'seksiya',
        Term3: 'Seksiya',
      }),
    ),
  ).toBeInTheDocument();
  expect(screen.getByText(t('land.terminology'))).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /əlavə et/ })).not.toBeInTheDocument();
});

test('B-2, B-3, B-9: one section per orchard with its own word, summary and group lines', async () => {
  openAll('sahib@shoomla.az');
  const table = await findTable();
  expect(await within(table).findByText('4 kvartal · 11,1 ha · 15 446 ağac')).toBeInTheDocument();
  expect(await within(table).findByText('4 parsel · 9,6 ha · 26 422 ağac')).toBeInTheDocument();
  const heads = within(table).getAllByRole('rowheader');
  expect(heads.map((head) => head.textContent)).toEqual([
    expect.stringMatching(/^Quba BağıAlma · Şaftalı/),
    expect.stringMatching(/^Şamaxı BağıÜzüm · Alma/),
  ]);
  // From the second orchard the header carries the 7px line (P:10900).
  expect(heads[0]?.closest('[role="row"]')).not.toHaveClass('border-t-[7px]');
  expect(heads[1]?.closest('[role="row"]')).toHaveClass('border-t-[7px]');
  // The first group of every orchard keeps the 1px line; later ones the 9px white band (P:10892).
  expect(groupRow(table, 'Alma bağı', 0)).not.toHaveClass('border-t-[9px]');
  expect(groupRow(table, 'Şaftalı bağı')).toHaveClass('border-t-[9px]');
  expect(groupRow(table, 'Üzüm bağı')).not.toHaveClass('border-t-[9px]');
  expect(groupRow(table, 'Alma bağı', 1)).toHaveClass('border-t-[9px]');
  expect(within(table).getByText('2 parsel · 7,5 ha · 25 072 ağac')).toBeInTheDocument();
  expect(within(table).getAllByText('1-ci kvartal').length).toBeGreaterThan(0);
  expect(within(table).getAllByText('1-ci parsel').length).toBeGreaterThan(0);
  // Organisation-level labels keep the base word (Q110 open, default a applied).
  expect(within(table).getAllByRole('columnheader')[0]).toHaveTextContent('Kvartal');
});

test('B-12: a row links to its kvartal', async () => {
  openAll('sahib@shoomla.az');
  const table = await findTable();
  const links = await within(table).findAllByRole('link', { name: '1-ci parsel' });
  expect(links[0]).toHaveAttribute('href', '/orchards/f2k1');
});

test('B-4: an orchard whose kvartals are all archived has no section and is not counted', async () => {
  for (const parcel of db.parcels) if (parcel.farmId === 'f2') parcel.status = 'ARCHIVED';
  openAll('sahib@shoomla.az');
  const table = await findTable();
  expect(await within(table).findByText('4 kvartal · 11,1 ha · 15 446 ağac')).toBeInTheDocument();
  expect(within(table).getAllByRole('rowheader')).toHaveLength(1);
  expect(await kpiValue('Bağ')).toBe('1');
});

test('B-5: no kvartal in any orchard: zeros, the header row, no empty-orchard card', async () => {
  openAll('bos@shoomla.az');
  // No area: the split reads «—» (BR-186).
  expect(
    await within((await screen.findByText(t('land.kpi.tenure'))).parentElement!).findByText('—'),
  ).toBeInTheDocument();
  expect(await kpiValue('Bağ')).toBe('0');
  const table = await findTable();
  expect(within(table).getAllByRole('row')).toHaveLength(1);
  expect(screen.queryByText(t('land.empty.title', { term: 'kvartal' }))).not.toBeInTheDocument();
  expect(await screen.findByText(t('land.lakes.empty'))).toBeInTheDocument();
});

test('B-6, B-7: one paging budget runs over every orchard; a click opens only its group', async () => {
  openAll('teskilat@shoomla.az');
  const table = await findTable();
  await within(table).findByText('Böyük Bağ');
  const more = () =>
    within(table)
      .getAllByRole('button')
      .map((button) => button.textContent);
  await waitFor(() =>
    expect(more()).toEqual([
      'Göstər — 5 kvartal',
      'Göstər — 5 kvartal',
      'Göstər — 4 kvartal',
      'Göstər — 40 parsel',
      'Göstər — 3 parsel',
    ]),
  );
  await userEvent.click(within(table).getAllByRole('button')[0]!);
  expect(more()).toEqual([
    'Göstər — 5 kvartal',
    'Göstər — 4 kvartal',
    'Göstər — 40 parsel',
    'Göstər — 3 parsel',
  ]);
});

test('B-8: a group opened under one orchard stays open under «Bütün bağlar»', async () => {
  useFarmScopeStore.setState({ selection: 'f4' });
  signInAs('teskilat@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  await userEvent.click(await within(table).findByRole('button', { name: 'Göstər — 4 kvartal' }));
  useFarmScopeStore.setState({ selection: 'all' });
  await waitFor(() =>
    expect(within(screen.getByRole('table')).getByText('Böyük Bağ')).toBeInTheDocument(),
  );
  await waitFor(() =>
    expect(
      within(screen.getByRole('table'))
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual([
      'Göstər — 5 kvartal',
      'Göstər — 5 kvartal',
      'Göstər — 40 parsel',
      'Göstər — 3 parsel',
    ]),
  );
});

test('B-10: the archive lists every orchard and offers no restore', async () => {
  db.parcels.find((parcel) => parcel.id === 'f1k2')!.status = 'ARCHIVED';
  db.parcels.find((parcel) => parcel.id === 'f2k1')!.status = 'ARCHIVED';
  openAll('sahib@shoomla.az');
  const summary = await screen.findByText(t('land.archived.title', { count: 2, term: 'kvartal' }));
  await userEvent.click(summary);
  expect(screen.getByText('Alma bağı · 2-ci kvartal')).toBeInTheDocument();
  expect(screen.getByText('Üzüm bağı · 1-ci parsel')).toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: t('land.archived.restore') }),
  ).not.toBeInTheDocument();
});

test('B-11: the lakes card lists the lakes of every orchard', async () => {
  openAll('sahib@shoomla.az');
  expect(await screen.findByText('Göl №1')).toBeInTheDocument();
  expect(screen.getByText('Göl №2')).toBeInTheDocument();
});

test('B-14: a view role gets the read-only banner, not the all-orchards notice', async () => {
  openAll('baxis@shoomla.az');
  expect(await screen.findByText('Mülkiyyət 36% · İcarə 64%')).toBeInTheDocument();
  expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
  expect(
    screen.queryByText(
      t('land.allFarmsViewOnly', {
        term: 'kvartal',
        Term: 'Kvartal',
        term3: 'seksiya',
        Term3: 'Seksiya',
      }),
    ),
  ).not.toBeInTheDocument();
});

test('B-15 (owner LND-27): Aqronom reads the sections, totals, KPI row, summaries, archive, lakes and links', async () => {
  db.parcels.find((parcel) => parcel.id === 'f1k2')!.status = 'ARCHIVED';
  openAll('aqronom@shoomla.az');
  const table = await findTable();
  expect(await within(table).findByText('2 parsel · 7,5 ha · 25 072 ağac')).toBeInTheDocument();
  expect(within(table).getAllByRole('rowheader')).toHaveLength(2);
  expect(await screen.findByText(t('land.kpi.tenure'))).toBeInTheDocument();
  expect(
    await screen.findByText(t('land.archived.title', { count: 1, term: 'kvartal' }), {
      exact: false,
    }),
  ).toBeInTheDocument();
  expect(await screen.findByText(t('land.lakes.title'))).toBeInTheDocument();
  expect(within(table).getAllByRole('link').length).toBeGreaterThan(0);
  expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
});

test('B-16: one orchard list fails: the ledger shows the error and a retry reads again', async () => {
  let isDown = true;
  server.use(
    http.get(`${v1}/parcels`, ({ request }) =>
      isDown && new URL(request.url).searchParams.get('farmId') === 'f2'
        ? HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 })
        : undefined,
    ),
  );
  openAll('sahib@shoomla.az');
  const retry = await screen.findByRole('button', { name: t('common.actions.retry') });
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  isDown = false;
  await userEvent.click(retry);
  expect(await within(await findTable()).findByText('Şamaxı Bağı')).toBeInTheDocument();
});

test('B-17: the organisation rollup fails: the KPI row shows the error, the ledger stays', async () => {
  server.use(
    http.get(`${v1}/farms/rollup`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
    ),
  );
  openAll('sahib@shoomla.az');
  expect(await within(await findTable()).findByText('Şamaxı Bağı')).toBeInTheDocument();
  expect(
    await screen.findByRole('button', { name: t('common.actions.retry') }),
  ).toBeInTheDocument();
  expect(screen.queryByText(t('land.kpi.tenure'))).not.toBeInTheDocument();
});

test('B-20: a kvartal archived under one orchard is gone from the organisation figures at once', async () => {
  openAll('sahib@shoomla.az');
  expect(await kpiValue('Kvartal')).toBe('8');
  useFarmScopeStore.setState({ selection: 'f1' });
  await userEvent.click(await screen.findByRole('link', { name: '2-ci kvartal' }));
  await userEvent.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
  const dialog = await screen.findByRole('dialog');
  await userEvent.type(within(dialog).getByRole('textbox'), 'sınaq');
  await userEvent.click(within(dialog).getByRole('button', { name: /arxiv|Sil/i }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  useFarmScopeStore.setState({ selection: 'all' });
  await waitFor(async () => expect(await kpiValue('Kvartal')).toBe('7'));
});

// The kvartal URL under «Bütün bağlar» (gate G-1) is the detail itself since B13b: src/test/landAllDetail.test.tsx.

test.each([
  ['the orchard rollup', '/farms/f2'],
  ['the fruit names', '/products'],
])('G-3: %s of one orchard fails: the ledger shows the error and a retry', async (_, path) => {
  let isDown = true;
  server.use(
    http.get(`${v1}${path}`, ({ request }) =>
      isDown && (path !== '/products' || new URL(request.url).searchParams.get('farmId') === 'f2')
        ? HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 })
        : undefined,
    ),
  );
  openAll('sahib@shoomla.az');
  const retry = await screen.findByRole('button', { name: t('common.actions.retry') });
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  isDown = false;
  await userEvent.click(retry);
  const table = await findTable();
  expect(await within(table).findByText('4 parsel · 9,6 ha · 26 422 ağac')).toBeInTheDocument();
  expect(within(table).getByText('Üzüm bağı')).toBeInTheDocument();
});

test('G-6: under «Bütün bağlar» an archive row names its orchard', async () => {
  db.parcels.find((parcel) => parcel.id === 'f1k2')!.status = 'ARCHIVED';
  db.parcels.find((parcel) => parcel.id === 'f2k1')!.status = 'ARCHIVED';
  openAll('sahib@shoomla.az');
  await userEvent.click(
    await screen.findByText(t('land.archived.title', { count: 2, term: 'kvartal' })),
  );
  const row = (text: string) => screen.getByText(text).closest('li');
  expect(row('Alma bağı · 2-ci kvartal')).toHaveTextContent('Quba Bağı');
  expect(row('Üzüm bağı · 1-ci parsel')).toHaveTextContent('Şamaxı Bağı');
});

// Was gate G-6 («no orchard name with one orchard chosen»); S3 B17 I-17: the sub-line «{orchard} · arxivə: {when} · {who}»
// names the orchard always, as the prototype (P:13255 `kv.bag+' · arxivə: '`).
test('B17 I-17: with one orchard chosen the archive row still names its orchard in the sub-line', async () => {
  db.parcels.find((parcel) => parcel.id === 'f1k2')!.status = 'ARCHIVED';
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  await userEvent.click(
    await screen.findByText(t('land.archived.title', { count: 1, term: 'kvartal' })),
  );
  expect(screen.getByText('Alma bağı · 2-ci kvartal').closest('li')).toHaveTextContent(
    /Quba Bağı · arxivə:/,
  );
});

test('B-19: one orchard, «Bütün bağlar» and back: the ledger follows the scope', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const heads = async (count: number) => {
    await waitFor(() =>
      expect(within(screen.getByRole('table')).getAllByRole('rowheader')).toHaveLength(count),
    );
    return within(screen.getByRole('table'))
      .getAllByRole('rowheader')
      .map((head) => head.textContent.slice(0, 9));
  };
  expect(await heads(1)).toEqual(['Quba Bağı']);
  useFarmScopeStore.setState({ selection: 'all' });
  expect(await heads(2)).toEqual(['Quba Bağı', 'Şamaxı Ba']);
  useFarmScopeStore.setState({ selection: 'f2' });
  expect(await heads(1)).toEqual(['Şamaxı Ba']);
});

test('G-9: while the fruit names of one orchard are still on their way the ledger waits, no «— bağı» heading', async () => {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.get(`${v1}/products`, async ({ request }) => {
      if (new URL(request.url).searchParams.get('farmId') === 'f2') await held;
      return undefined;
    }),
  );
  openAll('sahib@shoomla.az');
  expect(await screen.findByText('Mülkiyyət 36% · İcarə 64%')).toBeInTheDocument();
  await waitFor(() => expect(db.parcels.length).toBeGreaterThan(0));
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(screen.queryByText('— bağı')).not.toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  release();
  expect(await within(await findTable()).findByText('Üzüm bağı')).toBeInTheDocument();
});
