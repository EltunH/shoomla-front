import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 F1a1 (inventory docs/inventory/drafts/land-term-wizard-f1a1.md, owner Q128 / Q134 a / Q140 a): the create / edit
// wizard texts and the structure timeline rows carry the orchard's own terms (level 2 «Kvartal» / «Parsel», level 3
// «Seksiya» / «Blok», free text by Q132 b) with no case ending. Seed: Quba f1 base terms, Şamaxı f2 «Parsel» / «Blok».
vi.setConfig({ testTimeout: 30_000 });
type User = ReturnType<typeof renderApp>['user'];
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

async function primary(user: User, drawer: HTMLElement, name: string) {
  const button = within(drawer).getByRole('button', { name });
  await waitFor(() => expect(button).toBeEnabled());
  await new Promise((resolve) => setTimeout(resolve, 450));
  await user.click(button);
}
const next = (user: User, drawer: HTMLElement) => primary(user, drawer, 'Növbəti');

/** Create wizard on `farmId`: step 1 open (nothing picked). */
async function openCreate(farmId: string, term: string) {
  useFarmScopeStore.setState({ selection: farmId });
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.orchards);
  await view.user.click(await screen.findByRole('button', { name: `${term} əlavə et` }));
  return { ...view, drawer: await screen.findByRole('dialog') };
}
/** Steps 1 and 2 filled (first product, 20 rows of 150 m), on step 3. */
async function toSections(user: User, drawer: HTMLElement) {
  await user.click(within(drawer).getByLabelText(/^Meyvə/));
  await user.click((await within(drawer).findAllByRole('option'))[0]!);
  await next(user, drawer);
  await user.type(within(drawer).getByLabelText(/^Cərgə sayı/), '20');
  await user.type(within(drawer).getByLabelText(/^Uzunluq/), '150');
  await next(user, drawer);
}

test('I-12, I-13: step 1 notes on Şamaxı name «parsel», no «kvartal»', async () => {
  const { user, drawer } = await openCreate('f2', 'Parsel');
  await user.click(within(drawer).getByLabelText(/^Meyvə/));
  await user.click((await within(drawer).findAllByRole('option'))[0]!);
  expect(
    await within(drawer).findByText(
      'Araya salanda sonrakı parsel nömrələri avtomatik yenilənir — dəyişiklik tarixçəyə və Audit jurnalına düşür; köhnə iş qeydləri tarixi adı saxlayır.',
    ),
  ).toBeInTheDocument();
  expect(
    within(drawer).getByText(
      'Default-lar Reyestr → Tənzimləmələrdən gəlir (cərgə arası, başlanğıc nöqtəsi) — bu parsel üçün burada dəyişə bilərsiniz.',
    ),
  ).toBeInTheDocument();
});

test('I-4 .. I-10, I-2: sections and materials steps on Şamaxı use «Blok», the button «Parsel yarat»', async () => {
  const { user, drawer } = await openCreate('f2', 'Parsel');
  await toSections(user, drawer);
  const box = within(drawer).getByLabelText('Blok bölgüsü var');
  expect(box).not.toBeChecked();
  expect(
    within(drawer).getByText(
      'Blok bölgüsü yoxdur — hər cərgə tam uzunluğu boyunca gedir (150 m-ə qədər).',
    ),
  ).toBeInTheDocument();
  expect(
    within(drawer).getByText((_, el) =>
      el?.tagName === 'P' && plain(el.textContent).startsWith('Blok — texnikanın')
        ? plain(el.textContent).endsWith(
            'qısa cərgə son blok hissəsinə çatmır. Tam istəyə bağlıdır — blok bölgüsü olmadan 300 m cərgə də mümkündür.',
          )
        : false,
    ),
  ).toBeInTheDocument();
  await user.click(box);
  expect(await within(drawer).findByLabelText('Blok arası boşluq')).toBeInTheDocument();
  expect(
    within(drawer).getByText(
      (_, el) =>
        el?.tagName === 'P' &&
        plain(el.textContent) ===
          'Texnika dönüşü üçün ara — cərgəyə əkilmir, blok uzunluğuna daxil deyil, amma torpaq sahəsinə daxildir: 100 + 100 m blok, 8 m ara → cərgə 200 m əkili, torpaq 208 m.',
    ),
  ).toBeInTheDocument();
  await user.click(within(drawer).getByRole('button', { name: /Avtomatik böl/ }));
  expect(await within(drawer).findByText(/^\d+ blok · /)).toBeInTheDocument();
  expect(plain(drawer.textContent)).not.toMatch(/kvartal|seksiya/i);
  await next(user, drawer);
  expect(
    within(drawer).getByText(
      (_, el) =>
        el?.tagName === 'P' &&
        plain(el.textContent).includes(
          'anker = 2 × blok (bölgü yoxdursa 2), gripler = məftil sırası × blok',
        ),
    ),
  ).toBeInTheDocument();
  expect(within(drawer).getByRole('button', { name: 'Parsel yarat' })).toBeInTheDocument();
  expect(plain(drawer.textContent)).not.toMatch(/kvartal|seksiya/i);
});

test('I-2, I-4: Quba (base terms) reads «Seksiya bölgüsü var» and «Kvartal yarat»', async () => {
  const { user, drawer } = await openCreate('f1', 'Kvartal');
  await toSections(user, drawer);
  expect(within(drawer).getByLabelText('Seksiya bölgüsü var')).toBeInTheDocument();
  await next(user, drawer);
  expect(within(drawer).getByRole('button', { name: 'Kvartal yarat' })).toBeInTheDocument();
});

test('I-1: the edit wizard on Şamaxı is titled «Parsel redaktəsi»', async () => {
  useFarmScopeStore.setState({ selection: 'f2' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.parcel('f2k1'));
  await user.click(await screen.findByRole('button', { name: 'Redaktə' }));
  const drawer = await screen.findByRole('dialog');
  expect(within(drawer).getByText('Parsel redaktəsi')).toBeInTheDocument();
});

test('I-11: a tenure rejected after the save names the term (free text «Sahə Lotu» on Quba, Q132 b)', async () => {
  const term = FARM_SETTINGS.f1!.terminologyL2;
  FARM_SETTINGS.f1!.terminologyL2 = 'Sahə Lotu';
  try {
    server.use(
      http.patch(`${env.apiBaseUrl}/v1/parcels/f1k1/tenure`, () =>
        HttpResponse.json(
          {
            error: { code: 'VALIDATION', message: 'fee too high', details: { field: 'leaseFee' } },
          },
          { status: 422 },
        ),
      ),
    );
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(ROUTES.parcel('f1k1'));
    await user.click(await screen.findByRole('button', { name: 'Redaktə' }));
    const drawer = await screen.findByRole('dialog');
    expect(within(drawer).getByText('Sahə Lotu redaktəsi')).toBeInTheDocument();
    await user.selectOptions(within(drawer).getByLabelText(/^Mülkiyyət/), 'LEASE');
    await user.selectOptions(within(drawer).getByLabelText(/^Torpaq sahibi/), 'Quba Bələdiyyəsi');
    await next(user, drawer);
    await next(user, drawer);
    await next(user, drawer);
    await primary(user, drawer, 'Yadda saxla');
    expect(
      await within(drawer).findByText(
        'Sahə Lotu qeydi yadda saxlanıldı, mülkiyyət məlumatı isə yox. Xətanı düzəldib yenidən «Yadda saxla» basın.',
      ),
    ).toBeInTheDocument();
  } finally {
    FARM_SETTINGS.f1!.terminologyL2 = term;
  }
});

test('gate G-7: a blank or spaces-only term falls back to the base names (P:8829 trim)', async () => {
  const { terminologyL2, terminologyL3 } = FARM_SETTINGS.f1!;
  FARM_SETTINGS.f1!.terminologyL2 = '   ';
  FARM_SETTINGS.f1!.terminologyL3 = '';
  try {
    const { user, drawer } = await openCreate('f1', 'Kvartal');
    expect(within(drawer).getByRole('heading', { name: 'Yeni kvartal' })).toBeInTheDocument();
    expect(within(drawer).getByText('Seksiya')).toBeInTheDocument();
    await toSections(user, drawer);
    expect(within(drawer).getByLabelText('Seksiya bölgüsü var')).toBeInTheDocument();
  } finally {
    Object.assign(FARM_SETTINGS.f1!, { terminologyL2, terminologyL3 });
  }
});

test('I-14: the structure rows of the Şamaxı timeline read «Parsel yaradıldı»', async () => {
  useFarmScopeStore.setState({ selection: 'f2' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.parcel('f2k3'));
  await user.click(await screen.findByRole('button', { name: /^Tarixçə 3 hadisə/ }));
  const texts = (await screen.findAllByTestId('timeline-row')).map((row) => plain(row.textContent));
  expect(texts.some((text) => text.startsWith('Parsel yaradıldı'))).toBe(true);
  expect(texts.join(' ')).not.toMatch(/Kvartal yaradıldı/);
});

test('en: the edit wizard on Şamaxı is titled «Edit Parsel»', async () => {
  await i18n.changeLanguage('en');
  try {
    useFarmScopeStore.setState({ selection: 'f2' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(ROUTES.parcel('f2k1'));
    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    const drawer = await screen.findByRole('dialog');
    expect(within(drawer).getByText('Edit Parsel')).toBeInTheDocument();
  } finally {
    await i18n.changeLanguage('az');
  }
});
