import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 F2b (inventory docs/inventory/drafts/plantings-term-drawer-f2b.md, owner Q128 / Q138 a / Q149 a / Q159 a): the
// planting drawer and the loss / move dialog name the orchard's own term with no case ending. Seed: Quba f1 base
// «Kvartal / Seksiya» (f1k1 «Alma bağı · 1-ci kvartal», two 105 m sections), Şamaxı f2 «Parsel / Blok» (the header
// drawer opens on f2k1 «Üzüm bağı · 1-ci parsel», 130 rows, sections of 110 and 95 m; f2k4 «Alma bağı · 2-ci parsel»
// is free; f2k3 Golden on section 1).
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const field = (root: HTMLElement, label: string) =>
  within(root).getByLabelText(new RegExp(`^${escape(label)}\\s*\\*?$`));
type User = ReturnType<typeof renderApp>['user'];

async function openDrawer(selection: string) {
  useFarmScopeStore.setState({ selection });
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(MODULE_PATHS.plantings);
  await rendered.user.click(await screen.findByRole('button', { name: t('plantings.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('plantings.drawer.newTitle') });
  return { ...rendered, drawer };
}

async function rows(user: User, drawer: HTMLElement, from: string, to: string) {
  await user.type(within(drawer).getAllByLabelText(t('plantings.drawer.fromRow'))[0]!, from);
  await user.type(within(drawer).getAllByLabelText(t('plantings.drawer.toRow'))[0]!, to);
}

/** The drawer texts of the rows I-1 .. I-7. */
async function drawerTexts(drawer: HTMLElement, term: string) {
  const parcel = await waitFor(() => field(drawer, term));
  return {
    placeholder: parcel.getAttribute('placeholder'),
    hint: plain(within(drawer).getByText(/^Adi hal|^Usually/).textContent),
    options: within(field(drawer, t('plantings.drawer.scope')))
      .getAllByRole('option')
      .slice(1)
      .map((option) => option.textContent),
    legend: plain(within(drawer).getByRole('group').querySelector('legend span')?.textContent),
    geometry: plain(within(drawer).getByText(/^(.+ qeydindən|From the .+ record) —/).textContent),
    calc: plain(
      within(drawer)
        .getByRole('region', { name: t('plantings.drawer.calcTitle') })
        .querySelector('h3 span')?.textContent,
    ),
  };
}

test('Quba (base): I-1 .. I-7 name «kvartal / seksiya» with no case ending', async () => {
  const { drawer } = await openDrawer('f1');
  expect(await drawerTexts(drawer, 'Kvartal')).toEqual({
    placeholder: 'kvartal axtar…',
    hint: 'Adi hal — bütün cərgə boyu. Sort yalnız bir seksiya hissəsində fərqlidirsə, onu burada seçin; bölgü cərgə detalında görünəcək.',
    options: ['1-ci seksiya (105 m)', '2-ci seksiya (105 m)'],
    legend: '(kvartal: 84 cərgə)',
    geometry: 'Kvartal qeydindən — həndəsə buradan gəlir, burada dəyişilmir',
    calc: '— kvartal həndəsəsindən',
  });
});

test('Şamaxı («Parsel / Blok»): I-1 .. I-7 name «parsel / blok», no «kvartal» or «seksiya» in the drawer', async () => {
  const { drawer } = await openDrawer('f2');
  expect(await drawerTexts(drawer, 'Parsel')).toEqual({
    placeholder: 'parsel axtar…',
    hint: 'Adi hal — bütün cərgə boyu. Sort yalnız bir blok hissəsində fərqlidirsə, onu burada seçin; bölgü cərgə detalında görünəcək.',
    options: ['1-ci blok (110 m)', '2-ci blok (95 m)'],
    legend: '(parsel: 130 cərgə)',
    geometry: 'Parsel qeydindən — həndəsə buradan gəlir, burada dəyişilmir',
    calc: '— parsel həndəsəsindən',
  });
  expect(plain(drawer.textContent)).not.toMatch(/kvartal|seksiya/i);
});

test('«Bağ» switched Quba → Şamaxı: the labels follow the new orchard (gate G-4)', async () => {
  const { user, drawer } = await openDrawer('f1');
  expect(field(drawer, 'Kvartal')).toBeInTheDocument();
  await user.selectOptions(field(drawer, t('plantings.drawer.farm')), 'Şamaxı Bağı');
  await waitFor(() =>
    expect(field(drawer, 'Parsel')).toHaveAttribute('placeholder', 'parsel axtar…'),
  );
  expect(within(drawer).getByText(/^\(parsel: \d+ cərgə\)$/)).toBeInTheDocument();
});

/** A preview answer with the given banner rows (AN-26), for the form as typed. */
const previewWith = (checks: Record<string, unknown>) =>
  server.use(
    http.post(`${v1}/plantings/preview`, () =>
      HttpResponse.json({
        data: {
          selectedRows: 5,
          treeCount: 100,
          areaM2: 1000,
          sapling: null,
          ranges: [{ autoTreesMin: 20, autoTreesMax: 20, needsCount: false }],
          strip: [],
          checks: {
            needCount: [],
            same: [],
            sameZeroLive: false,
            rangeBad: false,
            mix: [],
            add: [],
            overCap: [],
            carve: [],
            clip: [],
            ...checks,
          },
        },
      }),
    ),
  );
const banners = (drawer: HTMLElement) =>
  within(drawer)
    .queryAllByRole('note')
    .map((note) => plain(note.textContent));

test('Şamaxı banners in a section: I-11 same / add, I-12 replant path, I-14 carve, I-8 clip', async () => {
  previewWith({ same: [1], sameZeroLive: true, add: [2], carve: [3], clip: [4] });
  const { user, drawer } = await openDrawer('f2');
  await user.selectOptions(field(drawer, t('plantings.drawer.scope')), '1');
  await rows(user, drawer, '1', '5');
  await waitFor(() => expect(banners(drawer)).toHaveLength(4));
  const [same, add, carve, clip] = banners(drawer);
  expect(same).toContain('seçilmiş blok hissəsindədir');
  expect(same).toContain('yenidən əkin üçün Bağlar & Torpaq → parsel → cərgə detalındakı');
  expect(add).toContain('seçilmiş blok hissəsində');
  expect(carve).toContain(
    'seçdiyiniz blok hissəsi yeni sorta keçir, qalan blok hissələri köhnə sortda qalır (tarixçəyə düşür).',
  );
  expect(clip).toBe(
    'Cərgə 4 seçilmiş blok hissəsinə çatmır (qısa cərgə) — fiziki mövcud olmayan blok hissəsinə əkmə yazıla bilməz. Bu cərgələri intervaldan çıxarın.',
  );
});

test('Şamaxı whole-row add on a parcel with sections: I-13 «1-ci blok xanasında»', async () => {
  previewWith({ add: [2] });
  const { user, drawer } = await openDrawer('f2');
  await rows(user, drawer, '1', '5');
  await waitFor(() => expect(banners(drawer)).toHaveLength(1));
  expect(banners(drawer)[0]).toContain(
    ' Xəritədə bütöv-cərgə əlavəsi 1-ci blok xanasında görünür (real yerləşmə: bütün cərgə boyu).'.trim(),
  );
});

test.each([
  [
    { rule: 'R-15-clip' },
    'Bəzi cərgələr seçilmiş blok hissəsinə çatmır (qısa cərgə) — fiziki mövcud olmayan blok hissəsinə əkmə yazıla bilməz. Bu cərgələri intervaldan çıxarın.',
  ],
  [{ rule: '3.10.5-fk' }, 'Parsel arxivdədir və ya sort aktiv deyil — siyahını yeniləyin.'],
  [
    { details: { field: 'rowRanges' } },
    'Cərgə intervalı xətalıdır — rəqəmlər parsel cərgələrinin sayı daxilində olmalı, son ≥ başlanğıc.',
  ],
])('Şamaxı save answer %o: I-8 .. I-10 name the term', async (extra, text) => {
  server.use(
    http.post(`${v1}/plantings`, () =>
      HttpResponse.json(
        { error: { code: 'VALIDATION', message: 'refused', requestId: 'mock-term', ...extra } },
        { status: 422 },
      ),
    ),
  );
  const { user, drawer } = await openDrawer('f2');
  // f2k4 is free: rows 1-5 save with no banner (as plantingDrawerChecks «clip, mix, and free rows»).
  await user.click(field(drawer, 'Parsel'));
  await user.click(await within(drawer).findByRole('option', { name: 'Alma bağı · 2-ci parsel' }));
  await waitFor(() =>
    expect(field(drawer, t('plantings.drawer.variety'))).toHaveDisplayValue('Golden'),
  );
  await rows(user, drawer, '1', '5');
  const save = within(drawer).getByRole('button', { name: t('plantings.drawer.create') });
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  expect(plain((await within(drawer).findByRole('alert')).textContent)).toBe(text);
});

test('Şamaxı loss / move dialog on a section planting: I-15 .. I-19 name «parsel / blok»', async () => {
  useFarmScopeStore.setState({ selection: 'f2' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f2k3`);
  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci parsel' });
  await user.click(within(panel).getAllByRole('button', { name: /Golden/ })[0]!);
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.loss') }));
  const dialog = await screen.findByRole('dialog', { name: t('plantings.lossDialog.title') });
  expect(within(dialog).getByText('Parsel')).toBeInTheDocument();
  expect(within(dialog).getByText(/ · 1-ci blok$/)).toBeInTheDocument();
  expect(plain(dialog.textContent)).not.toMatch(/kvartal|seksiya/i);

  await user.click(
    within(dialog).getByRole('button', { name: t('plantings.lossDialog.modeMove') }),
  );
  const target = within(dialog).getByLabelText('Hara — parsel', { exact: false });
  expect(within(target).getAllByRole('option')[0]).toHaveTextContent('— parsel seçin');
  expect(
    within(dialog).getByText(
      'Köçürmə ziyan deyil — Ziyan jurnalına düşmür. Köhnə parsel üzrə xərc orada qalır; köçürmədən sonrakı xərc yeni parsel üzrə yazılır.',
    ),
  ).toBeInTheDocument();
  await user.selectOptions(target, 'Alma · 2-ci parsel');
  await user.type(
    within(dialog).getByLabelText(t('plantings.lossDialog.targetRows'), { exact: false }),
    '999',
  );
  expect(
    within(dialog).getByText(
      'Cərgə nömrəsi yeni parsel cərgələri içində olmalıdır («3» və ya «3-4»).',
    ),
  ).toBeInTheDocument();
});

test('free text term («Sahə Lotu / Zolaq») on Quba: the typed words, lower case inside a sentence', async () => {
  const before = { ...FARM_SETTINGS.f1! };
  FARM_SETTINGS.f1!.terminologyL2 = 'Sahə Lotu';
  FARM_SETTINGS.f1!.terminologyL3 = 'Zolaq';
  try {
    const { drawer } = await openDrawer('f1');
    const texts = await drawerTexts(drawer, 'Sahə Lotu');
    expect(texts.placeholder).toBe('sahə lotu axtar…');
    expect(texts.options[0]).toBe('1-ci zolaq (105 m)');
    expect(texts.legend).toBe('(sahə lotu: 84 cərgə)');
    expect(texts.geometry).toBe('Sahə Lotu qeydindən — həndəsə buradan gəlir, burada dəyişilmir');
  } finally {
    Object.assign(FARM_SETTINGS.f1!, before);
  }
});

test('en: the Şamaxı drawer and move dialog read the term as typed', async () => {
  await i18n.changeLanguage('en');
  try {
    const { drawer } = await openDrawer('f2');
    expect(await drawerTexts(drawer, 'Parsel')).toEqual({
      placeholder: 'search a Parsel…',
      hint: 'Usually along the whole row. If the variety differs in one Blok only, pick it here; the split shows in the row detail.',
      options: ['Blok 1 (110 m)', 'Blok 2 (95 m)'],
      legend: '(Parsel: 130 rows)',
      geometry: 'From the Parsel record — geometry comes from there and is not changed here',
      calc: '— from the Parsel geometry',
    });
  } finally {
    await i18n.changeLanguage('az');
  }
});
