import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 F2c (inventory docs/inventory/fieldwork-term-plan-f2c.md, owner Q128 / Q138 a / Q149 a / Q151 a / Q159 a):
// the plan drawer «Yeni əməliyyat» names its orchard's own term with no case ending. Seed: Quba f1 base «Kvartal»,
// Şamaxı f2 «Parsel» (f2k1 «Üzüm bağı · 1-ci parsel» with planted varieties); teskilat@ «Bütün bağlar» plans for
// its first orchard f4 (FieldWorkView `planFarmId`).
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
type User = ReturnType<typeof renderApp>['user'];

async function openDrawer(selection: string, email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  const rendered = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  await rendered.user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  return { ...rendered, drawer };
}

/** Search picker: focus opens the list, a click on the option picks. */
async function pick(user: User, combobox: HTMLElement, option: string | RegExp) {
  await user.click(combobox);
  await user.click(await within(combobox.parentElement!).findByRole('option', { name: option }));
}

/** I-1 .. I-5, I-7, I-8: the parcel card texts of the first line. */
async function cardTexts(drawer: HTMLElement) {
  // The heading is the card's h3: its own text (I-1) and the hint span (I-2).
  const heading = await waitFor(() => {
    const found = [...drawer.querySelectorAll('h3')].find((h) =>
      /^— (hər|each) .+: (əməliyyat|task) \+ plan$/.test(
        plain(h.querySelector('span')?.textContent),
      ),
    );
    if (!found) throw new Error('no parcel card heading');
    return found;
  });
  const kvInput = [...drawer.querySelectorAll<HTMLInputElement>('input[role="combobox"]')].find(
    (input) => input.id.includes('-kv-'),
  )!;
  const rows = [...drawer.querySelectorAll<HTMLInputElement>('input')].find((input) =>
    input.name.endsWith('.rows'),
  )!;
  return {
    heading: plain(
      [...heading.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent)
        .join(''),
    ),
    hint: plain(heading.querySelector('span')?.textContent),
    pickerLabel: plain(drawer.querySelector(`label[for="${kvInput.id}"]`)?.textContent),
    placeholder: kvInput.getAttribute('placeholder'),
    // label → picker cell → the line's first row, whose last child is the remove button.
    remove: drawer
      .querySelector(`label[for="${kvInput.id}"]`)!
      .parentElement!.parentElement!.lastElementChild?.getAttribute('aria-label'),
    rows: [rows.getAttribute('placeholder'), rows.getAttribute('aria-label')],
    add: plain(heading.closest('section')!.querySelector(':scope > button')?.textContent),
  };
}

test('Quba (base): I-1 .. I-8 read «Kvartal» with no plural hint or case ending', async () => {
  const { drawer } = await openDrawer('f1');
  expect(await cardTexts(drawer)).toEqual({
    heading: 'Kvartal',
    hint: '— hər kvartal: əməliyyat + plan',
    pickerLabel: 'kvartal seçin',
    placeholder: 'kvartal axtar…',
    remove: 'Kvartal sətrini sil',
    rows: ['cərgə — məs. 1-10 (boş = bütün kvartal)', 'cərgə — məs. 1-10 (boş = bütün kvartal)'],
    add: 'Kvartal əlavə et',
  });
});

test('Şamaxı («Parsel»): I-1 .. I-10 name «parsel», no «kvartal» word in the drawer', async () => {
  const { user, drawer } = await openDrawer('f2');
  expect(await cardTexts(drawer)).toEqual({
    heading: 'Parsel',
    hint: '— hər parsel: əməliyyat + plan',
    pickerLabel: 'parsel seçin',
    placeholder: 'parsel axtar…',
    remove: 'Parsel sətrini sil',
    rows: ['cərgə — məs. 1-10 (boş = bütün parsel)', 'cərgə — məs. 1-10 (boş = bütün parsel)'],
    add: 'Parsel əlavə et',
  });
  // I-6: the variety list of a planted parcel.
  await pick(
    user,
    within(drawer).getByRole('combobox', { name: 'parsel seçin' }),
    /Üzüm bağı · 1-ci parsel/,
  );
  await user.click(
    within(drawer).getByRole('button', {
      name: t('fieldWork.plan.varieties', { list: t('fieldWork.plan.allVarieties') }),
    }),
  );
  expect(
    within(drawer).getByRole('button', { name: 'Bütün sortlar (bütün parsel)' }),
  ).toBeInTheDocument();
  // I-9 / I-10: a second line; the Sahib sees money, so the note carries the preview share once it is in.
  await user.click(within(drawer).getByRole('button', { name: 'Parsel əlavə et' }));
  // The count and the share are bold since LF4 (P:5354): the span's own text starts the line.
  const note = await within(drawer).findByText(/^Eyni briqada/);
  await waitFor(() =>
    expect(plain(note.textContent)).toMatch(
      /^Eyni briqada 2 parsel üzrə işləyir — günəmuzd haqqı onlar arasında bərabər bölünür( \(hər parsel üzrə ≈ [\d,]+ ₼\))?\. Hər parsel jurnalda ayrıca sətir olur\.$/,
    ),
  );
  const attributes = [...drawer.querySelectorAll('[placeholder], [aria-label]')].map(
    (e) => `${e.getAttribute('placeholder') ?? ''} ${e.getAttribute('aria-label') ?? ''}`,
  );
  expect(`${drawer.textContent} ${attributes.join(' ')}`).not.toMatch(/kvartal/i);
});

test('I-9: the Operator without the money toggle reads the share too (owner Q540 a, FF-X-1)', async () => {
  const { user, drawer } = await openDrawer('f1', 'operator@shoomla.az');
  await user.click(await within(drawer).findByRole('button', { name: 'Kvartal əlavə et' }));
  await waitFor(() =>
    expect(plain(within(drawer).getByText(/^Eyni briqada/).textContent)).toMatch(
      /^Eyni briqada 2 kvartal üzrə işləyir — günəmuzd haqqı onlar arasında bərabər bölünür \(hər kvartal üzrə ≈ [\d,]+ ₼\)\. Hər kvartal jurnalda ayrıca sətir olur\.$/,
    ),
  );
});

test('I-10: the money note with the share (Quba)', async () => {
  const { user, drawer } = await openDrawer('f1');
  await user.click(await within(drawer).findByRole('button', { name: 'Kvartal əlavə et' }));
  await waitFor(() =>
    expect(plain(within(drawer).getByText(/^Eyni briqada/).textContent)).toMatch(
      /^Eyni briqada 2 kvartal üzrə işləyir — günəmuzd haqqı onlar arasında bərabər bölünür \(hər kvartal üzrə ≈ [\d,]+ ₼\)\. Hər kvartal jurnalda ayrıca sətir olur\.$/,
    ),
  );
});

test('free text (Q132 b): the typed term, lower-case inside a sentence', async () => {
  const term = FARM_SETTINGS.f1!.terminologyL2;
  FARM_SETTINGS.f1!.terminologyL2 = 'Sahə Lotu';
  try {
    const { drawer } = await openDrawer('f1');
    expect(await cardTexts(drawer)).toMatchObject({
      heading: 'Sahə Lotu',
      hint: '— hər sahə lotu: əməliyyat + plan',
      placeholder: 'sahə lotu axtar…',
      add: 'Sahə Lotu əlavə et',
    });
  } finally {
    FARM_SETTINGS.f1!.terminologyL2 = term;
  }
});

test('I-11: piece pay per tree on a row task names the term', async () => {
  const { user, drawer } = await openDrawer('f2');
  await user.click(
    await within(drawer).findByRole('button', { name: t('fieldWork.plan.payPiece') }),
  );
  await pick(
    user,
    within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
    'Ot biçini',
  );
  await user.selectOptions(
    within(drawer).getByRole('combobox', {
      name: t('fieldWork.plan.pieceUnit', { task: 'Ot biçini' }),
    }),
    'TREE',
  );
  expect(plain(within(drawer).getByText(/avto hesablanır$/).textContent)).toBe(
    'iş cərgə ilə yazılır — ağac sayı parsel cərgələrindən avto hesablanır',
  );
});

test.each([
  [
    { rule: 'R-17', details: { field: 'entries[0].parcelId' } },
    /^Yığım bu/,
    'Yığım bu parsel üzrə ilk əkindən əvvəlki tarixə yazıla bilməz.',
  ],
  [
    { rule: '3.6.5-rows', details: { field: 'entries[0].rowRanges' } },
    /^Cərgə intervalı xətalıdır/,
    'Cərgə intervalı xətalıdır — «5» və ya «1-10» yazın, parsel cərgə sayı daxilində.',
  ],
  [
    { rule: '3.6.5-variety', details: { field: 'entries[0].varietyIds' } },
    /^Seçilmiş sort bu/,
    'Seçilmiş sort bu parsel üzrə əkilməyib.',
  ],
  [
    { rule: '3.10.5-fk' },
    /^Seçilmiş .+, iş növü/,
    'Seçilmiş parsel, iş növü, kateqoriya və ya texnika artıq aktiv deyil — siyahını yeniləyin.',
  ],
])('Şamaxı save answer %o: I-12 .. I-15 name the term', async (extra, shape, text) => {
  server.use(
    http.post(`${v1}/work-entries`, () =>
      HttpResponse.json(
        { error: { code: 'VALIDATION', message: 'refused', requestId: 'mock-term', ...extra } },
        { status: 422 },
      ),
    ),
  );
  const { user, drawer } = await openDrawer('f2');
  await pick(
    user,
    within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
    'Ot biçini',
  );
  await user.type(within(drawer).getByLabelText(t('fieldWork.plan.planText')), 'Tam sahə');
  const reason = within(drawer).queryByPlaceholderText('səbəb (ən azı 5 hərf)');
  if (reason) await user.type(reason, 'günorta keçdi');
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));
  expect(plain((await within(drawer).findByText(shape)).textContent)).toBe(text);
});

// Owner Q397 b (group LF, LF4) takes «Yeni iş qeydi» out of «Bütün bağlar» (OQ-2 c); the drawer's «Bağ» picks the
// orchard instead (Q396 a), and the texts follow the picked one.
test('I-16: «Bütün bağlar» has no «Yeni iş qeydi»; the orchard picked in «Bağ» gives its term, not the base term', async () => {
  const term = FARM_SETTINGS.f4!.terminologyL2;
  FARM_SETTINGS.f4!.terminologyL2 = 'Zolaq';
  try {
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    signInAs('teskilat@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.fieldWork);
    await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
    expect(screen.queryByRole('button', { name: t('fieldWork.add') })).not.toBeInTheDocument();
    useFarmScopeStore.setState({ selection: 'f5' });
    await user.click(await screen.findByRole('button', { name: t('fieldWork.add') }));
    const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
    await user.selectOptions(within(drawer).getByLabelText(t('fieldWork.plan.farm')), 'f4');
    expect(await cardTexts(drawer)).toMatchObject({
      heading: 'Zolaq',
      placeholder: 'zolaq axtar…',
      add: 'Zolaq əlavə et',
    });
  } finally {
    FARM_SETTINGS.f4!.terminologyL2 = term;
  }
});

test('I-17 en: Şamaxı reads the term as typed, the count as «Parsel: 2» (Q149 a)', async () => {
  await i18n.changeLanguage('en');
  try {
    const { user, drawer } = await openDrawer('f2');
    expect(await cardTexts(drawer)).toEqual({
      heading: 'Parsel',
      hint: '— each Parsel: task + plan',
      pickerLabel: 'pick a Parsel',
      placeholder: 'search a Parsel…',
      remove: 'Remove Parsel line',
      rows: ['rows — e.g. 1-10 (empty = whole Parsel)', 'rows — e.g. 1-10 (empty = whole Parsel)'],
      add: 'Add Parsel',
    });
    await user.click(within(drawer).getByRole('button', { name: 'Add Parsel' }));
    await waitFor(() =>
      expect(plain(within(drawer).getByText(/^The same brigade/).textContent)).toMatch(
        /^The same brigade, Parsel: 2 — the day wage is split equally between them( \(≈ [\d,.]+ ₼ per Parsel\))?\. Each Parsel becomes its own journal line\.$/,
      ),
    );
  } finally {
    await i18n.changeLanguage('az');
  }
});
