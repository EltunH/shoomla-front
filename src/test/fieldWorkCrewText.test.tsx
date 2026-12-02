import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// S3 F1b (inventory docs/inventory/drafts/fieldwork-crew-text-f1b.md, AN-190): the backend keeps one crew text per work
// entry (prototype `w.crew`, P:14185: one name «{name} {n} nəfər», several «{A} + {B} · {n} nəfər», n counts the
// monthly staff too); the journal row (P:11043), its search, the complete (P:14790) and cancel (P:14811) dialogs and
// the kvartal timeline sub-line (P:10730-10732, `w.crew||''`) print it as it is. Seed: Sİ-009 two categories 3 + 2,
// Sİ-008 two monthly staff, Sİ-015 pending with one category, Sİ-032 an observation with no crew.
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

async function openJournal(selection = 'f1', email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await app.user.click(clear);
  await screen.findByText('Sİ-001');
  return app;
}
const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;
/** The BRİQADA cell: column 4 (date / doc, task, kvartal, crew). */
const crewCell = (docNo: string) => plain(rowOf(docNo).querySelectorAll('td')[3]?.textContent);

test('I-2: the journal prints the stored crew text («A + B · n nəfər»)', async () => {
  await openJournal();
  expect(crewCell('Sİ-009')).toMatch(/^Həmyəlidən gələnlər \+ Göylərdən · 5 nəfər/);
  expect(crewCell('Sİ-008')).toMatch(/^Elşən Quliyev \+ Rauf Hüseynov · 2 nəfər/);
  expect(crewCell('Sİ-015')).toMatch(/^Həmyəlidən gələnlər 3 nəfər/);
});

test('I-9: «Bütün bağlar» prints the same stored text', async () => {
  await openJournal(ALL_FARMS);
  expect(crewCell('Sİ-009')).toMatch(/^Həmyəlidən gələnlər \+ Göylərdən · 5 nəfər/);
});

test('I-3: the search matches the stored text', async () => {
  const { user } = await openJournal();
  await user.type(screen.getByRole('searchbox', { name: /^axtar:/ }), '+ Göylərdən');
  await waitFor(() => expect(screen.queryByText('Sİ-001')).not.toBeInTheDocument());
  expect(screen.getByText('Sİ-009')).toBeInTheDocument();
});

test('I-4, I-5: the complete and cancel dialogs end their meta line with the stored text', async () => {
  const entry = db.workEntries.find((item) => item.docNo === 'Sİ-015')!;
  entry.staffIds = ['emp-f1-1'];
  // The record stores the names it points at (R-25, BR-22); the app builds the crew text from them (FF-X-4).
  entry.names = { ...entry.names, 'emp-f1-1': 'Elşən Quliyev' };
  const { user } = await openJournal();
  await user.click(
    within(rowOf('Sİ-015')).getByRole('button', {
      name: t('fieldWork.journal.cancelEntry', { docNo: 'Sİ-015' }),
    }),
  );
  const cancel = await screen.findByRole('dialog', { name: t('fieldWork.cancel.title') });
  expect(plain(cancel.textContent)).toContain('Həmyəlidən gələnlər + Elşən Quliyev · 4 nəfər');
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await user.click(
    within(rowOf('Sİ-015')).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  const complete = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  expect(plain(complete.textContent)).toContain('Həmyəlidən gələnlər + Elşən Quliyev · 4 nəfər');
});

test('I-6, I-7: the kvartal timeline sub-line carries the stored text, nothing when there is none', async () => {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.parcel('f1k1'));
  await user.click(await screen.findByRole('button', { name: /^Tarixçə/ }));
  const texts = (await screen.findAllByTestId('timeline-row')).map((row) => plain(row.textContent));
  expect(
    texts.some((text) => text.includes('5 cərgə · Həmyəlidən gələnlər + Göylərdən · 5 nəfər')),
  ).toBe(true);
  expect(
    texts.some((text) => text.includes('420 metr · Elşən Quliyev + Rauf Hüseynov · 2 nəfər')),
  ).toBe(true);
  expect(texts.join(' ')).not.toMatch(/Sahə işi/);
});
