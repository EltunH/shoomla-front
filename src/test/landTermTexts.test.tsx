import { act, screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 B17r (inventory docs/inventory/drafts/land-term-texts-b17r.md, owner Q128 2026-11-15): the B17 delete / archive
// texts carry the orchard's own level-2 term (Q132 b, free text) in a form with no case ending («Bu kvartal
// silinsin?»); mid-sentence the term is lower-cased like the other land texts, at a sentence start it stays as typed.
// The archive head is «Arxivdə: {count} T» (Q135 default b); «Bütün bağlar» uses the base term.
const LINKS = `${env.apiBaseUrl}/v1/parcels/:id/links`;
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const links = (plantings: number) =>
  server.use(
    http.get(LINKS, () =>
      HttpResponse.json({ data: { plantings, workEntries: 0, materials: 0, financeRecords: 0 } }),
    ),
  );

async function openDialog(parcelId: string, farmId: string, deleteLabel = 'Sil') {
  useFarmScopeStore.setState({ selection: farmId });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.parcel(parcelId));
  await user.click(await screen.findByRole('button', { name: deleteLabel }));
  return screen.findByRole('dialog');
}
async function openArchive(email: string, selection: string, headText: string) {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  const { user } = renderApp(MODULE_PATHS.orchards);
  await user.click(await screen.findByText(headText));
  return user;
}
const linksText = (term: string) =>
  `Bağlı qeydlər: 1 əkmə. ${term} silinmir, arxivə keçir: siyahılarda və yeni qeyd formalarında görünmür, köhnə hesabatlarda və mayada qalır. Geri qaytarmağı yalnız Sahib və Menecer edə bilər.`;

test('rows 1, 2: «Kvartal» orchard (Quba): «Bu kvartal silinsin?» and the note without a case ending', async () => {
  links(0);
  const dialog = await openDialog('f1k1', 'f1');
  expect(dialog).toHaveAccessibleName('Bu kvartal silinsin?');
  expect(
    within(dialog).getByText('Bu kvartal üçün bağlı qeyd yoxdur, ona görə tam silinir.'),
  ).toBeInTheDocument();
});

test('rows 4, 5: «Parsel» orchard (Şamaxı): the archive title and links text name «parsel», no «kvartal»', async () => {
  links(1);
  const dialog = await openDialog('f2k1', 'f2');
  expect(dialog).toHaveAccessibleName('Bu parsel arxivə göndərilsin?');
  expect(plain(within(dialog).getByTestId('archive-links').textContent)).toBe(linksText('Parsel'));
  expect(dialog.textContent).not.toMatch(/kvartal/i);
});

test('rows 6, 7: Böyük Bağ (sezon@, «Parsel»): «Arxivdə: 1 parsel», the restore text starts with «Parsel»', async () => {
  const user = await openArchive('sezon@shoomla.az', 'f5', 'Arxivdə: 1 parsel');
  await user.click(await screen.findByRole('button', { name: 'Geri qaytar' }));
  const confirm = await screen.findByRole('dialog');
  expect(
    within(confirm).getByText(
      'Parsel yenidən aktiv siyahıya qayıdacaq və iş, əkmə seçimlərində görünəcək.',
    ),
  ).toBeInTheDocument();
});

test('row 10: «Bütün bağlar» (teskilat@) heads the archive with the base term', async () => {
  await openArchive('teskilat@shoomla.az', ALL_FARMS, 'Arxivdə: 1 kvartal');
  expect(await screen.findByTestId('archived-row')).toBeInTheDocument();
});

test('Q132 b: a free-text term is written as typed at a sentence start, lower-cased inside a sentence', async () => {
  const term = FARM_SETTINGS.f2!.terminologyL2;
  FARM_SETTINGS.f2!.terminologyL2 = 'Sahə Lotu';
  try {
    links(1);
    const dialog = await openDialog('f2k1', 'f2');
    expect(dialog).toHaveAccessibleName('Bu sahə lotu arxivə göndərilsin?');
    expect(plain(within(dialog).getByTestId('archive-links').textContent)).toBe(
      linksText('Sahə Lotu'),
    );
  } finally {
    FARM_SETTINGS.f2!.terminologyL2 = term;
  }
});

test('Q132 b: the free-text term in the archive head and the restore text', async () => {
  const term = FARM_SETTINGS.f5!.terminologyL2;
  FARM_SETTINGS.f5!.terminologyL2 = 'Sahə Lotu';
  try {
    const user = await openArchive('sezon@shoomla.az', 'f5', 'Arxivdə: 1 sahə lotu');
    await user.click(await screen.findByRole('button', { name: 'Geri qaytar' }));
    expect(
      within(await screen.findByRole('dialog')).getByText(/^Sahə Lotu yenidən aktiv siyahıya/),
    ).toBeInTheDocument();
  } finally {
    FARM_SETTINGS.f5!.terminologyL2 = term;
  }
});

test('Q132 b: the free-text term in the delete title and note', async () => {
  const term = FARM_SETTINGS.f1!.terminologyL2;
  FARM_SETTINGS.f1!.terminologyL2 = 'Sahə Lotu';
  try {
    links(0);
    const dialog = await openDialog('f1k1', 'f1');
    expect(dialog).toHaveAccessibleName('Bu sahə lotu silinsin?');
    expect(
      within(dialog).getByText('Bu sahə lotu üçün bağlı qeyd yoxdur, ona görə tam silinir.'),
    ).toBeInTheDocument();
  } finally {
    FARM_SETTINGS.f1!.terminologyL2 = term;
  }
});

describe('en locale', () => {
  beforeEach(async () => {
    await act(async () => {
      await i18n.changeLanguage('en');
    });
  });
  afterEach(async () => {
    await act(async () => {
      await i18n.changeLanguage('az');
    });
  });
  const deleteLabel = () => i18n.t('land.detail.delete', { lng: 'en' });

  test('rows 1, 2 en: «Delete this quarter?» on Quba (base term), the note with the term', async () => {
    links(0);
    const dialog = await openDialog('f1k1', 'f1', deleteLabel());
    expect(dialog).toHaveAccessibleName('Delete this quarter?');
    expect(
      within(dialog).getByText('No record is linked to this quarter, so it is deleted for good.'),
    ).toBeInTheDocument();
  });

  test('rows 4, 5 en: «Archive this parsel?» and «The parsel is not deleted» on Şamaxı', async () => {
    links(1);
    const dialog = await openDialog('f2k1', 'f2', deleteLabel());
    expect(dialog).toHaveAccessibleName('Archive this parsel?');
    expect(plain(within(dialog).getByTestId('archive-links').textContent)).toContain(
      '. The parsel is not deleted but archived:',
    );
  });

  test('rows 6, 7 en: «Archived: 1 parsel» and «The parsel goes back» on Böyük Bağ', async () => {
    const user = await openArchive('sezon@shoomla.az', 'f5', 'Archived: 1 parsel');
    await user.click(
      await screen.findByRole('button', { name: i18n.t('land.archived.restore', { lng: 'en' }) }),
    );
    expect(
      within(await screen.findByRole('dialog')).getByText(
        /^The parsel goes back to the active list/,
      ),
    ).toBeInTheDocument();
  });
});
