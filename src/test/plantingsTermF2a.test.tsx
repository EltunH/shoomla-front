import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { delay, http } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 F2a (inventory docs/inventory/plantings-term-list-f2a.md, owner Q128 / Q138 a / Q146 c / Q149 a / Q150 a /
// Q159 a): the «Əkmələr» list, panel, card, KPI, close-check, delete-block and shell search texts carry the orchard's
// own term with no case ending. Seed: Quba f1 base «Kvartal / Seksiya», Şamaxı f2 «Parsel / Blok» (f2k3 «Alma · 1-ci
// parsel» has Golden on section 1 and section 2); free text «Sahə Lotu / Zolaq» on f1 by Q132 b.
vi.setConfig({ testTimeout: 30_000 });
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

async function openPlantings(selection: string, path: string = MODULE_PATHS.plantings) {
  useFarmScopeStore.setState({ selection });
  signInAs('sahib@shoomla.az');
  const app = renderApp(path);
  // List rows: «1-ci parsel» (az), «parsel 1» (en).
  await screen.findAllByRole('button', { name: /(kvartal|parsel|sahə lotu)( \d+)?$/ });
  return app;
}
/** The sub line of the «Əkili sahə» KPI card (its third part, P:16690). */
const areaSub = async () => {
  const area = await screen.findByRole('group', { name: i18n.t('plantings.kpi.area') });
  return waitFor(() => {
    const sub = area.children[2];
    expect(sub?.textContent).toBeTruthy();
    return sub!;
  });
};

async function withF1Terms(level2: string, level3: string, run: () => Promise<void>) {
  const before = { ...FARM_SETTINGS.f1! };
  FARM_SETTINGS.f1!.terminologyL2 = level2;
  FARM_SETTINGS.f1!.terminologyL3 = level3;
  try {
    await run();
  } finally {
    Object.assign(FARM_SETTINGS.f1!, before);
  }
}

test('Quba (base): «Kvartal siyahısı», «Axtar: kvartal, sort…», «N kvartal», top search with «kvartal»', async () => {
  await openPlantings('f1');
  expect(screen.getByRole('heading', { name: 'Kvartal siyahısı' })).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: 'Kvartal və ya sort axtar' })).toHaveAttribute(
    'placeholder',
    'Axtar: kvartal, sort…',
  );
  expect((await areaSub()).textContent).toMatch(/^\d+ kvartal$/);
  expect(screen.getByPlaceholderText('Axtarış: müştəri, kvartal, sənəd №…')).toBeInTheDocument();
});

test('Şamaxı («Parsel / Blok»): I-1, I-2, I-4 .. I-6 name «parsel», no «kvartal» on the list card', async () => {
  const { user } = await openPlantings('f2');
  const heading = screen.getByRole('heading', { name: 'Parsel siyahısı' });
  const box = screen.getByRole('textbox', { name: 'Parsel və ya sort axtar' });
  expect(box).toHaveAttribute('placeholder', 'Axtar: parsel, sort…');
  expect((await areaSub()).textContent).toMatch(/^\d+ parsel$/);
  expect(screen.getByPlaceholderText('Axtarış: müştəri, parsel, sənəd №…')).toBeInTheDocument();
  const card = heading.parentElement!.parentElement!;
  expect(plain(card.textContent)).not.toMatch(/kvartal/i);
  await user.type(box, 'zzz');
  expect(screen.getByText('Parsel tapılmadı.')).toBeInTheDocument();
});

test('Şamaxı panel: «‹ Parsel siyahısı», «+ Bu parsel üzrə əkmə», the card «Blok: Yalnız 1-ci blok»', async () => {
  const { user } = await openPlantings('f2', `${MODULE_PATHS.plantings}?parcel=f2k3`);
  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci parsel' });
  expect(within(panel).getByRole('button', { name: '‹ Parsel siyahısı' })).toBeInTheDocument();
  expect(within(panel).getByRole('button', { name: '+ Bu parsel üzrə əkmə' })).toBeInTheDocument();
  for (const card of within(panel).getAllByRole('button', { name: /Golden/ })) {
    await user.click(card);
  }
  expect(within(panel).getAllByText('Blok')).toHaveLength(2);
  expect(within(panel).getByText('Yalnız 1-ci blok')).toBeInTheDocument();
  expect(within(panel).getByText('Yalnız 2-ci blok')).toBeInTheDocument();
  expect(within(panel).queryByText(/seksiya/i)).not.toBeInTheDocument();
});

test('free text term: the delete block names «sahə lotu» in block and toast (I-11)', async () => {
  await withF1Terms('Sahə Lotu', 'Zolaq', async () => {
    const { user } = await openPlantings('f1', `${MODULE_PATHS.plantings}?parcel=f1k4`);
    const panel = await screen.findByRole('region', { name: 'Şaftalı · 1-ci sahə lotu' });
    await user.click(within(panel).getAllByRole('button', { name: /Cresthaven/ })[0]!);
    await user.click(within(panel).getByRole('button', { name: i18n.t('plantings.card.delete') }));
    const dialog = await screen.findByRole('dialog', {
      name: i18n.t('plantings.deleteDialog.title'),
    });
    const block = await within(dialog).findByText(/iş qeydi var/);
    expect(plain(block.textContent)).toMatch(
      /^Bu əkmədən sonra bu sahə lotu üzrə \d+ iş qeydi var \(.+\) — əkmə silinmir: maya, yığım və iş tarixçəsi əkməsiz qalardı\. Sahə Lotu qeydini arxivə keçirin \(Bağlar & Torpaq → sahə lotu → Sil → «Arxivə göndər»\) — hesabatda qalır\.$/,
    );
  });
});

test('free text term: the first close check says «yığımsız sahə lotu üzrə …» (I-3)', async () => {
  await withF1Terms('Sahə Lotu', 'Zolaq', async () => {
    const { user } = await openPlantings('f1');
    await user.click(
      await screen.findByRole('button', { name: i18n.t('plantings.season.manage') }),
    );
    const seasons = await screen.findByRole('region', {
      name: i18n.t('plantings.season.panelTitle'),
    });
    const [close] = await within(seasons).findAllByRole('button', {
      name: i18n.t('plantings.season.close'),
    });
    await user.click(close!);
    const dialog = await screen.findByRole('dialog', { name: /Quba Bağı · Alma/ });
    await waitFor(() => expect(within(dialog).getAllByRole('listitem')).toHaveLength(6));
    expect(plain(within(dialog).getAllByRole('listitem')[0]!.textContent)).toContain(
      ' · yığımsız sahə lotu üzrə 2 168 ₼ xərc qalır (mayaya girmir)',
    );
  });
});

test('«Bütün bağlar»: base list texts; Şamaxı rows, panel title and card in its own term (Q137 a, Q146 c)', async () => {
  const { user } = await openPlantings(ALL_FARMS, `${MODULE_PATHS.plantings}?farm=f2&parcel=f2k3`);
  expect(screen.getByRole('heading', { name: 'Kvartal siyahısı' })).toBeInTheDocument();
  expect(screen.getByPlaceholderText('Axtar: kvartal, sort…')).toBeInTheDocument();
  expect((await areaSub()).textContent).toMatch(/^\d+ kvartal$/);
  const shamakhi = await screen.findByRole('region', { name: 'Şamaxı Bağı · Alma' });
  expect(within(shamakhi).getByRole('button', { name: '1-ci parsel' })).toBeInTheDocument();
  const quba = screen.getByRole('region', { name: 'Quba Bağı · Alma' });
  expect(within(quba).getByRole('button', { name: '1-ci kvartal' })).toBeInTheDocument();

  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci parsel' });
  expect(within(panel).getByRole('button', { name: '‹ Kvartal siyahısı' })).toBeInTheDocument();
  expect(within(panel).queryByRole('button', { name: /üzrə əkmə/ })).not.toBeInTheDocument();
  await user.click(within(panel).getAllByRole('button', { name: /Golden/ })[0]!);
  expect(within(panel).getByText('Blok')).toBeInTheDocument();

  // The merged search reads each orchard's own label: «parsel» finds Şamaxı only.
  await user.type(screen.getByRole('textbox', { name: 'Kvartal və ya sort axtar' }), 'parsel');
  await waitFor(() =>
    expect(screen.queryByRole('region', { name: 'Quba Bağı · Alma' })).not.toBeInTheDocument(),
  );
  expect(screen.getByRole('region', { name: 'Şamaxı Bağı · Alma' })).toBeInTheDocument();
});

test('gate G-1: «Bütün bağlar» Sezonlar panel, a Şamaxı season block lists its rows as «parsel» (Q146 c)', async () => {
  const { user } = await openPlantings(ALL_FARMS);
  await user.click(await screen.findByRole('button', { name: i18n.t('plantings.season.manage') }));
  const seasons = await screen.findByRole('region', {
    name: i18n.t('plantings.season.panelTitle'),
  });
  const [toggle] = await within(seasons).findAllByRole('button', { name: /^▸ Parsel: 2/ });
  await user.click(toggle!);
  expect(await within(seasons).findByText(/^(Üzüm|Alma) · 1-ci parsel$/)).toBeInTheDocument();
  expect(within(seasons).queryByText(/^(Üzüm|Alma) · 1-ci kvartal$/)).not.toBeInTheDocument();
});

test('gate G-5: the phone back button may wrap, so a long free-text term does not squeeze the title', async () => {
  await withF1Terms('Cənub yamacındakı meyvə sahəsi', 'Zolaq', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1`);
    const back = await screen.findByRole('button', {
      name: '‹ Cənub yamacındakı meyvə sahəsi siyahısı',
    });
    expect(back).not.toHaveClass('flex-none');
    expect(back).toHaveClass('max-w-[40%]');
  });
});

test('gate G-3: while the product names load, rows of two products are not split into same-key groups', async () => {
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  server.use(
    // Falls through to the seed handler after the delay.
    http.get(`${env.apiBaseUrl}/v1/products`, async () => {
      await delay(400);
    }),
  );
  try {
    useFarmScopeStore.setState({ selection: 'f2' });
    signInAs('sahib@shoomla.az');
    renderApp(MODULE_PATHS.plantings);
    await screen.findAllByRole('button', { name: /parsel$/ });
    expect(errors.mock.calls.flat().join(' ')).not.toMatch(/same key/);
  } finally {
    errors.mockRestore();
  }
});

test('en: Şamaxı reads «Parsel list», «Parsel: N», «No Parsel found.», «Blok 1 only»', async () => {
  await i18n.changeLanguage('en');
  try {
    const { user } = await openPlantings('f2', `${MODULE_PATHS.plantings}?parcel=f2k3`);
    expect(screen.getByRole('heading', { name: 'Parsel list' })).toBeInTheDocument();
    expect((await areaSub()).textContent).toMatch(/^Parsel: \d+$/);
    expect(
      screen.getByPlaceholderText('Search: customer, Parsel, document no.…'),
    ).toBeInTheDocument();
    // The kvartal shows its product's current name (owner Q463 b): a system product's label in the UI language (Q449 a).
    const panel = await screen.findByRole('region', { name: 'Apple · parsel 1' });
    expect(within(panel).getByRole('button', { name: '‹ Parsel list' })).toBeInTheDocument();
    expect(
      within(panel).getByRole('button', { name: '+ Planting in this Parsel' }),
    ).toBeInTheDocument();
    await user.click(within(panel).getAllByRole('button', { name: /Golden/ })[0]!);
    expect(within(panel).getByText('Blok 1 only')).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Search Parsel or variety' }), 'zzz');
    expect(screen.getByText('No Parsel found.')).toBeInTheDocument();
  } finally {
    await i18n.changeLanguage('az');
  }
});
