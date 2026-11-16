import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// Group gate land-b16-b17 round 1 fixes (docs/inventory/gates/land-b16-b17.md).
const open = (path: string) => {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  return renderApp(path);
};

test('G-1: the rows card has no own minimum height, so it ends with the attribute card (prototype grid rows «420px 0px»)', async () => {
  open(ROUTES.parcel('f1k1'));
  const line = (await screen.findAllByTestId('row-line'))[0]!;
  const card = line.closest('.md\\:row-span-2');
  expect(card).not.toBeNull();
  expect(card).not.toHaveClass('md:min-h-72');
});

test('G-3: a double click on a row pushes one history entry, so one Back closes the row card', async () => {
  const { router } = open(ROUTES.parcel('f1k1'));
  const lines = await screen.findAllByTestId('row-line');
  // Two clicks before React renders the first pick (a fast double click on a busy machine, gate measured +2 live).
  act(() => {
    fireEvent.click(lines[8]!);
    fireEvent.click(lines[8]!);
  });
  await waitFor(() => expect(router.state.location.search).toBe('?row=9'));
  await router.navigate(-1);
  await waitFor(() => expect(router.state.location.search).toBe(''));
});

const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const materialLines = () =>
  screen.queryAllByTestId('row-material').map((line) => plain(line.textContent));

test('G-2 (B16c I-9): a range over rows of two lengths is ≈ and hides the same-name kvartal record on its rows', async () => {
  useFarmScopeStore.setState({ selection: 'f2' });
  signInAs('sahib@shoomla.az');
  renderApp(`${ROUTES.parcel('f2k4')}?row=9`);
  await waitFor(() => expect(materialLines()).toHaveLength(1));
  expect(materialLines()[0]).toBe('Məftil ≈ 119 metr cərgə 8–12: 500 metr Anbara qaytar Yararsız');
});

test('G-2 (B16c I-9): past the range the kvartal record splits over the uncovered rows by length', async () => {
  useFarmScopeStore.setState({ selection: 'f2' });
  signInAs('sahib@shoomla.az');
  renderApp(`${ROUTES.parcel('f2k4')}?row=13`);
  await waitFor(() => expect(materialLines()).toHaveLength(1));
  expect(materialLines()[0]).toBe(
    'Məftil ≈ 102 metr parsel üzrə 2 000 metr Anbara qaytar Yararsız',
  );
});

test('G-2 (B16c I-10): the seed memo shows under its record', async () => {
  open(`${ROUTES.parcel('f1k1')}?row=1`);
  await waitFor(() => expect(materialLines().length).toBeGreaterThan(2));
  expect(materialLines()[2]).toBe(
    'Gripler 29 ədəd cərgə 1–85: 2 400 ədəd #metr derinliye Anbara qaytar Yararsız',
  );
});

test('G-2 (B17 S-11): the seeded archive row reads live for a viewer, with the note', async () => {
  useFarmScopeStore.setState({ selection: 'f5' });
  signInAs('sezonbaxis@shoomla.az');
  const { user } = renderApp('/orchards');
  await user.click(await screen.findByText('Arxivdə: 1 parsel'));
  const row = await screen.findByTestId('archived-row');
  expect(plain(row.textContent)).toMatch(
    /^Armud bağı · 4-cü parsel ?Böyük Bağ · arxivə: 21\.10\.2026 \d{2}:04 · Səbinə Rzayeva ?Səbəb: QA-S arxiv sınağı ?geri qaytarma — yalnız Sahib və Menecer$/,
  );
});

test('G-9: en counts one empty row in the singular', () => {
  const en = i18n.getFixedT('en');
  expect(en('land.rows.emptyRowsText', { count: 1 })).toBe('1 row without a variety');
  expect(en('land.rows.emptyRows', { count: 14 })).toBe(
    '14 rows without a variety — record the planting',
  );
});
