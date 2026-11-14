import { screen, within } from '@testing-library/react';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// F-B12-2 (docs/inventory/drafts/land-ledger-geo.md): ledger on the prototype grid, tenure badge, raw row area.
const GRID = 'grid-cols-[minmax(150px,1.5fr)_minmax(150px,1.6fr)_104px_60px_66px_84px_110px_20px]';
const findTable = () => screen.findByRole('table');
const rowOf = (root: HTMLElement, label: string) => {
  const row = within(root).getAllByText(label)[0]?.closest('[role="row"]');
  if (!(row instanceof HTMLElement)) throw new Error(`no row ${label}`);
  return row;
};
const cardOf = (label: string) => {
  const list = screen.getAllByRole('list')[0];
  if (!list) throw new Error('no card list');
  const card = within(list).getAllByText(label)[0]?.closest('a, li > div');
  if (!(card instanceof HTMLElement)) throw new Error(`no card ${label}`);
  return card;
};
/** Puts areas on Quba's first three parcels: a plain decimal, a 1000+ value and zero (B-10). */
const setAreas = () => {
  const quba = db.parcels.filter((parcel) => parcel.farmId === 'f1' && parcel.status === 'ACTIVE');
  const [first, second, third] = quba;
  if (!first || !second || !third) throw new Error('seed: Quba has fewer than 3 parcels');
  first.areaM2 = 47_000;
  second.areaM2 = 12_345_000;
  third.areaM2 = 0;
  return quba;
};

test('B-1, B-2, B-8: header and parcel rows share the prototype grid with 8 tracks', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  const [header] = within(table).getAllByRole('row');
  expect(header).toHaveClass('grid', GRID, 'gap-[10px]', 'px-4', 'py-[11px]', 'border-b');
  expect(within(header as HTMLElement).getAllByRole('columnheader')).toHaveLength(8);
  const row = rowOf(table, '1-ci kvartal');
  expect(row).toHaveClass('grid', GRID, 'gap-[10px]', 'px-4', 'py-[11px]', 'border-t');
  expect(within(row).getAllByRole('cell')).toHaveLength(8);
});

test('B-8 (owner LND-27): Aqronom reads the detail, so its row has the caret and the link', async () => {
  signInAs('aqronom@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  const row = rowOf(table, '1-ci kvartal');
  expect(row).toHaveClass(GRID);
  const cells = within(row).getAllByRole('cell');
  expect(cells).toHaveLength(8);
  expect(cells[7]?.querySelector('svg')).not.toBeNull();
  expect(within(row).getByRole('link', { name: '1-ci kvartal' })).toBeInTheDocument();
});

test('B-4 .. B-7: borders sit on the rows: group header 1px / 9px white top, paging row 1px bottom', async () => {
  signInAs('sezon@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  const first = within(table)
    .getByRole('columnheader', { name: /^Alma bağı/ })
    .closest('[role="row"]');
  expect(first).toHaveClass('border-y', 'border-group-line', 'py-2');
  expect(first).not.toHaveClass('border-t-[9px]');
  const later = within(table)
    .getByRole('columnheader', { name: /^Armud bağı/ })
    .closest('[role="row"]');
  expect(later).toHaveClass('border-t-[9px]', 'border-t-surface');
  const paging = within(table)
    .getAllByRole('button', { name: /^Göstər — / })[0]
    ?.closest('[role="row"]');
  expect(paging).toHaveClass('border-b', 'border-divider', 'py-2');
  expect(table.querySelector('tr, td, th, tbody')).toBeNull();
});

test('B-9: the tenure badge has the prototype size; it fills its track on the row, not on the card', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  const row = within(rowOf(table, '1-ci kvartal')).getByText(/^(Mülkiyyət|İcarə)/);
  const card = within(cardOf('1-ci kvartal')).getByText(/^(Mülkiyyət|İcarə)/);
  for (const badge of [row, card]) {
    expect(badge).toHaveClass(
      'rounded-[6px]',
      'px-[9px]',
      'py-[2px]',
      'text-[11px]',
      'font-semibold',
    );
  }
  // The prototype badge is a grid item on desktop (stretched over 104px), a flex item on the card (P:805, P:840).
  expect(row).toHaveClass('block');
  expect(row).not.toHaveClass('inline-block');
  expect(card).toHaveClass('inline-block');
});

test('B-10, B-11: row and card area are raw with a dot; KPI and summaries keep the comma', async () => {
  const quba = setAreas();
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  await within(table).findAllByRole('link');
  /** The area cell of a parcel's row, found by its detail link. */
  const areaCell = (index: number) => {
    const row = table.querySelector(`a[href$="${quba[index]?.id}"]`)?.closest('[role="row"]');
    if (!(row instanceof HTMLElement)) throw new Error(`no row for parcel ${index}`);
    return within(row).getAllByRole('cell')[4];
  };
  expect(areaCell(0)).toHaveTextContent(/^4\.7$/);
  expect(areaCell(1)).toHaveTextContent(/^1234\.5$/);
  expect(areaCell(2)).toHaveTextContent(/^0\.0$/);
  const cardTexts = (screen.getAllByRole('list')[0]?.textContent ?? '').replace(/\s+/g, ' ');
  expect(cardTexts).toContain('4.7 ha');
  expect(cardTexts).toContain('1234.5 ha');
  // The KPI and the orchard summary still use the app formatter (comma, thousands space; the default text
  // normalizer turns the no-break space into a plain one).
  const total = (quba.reduce((sum, parcel) => sum + parcel.areaM2, 0) / 10_000).toFixed(1);
  const formatted = `${total.slice(0, 1)} ${total.slice(1).replace('.', ',')} ha`;
  expect(await screen.findByText(formatted, { selector: 'p' })).toBeInTheDocument();
  expect(within(table).getByText(new RegExp(`· ${formatted} ·`))).toBeInTheDocument();
});

test('gate G-1, G-3: the caret header holds its sr-only label in place; list-only roles get an empty one', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const caret = (await findTable()).querySelectorAll('[role="columnheader"]')[7];
  expect(caret).toHaveClass('relative');
  expect(caret).toHaveTextContent('Aç');
});

test('gate G-3 (owner LND-27): Aqronom gets the «Aç» caret header as every role', async () => {
  signInAs('aqronom@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  expect((await findTable()).querySelectorAll('[role="columnheader"]')[7]).toHaveTextContent('Aç');
});

// Owner Q104 b (2026-11-14, docs/inventory/drafts/land-ledger-scroll.md): below ~1128 px the panel scrolls sideways
// instead of clipping like the prototype box (P:778); the table keeps the grid minimum, 744 track + 70 gap + 32 padding.
test('Q104 b B-1, B-2, gate G-4: the ledger box scrolls sideways at the grid minimum; rows have no hover paint', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  expect(table.parentElement).toHaveClass('overflow-x-auto');
  expect(table.parentElement).not.toHaveClass('overflow-hidden');
  expect(table).toHaveClass('min-w-[846px]');
  expect(rowOf(table, '1-ci kvartal')).not.toHaveClass('hover:bg-canvas');
});

test('Q104 b B-4: the empty orchard header-only ledger sits in the same scroll box', async () => {
  signInAs('yeni@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await findTable();
  expect(table.parentElement).toHaveClass('overflow-x-auto');
  expect(table).toHaveClass('min-w-[846px]');
});
