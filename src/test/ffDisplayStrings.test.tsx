// FINAL-2026-12 FF-X-4 / FF-d-5 (docs/inventory/drafts/ff-frontend-fixes.md FF-4): the app builds the display strings
// the backend used to send in Azerbaijani (crew text, store place) from the parts the same read carries, in the app
// language.
import { act, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { createSessionBridge } from '@/features/auth';
import { crewTextOf } from '@/features/field-work/format';
import { workEntrySchema } from '@/features/field-work/schemas';
import { db } from '@/mocks/db';
import { entryCrewText } from '@/mocks/fieldWork';
import { apiAllPages, configureApiAuth } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();

async function inEnglish() {
  await act(() => i18n.changeLanguage('en'));
  onTestFinished(async () => {
    await i18n.changeLanguage('az');
  });
}

describe('FF-4a crew text built in the app (FF-X-4, FF-d-5)', () => {
  test('every seeded line: the built Azerbaijani text equals the template the server used (P:14185)', async () => {
    signInAs('sahib@shoomla.az');
    configureApiAuth(createSessionBridge(() => undefined));
    const rows = await apiAllPages('/work-entries', workEntrySchema, { farmId: 'f1' });
    expect(rows.length).toBeGreaterThan(5);
    for (const row of rows) {
      const stored = db.workEntries.find((entry) => entry.id === row.id)!;
      expect([row.docNo, crewTextOf(row, t)]).toEqual([row.docNo, entryCrewText(stored)]);
    }
  });

  test('a line without `crewText` (the backend) still names its crew', () => {
    const line = {
      crew: [
        { categoryId: 'c1', headcount: 3, gender: null, rate: null, total: null },
        { categoryId: 'c2', headcount: 1, gender: null, rate: null, total: null },
      ],
      staffIds: ['e1'],
      names: { c1: 'Həmyəlidən gələnlər', c2: 'Alətli işçi', e1: 'Elşən Quliyev' },
      crewText: null,
      imported: undefined,
      importedCrew: undefined,
    };
    expect(crewTextOf(line, t)).toBe('Həmyəlidən gələnlər + Alətli işçi + Elşən Quliyev · 5 nəfər');
    expect(crewTextOf({ ...line, crew: [line.crew[0]!], staffIds: [] }, t)).toBe(
      'Həmyəlidən gələnlər 3 nəfər',
    );
    expect(crewTextOf({ ...line, crew: [], staffIds: [] }, t)).toBe('');
    expect(
      crewTextOf({ ...line, crew: [{ ...line.crew[0]!, categoryId: 'x' }], staffIds: [] }, t),
    ).toBe('İşçi 3 nəfər');
    expect(
      crewTextOf(
        {
          ...line,
          crew: [],
          staffIds: [],
          imported: true,
          importedCrew: { name: 'Əli', headcount: 4 },
        },
        t,
      ),
    ).toBe('Əli 4 nəfər');
  });

  test('the English journal prints the crew in English', async () => {
    signInAs('sahib@shoomla.az');
    renderApp(MODULE_PATHS.fieldWork);
    await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
    const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
    if (clear) clear.click();
    await screen.findByText('Sİ-001');
    await inEnglish();
    const row = (await screen.findByText('Sİ-010')).closest('tr')!;
    await waitFor(() => expect(plain(row.textContent)).toMatch(/\d+ people/));
    expect(row.textContent).not.toMatch(/nəfər/);
  });
});

describe('FF-4b the store place built in the app (FF-X-4, BR-56 `place`)', () => {
  const openStock = async () => {
    signInAs('sahib@shoomla.az');
    const app = renderApp(MODULE_PATHS.materials);
    await screen.findByRole('button', { name: t('materials.stock.bulkPriceButton') });
    return app;
  };

  test('the English bulk price meta names the store in English', async () => {
    const { user } = await openStock();
    await inEnglish();
    await user.click(screen.getByRole('button', { name: t('materials.stock.bulkPriceButton') }));
    const dialog = within(
      await screen.findByRole('dialog', { name: t('materials.bulkPrice.title') }),
    );
    await dialog.findAllByRole('listitem');
    const metas = dialog
      .getAllByRole('listitem')
      .map((item) => plain(item.querySelector('.tnum')?.textContent));
    expect(metas.length).toBeGreaterThan(0);
    expect(metas.every((meta) => meta.startsWith('Quba Bağı store · '))).toBe(true);
  });

  test('the English stock search finds a purchase batch by «store»', async () => {
    const { user } = await openStock();
    await inEnglish();
    await user.type(
      screen.getByRole('textbox', { name: t('materials.stock.searchLabel') }),
      'store',
    );
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /^Topaz 100 EC/ })).toBeInTheDocument(),
    );
  });
});
