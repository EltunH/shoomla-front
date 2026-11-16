import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

/** The save once it is on: it waits for the preview answer for the form as typed (D5, P:13427). */
async function clickSave(
  user: ReturnType<typeof renderApp>['user'],
  drawer: HTMLElement,
  name = d('create'),
) {
  const save = within(drawer).getByRole('button', { name });
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
}

// A3-PD slice D3 behaviour table (docs/inventory/drafts/plantings-drawer-ranges.md, map wiki/prototype/Planting
// Drawer Logic.md §3, §4, §6, §8): range lines, per-range «sort/tarix fərqləndir», the save of its groups, the strip.
// Mock f1k1 = the owner's «Alma bağı · 1-ci kvartal»: 84 rows, 70 trees a row; Golden 1-9 11-19 21-29 31-39 41-59
// 76-84, Rozblov 10 20 30 40, Fuji 60-75. Mock f2k4 «Alma bağı · 2-ci parsel» (Şamaxı Bağı): 20 free rows, Golden only.
const t = i18n.t.bind(i18n);
const d = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(
    `plantings.drawer.${key}` as never,
    { ...BASE_TERMS, ...options } as never,
  ) as unknown as string;
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const field = (drawer: HTMLElement, label: string) =>
  within(drawer).getByLabelText(new RegExp(`^${escape(label)}\\s*\\*?$`));
type User = ReturnType<typeof renderApp>['user'];

async function openHeader(email = 'sahib@shoomla.az') {
  signInAs(email);
  const rendered = renderApp(MODULE_PATHS.plantings);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  await rendered.user.click(screen.getByRole('button', { name: t('plantings.add') }));
  const drawer = await screen.findByRole('dialog', { name: d('newTitle') });
  return { ...rendered, drawer };
}

async function pick(user: User, drawer: HTMLElement, label: string, option: string, nth = 0) {
  await user.click(within(drawer).getAllByLabelText(label)[nth]!);
  await user.click(await within(drawer).findByRole('option', { name: option }));
}

/** Fill range `i`: from, to and trees per row ('' clears; undefined leaves it). */
async function range(
  user: User,
  drawer: HTMLElement,
  i: number,
  from?: string,
  to?: string,
  perRow?: string,
) {
  const fill = async (label: string, value: string | undefined) => {
    if (value === undefined) return;
    const input = within(drawer).getAllByLabelText(label)[i]!;
    await user.clear(input);
    if (value) await user.type(input, value);
  };
  await fill(d('fromRow'), from);
  await fill(d('toRow'), to);
  await fill(d('treesPerRow'), perRow);
}

const perRowInput = (drawer: HTMLElement, i = 0) =>
  within(drawer).getAllByLabelText(d('treesPerRow'))[i]!;
const toggles = (drawer: HTMLElement) =>
  within(drawer).getAllByRole('button', {
    name: new RegExp(`^(${escape(d('diffOn'))}|${escape(d('diffOff'))})$`),
  });
const strip = (drawer: HTMLElement) => within(drawer).getByRole('list', { name: d('stripLabel') });
const segments = (drawer: HTMLElement) =>
  within(strip(drawer))
    .queryAllByRole('listitem')
    .map((item) => `${item.getAttribute('title')} ${item.style.backgroundColor}`);

async function toF2k4(user: User, drawer: HTMLElement) {
  await user.selectOptions(field(drawer, d('farm')), 'Şamaxı Bağı');
  await within(drawer).findByDisplayValue('Üzüm bağı · 1-ci parsel');
  await pick(user, drawer, 'Parsel', 'Alma bağı · 2-ci parsel');
  await waitFor(() => expect(field(drawer, d('variety'))).toHaveDisplayValue('Golden'));
}

test('label counts the kvartal rows, 0 with no kvartal (P:5021)', async () => {
  const { drawer } = await openHeader();
  expect(within(drawer).getByText(d('rangesCount', { count: 84 }))).toBeInTheDocument();
});

test('label and strip with no kvartal: 0 rows, no segment, axis «cərgə 0» (P:5021, P:5060)', async () => {
  const { drawer } = await openHeader('yeni@shoomla.az');
  expect(within(drawer).getByText(d('rangesCount', { count: 0 }))).toBeInTheDocument();
  expect(segments(drawer)).toEqual([]);
  expect(within(drawer).getByText(d('axisTo', { count: 0 }))).toBeInTheDocument();
});

test('a reversed range is red with its warning at once; a half or ordered range is not (P:13294-13295)', async () => {
  const { user, drawer } = await openHeader();
  await range(user, drawer, 0, '9', '3');
  expect(within(drawer).getByText(d('rangeReversed'))).toBeInTheDocument();
  expect(within(drawer).getByLabelText(d('toRow'))).toHaveAttribute('aria-invalid', 'true');
  for (const [from, to] of [
    ['5', '5'],
    ['3', '9'],
    ['9', ''],
    ['', '3'],
  ] as const) {
    await range(user, drawer, 0, from, to);
    expect(within(drawer).queryByText(d('rangeReversed'))).toBeNull();
  }
});

test('trees per row placeholder: «avto 70» from the geometry, «avto —» with nothing to count (P:13296-13299)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Golden');
  await waitFor(() =>
    expect(perRowInput(drawer)).toHaveAttribute(
      'placeholder',
      d('treesPerRowAuto', { value: '—' }),
    ),
  );
  for (const [from, to, shown] of [
    ['1', '5', '70'],
    ['9', '3', '—'],
    ['0', '5', '70'],
    ['80', '99', '70'],
    ['5', '', '70'],
  ] as const) {
    await range(user, drawer, 0, from, to);
    await waitFor(() =>
      expect(perRowInput(drawer)).toHaveAttribute(
        'placeholder',
        d('treesPerRowAuto', { value: shown }),
      ),
    );
  }
});

test('a range on rows of another sort asks for a count: amber «ağac sayını yazın!» (P:13404-13408)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Golden');
  await range(user, drawer, 0, '1', '5');
  await user.click(within(drawer).getByRole('button', { name: d('addRange') }));
  await range(user, drawer, 1, '6', '9');
  await user.click(toggles(drawer)[1]!);
  await pick(user, drawer, d('rangeVariety'), 'Gala');
  await waitFor(() =>
    expect(perRowInput(drawer, 1)).toHaveAttribute('placeholder', d('treesPerRowNeed')),
  );
  expect(perRowInput(drawer, 0)).toHaveAttribute(
    'placeholder',
    d('treesPerRowAuto', { value: '70' }),
  );
});

test('remove only with two or more ranges; «İnterval əlavə et» adds an empty one (P:13303-13304, P:13314)', async () => {
  const { user, drawer } = await openHeader();
  expect(within(drawer).queryByRole('button', { name: d('removeRange') })).toBeNull();
  await range(user, drawer, 0, '1', '2');
  await user.click(within(drawer).getByRole('button', { name: d('addRange') }));
  await user.click(within(drawer).getByRole('button', { name: d('addRange') }));
  expect(within(drawer).getAllByLabelText(d('fromRow'))).toHaveLength(3);
  expect(within(drawer).getAllByRole('button', { name: d('removeRange') })).toHaveLength(3);
  await range(user, drawer, 1, '6');
  await user.click(within(drawer).getAllByRole('button', { name: d('removeRange') })[0]!);
  await user.click(within(drawer).getAllByRole('button', { name: d('removeRange') })[1]!);
  expect(
    within(drawer)
      .getAllByLabelText(d('fromRow'))
      .map((input) => (input as HTMLInputElement).value),
  ).toEqual(['6']);
  expect(within(drawer).queryByRole('button', { name: d('removeRange') })).toBeNull();
});

test('help text names «sort/tarix fərqləndir» in bold (P:5054)', async () => {
  const { drawer } = await openHeader();
  const bold = within(drawer).getByText('«sort/tarix fərqləndir»');
  expect(bold.tagName).toBe('B');
  expect(bold.parentElement).toHaveTextContent(/hər sort ayrıca qeyd kimi saxlanır\.$/);
});

test('«sort/tarix fərqləndir»: the line, its picker without «Əsas sort», and on/off clearing (P:13306-13309)', async () => {
  const { user, drawer } = await openHeader();
  expect(toggles(drawer).map((button) => button.textContent)).toEqual([d('diffOn')]);
  await user.click(toggles(drawer)[0]!);
  expect(toggles(drawer)[0]).toHaveTextContent(d('diffOff'));
  expect(within(drawer).getByLabelText(d('rangeDate'))).toBeInTheDocument();
  expect(within(drawer).getByLabelText(d('rangeAge'))).toHaveAttribute(
    'placeholder',
    d('rangeAgePlaceholder'),
  );
  await user.click(within(drawer).getByLabelText(d('rangeVariety')));
  expect(
    within(within(drawer).getByRole('listbox'))
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual(['Golden', 'Fuji', 'Gala', 'Rozblov', d('otherVariety')]);
  await user.click(within(drawer).getByRole('option', { name: 'Gala' }));
  expect(within(drawer).getByLabelText(d('rangeVariety'))).toHaveDisplayValue('Gala');
  await user.type(within(drawer).getByLabelText(d('rangeAge')), '3');

  await user.click(toggles(drawer)[0]!);
  expect(within(drawer).queryByLabelText(d('rangeVariety'))).toBeNull();
  await user.click(toggles(drawer)[0]!);
  expect(within(drawer).getByLabelText(d('rangeVariety'))).toHaveDisplayValue('');
  expect(within(drawer).getByLabelText(d('rangeAge'))).toHaveValue('');
});

test('«Digər sort…» in a range opens its «sort adı» field (P:5043-5045)', async () => {
  const { user, drawer } = await openHeader();
  await user.click(toggles(drawer)[0]!);
  expect(within(drawer).queryByPlaceholderText(d('rangeCustomPlaceholder'))).toBeNull();
  await pick(user, drawer, d('rangeVariety'), d('otherVariety'));
  expect(within(drawer).getByPlaceholderText(d('rangeCustomPlaceholder'))).toBeInTheDocument();
});

test('a range age that is not a whole number is refused at once (OQ-33 b, P:13318)', async () => {
  const { user, drawer } = await openHeader();
  await user.click(toggles(drawer)[0]!);
  await user.type(within(drawer).getByLabelText(d('rangeAge')), '1.5');
  expect(await within(drawer).findByText(t('validation.nonNegativeWhole'))).toBeInTheDocument();
});

test('save: each sort, date and age group becomes its own planting (P:13470-13483, AN-137)', async () => {
  const { user, drawer } = await openHeader();
  await toF2k4(user, drawer);
  await range(user, drawer, 0, '1', '5');
  await user.click(toggles(drawer)[0]!);
  await user.type(within(drawer).getByLabelText(d('rangeAge')), '3');
  await user.click(within(drawer).getByRole('button', { name: d('addRange') }));
  await range(user, drawer, 1, '6', '9');
  await user.click(toggles(drawer)[1]!);
  const date = within(drawer).getAllByLabelText(d('rangeDate'))[1]!;
  await user.clear(date);
  await user.type(date, '2025-04-01');
  await clickSave(user, drawer);
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  const saved = db.plantings
    .filter((item) => item.parcelId === 'f2k4')
    .map((item) => ({
      rows: item.rowRanges.map((r) => `${r.fromRow}-${r.toRow}`),
      age: item.treeAge,
      date: item.plantDate,
    }));
  expect(saved).toHaveLength(2);
  expect(saved[0]).toMatchObject({ rows: ['1-5'], age: 3 });
  expect(saved[1]).toMatchObject({ rows: ['6-9'], age: 1, date: '2025-04-01' });
});

test('save: two overlapping ranges of one key are one planting, rows once (P:13474-13477)', async () => {
  const { user, drawer } = await openHeader();
  await toF2k4(user, drawer);
  await range(user, drawer, 0, '1', '5');
  await user.click(within(drawer).getByRole('button', { name: d('addRange') }));
  await range(user, drawer, 1, '4', '8');
  await clickSave(user, drawer);
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  const saved = db.plantings.filter((item) => item.parcelId === 'f2k4');
  expect(saved.map((item) => item.rowRanges.map((r) => `${r.fromRow}-${r.toRow}`))).toEqual([
    ['1-8'],
  ]);
});

test('strip: other plantings in their sort colour, the chosen rows red when the sort is already there (P:13429-13436)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Golden');
  await range(user, drawer, 0, '1', '5');
  await waitFor(() => expect(segments(drawer)[0]).toBe('cərgə 1–5 rgb(220, 38, 38)'));
  expect(segments(drawer).slice(1, 4)).toEqual([
    'cərgə 6–9 rgb(22, 163, 74)',
    'cərgə 10 rgb(239, 68, 68)',
    'cərgə 11–19 rgb(22, 163, 74)',
  ]);
  expect(segments(drawer)).toContain('cərgə 60–75 rgb(245, 158, 11)');
  expect(within(drawer).getByText(d('axisTo', { count: 84 }))).toBeInTheDocument();
  // A reversed range selects nothing.
  await range(user, drawer, 0, '9', '3');
  await waitFor(() => expect(segments(drawer)[0]).toBe('cərgə 1–9 rgb(22, 163, 74)'));
});

test('strip: rows two ranges claim with different counts are red (mix, P:13331, P:13430)', async () => {
  const { user, drawer } = await openHeader();
  await toF2k4(user, drawer);
  await range(user, drawer, 0, '1', '5');
  await user.click(within(drawer).getByRole('button', { name: d('addRange') }));
  await range(user, drawer, 1, '4', '8', '3');
  await waitFor(() => expect(segments(drawer)).toContain('cərgə 4–5 rgb(220, 38, 38)'));
  expect(segments(drawer).at(-1)).toBe('cərgə 9–20 rgb(226, 232, 240)');
});

test('edit opens with the planting ranges and every toggle off (P:13550)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1`);
  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
  await user.click(within(panel).getAllByRole('button', { name: /Golden/ })[0]!);
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.edit') }));
  const drawer = await screen.findByRole('dialog', { name: d('editTitle') });
  expect(within(drawer).getAllByLabelText(d('fromRow'))).toHaveLength(6);
  expect(toggles(drawer).every((button) => button.textContent === d('diffOn'))).toBe(true);
});

test('the kept draft keeps a range override (OQ-30 a, P:13545)', async () => {
  const { user, drawer } = await openHeader();
  await user.click(toggles(drawer)[0]!);
  await user.type(within(drawer).getByLabelText(d('rangeAge')), '3');
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.cancel') }));
  await user.click(screen.getByRole('button', { name: t('plantings.add') }));
  const again = await screen.findByRole('dialog', { name: d('newTitle') });
  expect(toggles(again)[0]).toHaveTextContent(d('diffOff'));
  expect(within(again).getByLabelText(d('rangeAge'))).toHaveValue('3');
});

// ---- Gate round 1 (docs/inventory/gates/plantings-drawer-ranges.md) ----

test('G-1: the row count of the label is its own grey part (P:5021)', async () => {
  const { drawer } = await openHeader();
  const count = within(drawer).getByText(d('rangesCount', { count: 84 }));
  expect(count.tagName).toBe('SPAN');
  expect(count).toHaveClass('text-subtle', 'font-medium');
  expect(
    within(drawer).getByRole('group', {
      name: `${d('rangesTitle')} ${d('rangesCount', { count: 84 })}`,
    }),
  ).toBeInTheDocument();
});

test('G-2: the remove button is the 32px bordered white button of the prototype (P:5033)', async () => {
  const { user, drawer } = await openHeader();
  await user.click(within(drawer).getByRole('button', { name: d('addRange') }));
  const remove = within(drawer).getAllByRole('button', { name: d('removeRange') })[0]!;
  expect(remove).toHaveClass('size-8', 'border', 'border-border', 'bg-surface', 'rounded-lg');
  expect(remove.querySelector('svg')).toHaveClass('text-subtle');
});

test('G-5: a kvartal or product change clears a range sort of the old product (P:13309, P:13451)', async () => {
  const bodies: { parcelId: string; rowRanges: { varietyId: string | null }[] }[] = [];
  // MSW listeners return void: the body is read in a promise the listener does not hand back.
  const onRequest = ({ request }: { request: Request }) => {
    if (request.url.endsWith('/plantings/preview'))
      void request
        .clone()
        .json()
        .then((body) => bodies.push(body as (typeof bodies)[number]));
  };
  server.events.on('request:start', onRequest);
  try {
    const { user, drawer } = await openHeader();
    await range(user, drawer, 0, '1', '3');
    await user.click(toggles(drawer)[0]!);
    await pick(user, drawer, d('rangeVariety'), 'Gala');
    await pick(user, drawer, d('parcel'), 'Şaftalı bağı · 1-ci kvartal');
    await waitFor(() => expect(bodies.some((body) => body.parcelId === 'f1k4')).toBe(true));
    expect(
      bodies.filter((body) => body.parcelId === 'f1k4').map((body) => body.rowRanges[0]?.varietyId),
    ).toEqual([null]);
    expect(within(drawer).getByLabelText(d('rangeVariety'))).toHaveDisplayValue('');
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
});

test('G-6: after a remove the range never shows the answer of the range that was there (P:13404-13408)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Golden');
  await range(user, drawer, 0, '9', '12');
  await user.click(within(drawer).getByRole('button', { name: d('addRange') }));
  await range(user, drawer, 1, '41', '44');
  await waitFor(() =>
    expect(perRowInput(drawer, 0)).toHaveAttribute('placeholder', d('treesPerRowNeed')),
  );
  await waitFor(() =>
    expect(perRowInput(drawer, 1)).toHaveAttribute(
      'placeholder',
      d('treesPerRowAuto', { value: '70' }),
    ),
  );
  await user.click(within(drawer).getAllByRole('button', { name: d('removeRange') })[0]!);
  expect(perRowInput(drawer, 0)).not.toHaveAttribute('placeholder', d('treesPerRowNeed'));
  await waitFor(() =>
    expect(perRowInput(drawer, 0)).toHaveAttribute(
      'placeholder',
      d('treesPerRowAuto', { value: '70' }),
    ),
  );
});

test('G-7: neighbouring segments of one colour are one segment, as the prototype joins on colour (P:13434)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Golden');
  await user.selectOptions(field(drawer, d('scope')), '1');
  await range(user, drawer, 0, '1', '5');
  await user.click(within(drawer).getByRole('button', { name: d('addRange') }));
  await range(user, drawer, 1, '9', '12');
  // Section 1 holds no planting of its own (whole-row Golden is carved): the chosen rows take Golden's colour, so with
  // the Golden rows 6-8 and 13-19 they are one green run; the answer is in when the section's 35 a row shows.
  await waitFor(() =>
    expect(perRowInput(drawer, 1)).toHaveAttribute(
      'placeholder',
      d('treesPerRowAuto', { value: '35' }),
    ),
  );
  expect(segments(drawer)[0]).toBe('cərgə 1–19 rgb(22, 163, 74)');
});

test('G-8: the rows of a save conflict read as the prototype writes them, «4–5» (P:13335, P:8902)', async () => {
  const { user, drawer } = await openHeader();
  await toF2k4(user, drawer);
  await range(user, drawer, 0, '1', '5');
  await user.click(within(drawer).getByRole('button', { name: d('addRange') }));
  await range(user, drawer, 1, '4', '8', '3');
  // The mix banner names the rows before any save, and the save stays grey (D4 I-9, D5 P:13427).
  expect(await within(drawer).findByText(d('errors.mix', { rows: '4–5' }))).toBeInTheDocument();
  expect(within(drawer).getByRole('button', { name: d('create') })).toBeDisabled();
});

test('G-9: a future range date is marked on that range, not on «Əkim tarixi» (R-17)', async () => {
  const { user, drawer } = await openHeader();
  await toF2k4(user, drawer);
  await range(user, drawer, 0, '1', '5');
  await user.click(toggles(drawer)[0]!);
  const date = within(drawer).getByLabelText(d('rangeDate'));
  await user.clear(date);
  await user.type(date, '2099-01-01');
  await clickSave(user, drawer);
  await waitFor(() =>
    expect(within(drawer).getByLabelText(d('rangeDate'))).toHaveAttribute('aria-invalid', 'true'),
  );
  expect(field(drawer, d('plantDate'))).not.toHaveAttribute('aria-invalid', 'true');
  expect(within(drawer).getByText(d('errors.futureDate'))).toBeInTheDocument();
});

test('G-10: rows of two lengths read «avto 30–50»; a row too short for the section «avto 0» (P:13296-13299)', async () => {
  const { user, drawer } = await openHeader();
  await toF2k4(user, drawer);
  await range(user, drawer, 0, '9', '12');
  await waitFor(() =>
    expect(perRowInput(drawer)).toHaveAttribute(
      'placeholder',
      d('treesPerRowAuto', { value: '30–50' }),
    ),
  );
  await user.selectOptions(field(drawer, d('scope')), '2');
  await range(user, drawer, 0, '12', '12');
  await waitFor(() =>
    expect(perRowInput(drawer)).toHaveAttribute(
      'placeholder',
      d('treesPerRowAuto', { value: '0' }),
    ),
  );
});

test('G-11: «İnterval əlavə et» darkens on hover like the prototype ghost buttons (P:34)', async () => {
  const { drawer } = await openHeader();
  expect(within(drawer).getByRole('button', { name: d('addRange') })).toHaveClass(
    'hover:brightness-[0.955]',
  );
});

test('G-3 (owner OQ-34 a): an empty range is skipped, a half range is that row, «0» a row is automatic (P:13320-13325)', async () => {
  const { user, drawer } = await openHeader();
  await toF2k4(user, drawer);
  await range(user, drawer, 0, '3', '', '0');
  await user.click(within(drawer).getByRole('button', { name: d('addRange') }));
  await user.click(within(drawer).getByRole('button', { name: d('addRange') }));
  await range(user, drawer, 2, '', '6');
  await clickSave(user, drawer);
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  const saved = db.plantings.filter((item) => item.parcelId === 'f2k4');
  expect(saved.map((item) => item.rowRanges)).toEqual([
    [
      { fromRow: 3, toRow: 3 },
      { fromRow: 6, toRow: 6 },
    ],
  ]);
});

test('G-3 (owner OQ-34 a): with every range empty the save stays grey and nothing is saved', async () => {
  const { user, drawer } = await openHeader();
  await toF2k4(user, drawer);
  const save = within(drawer).getByRole('button', { name: d('create') });
  expect(save).toBeDisabled();
  await user.click(save);
  expect(db.plantings.filter((item) => item.parcelId === 'f2k4')).toEqual([]);
});

// ---- Gate round 2, closed by the builder (docs/inventory/gates/plantings-drawer-ranges.closeout.md) ----

test('R2-1: a kvartal of the same product keeps the range sort (P:13451)', async () => {
  const { user, drawer } = await openHeader();
  await range(user, drawer, 0, '1', '3');
  await user.click(toggles(drawer)[0]!);
  await pick(user, drawer, d('rangeVariety'), 'Gala');
  await pick(user, drawer, d('parcel'), 'Alma bağı · 2-ci kvartal');
  expect(within(drawer).getByLabelText(d('rangeVariety'))).toHaveDisplayValue('Gala');
  await pick(user, drawer, d('product'), 'Alma');
  expect(within(drawer).getByLabelText(d('rangeVariety'))).toHaveDisplayValue('Gala');
});

test('R2-2: after a section or kvartal change no answer of the old form shows (P:13404-13408, P:13428-13436)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Golden');
  await range(user, drawer, 0, '9', '12');
  await waitFor(() =>
    expect(perRowInput(drawer)).toHaveAttribute('placeholder', d('treesPerRowNeed')),
  );
  await user.selectOptions(field(drawer, d('scope')), '1');
  expect(perRowInput(drawer)).not.toHaveAttribute('placeholder', d('treesPerRowNeed'));
  await waitFor(() =>
    expect(perRowInput(drawer)).toHaveAttribute(
      'placeholder',
      d('treesPerRowAuto', { value: '35' }),
    ),
  );
  expect(segments(drawer)).toContain('cərgə 60–75 rgb(245, 158, 11)');
  await pick(user, drawer, d('parcel'), 'Alma bağı · 2-ci kvartal');
  expect(segments(drawer)).not.toContain('cərgə 60–75 rgb(245, 158, 11)');
  await waitFor(() => expect(segments(drawer)).toContain('cərgə 45–60 rgb(14, 165, 233)'));
});

test('R2-2: a mode card click keeps the strip (the mode reads only the sapling stock)', async () => {
  const { user, drawer } = await openHeader();
  await pick(user, drawer, d('variety'), 'Golden');
  await range(user, drawer, 0, '1', '5');
  await waitFor(() => expect(segments(drawer)[0]).toBe('cərgə 1–5 rgb(220, 38, 38)'));
  await user.click(
    within(drawer).getByRole('button', { name: new RegExp(`^${escape(d('modeNew'))}`) }),
  );
  expect(segments(drawer)[0]).toBe('cərgə 1–5 rgb(220, 38, 38)');
});
