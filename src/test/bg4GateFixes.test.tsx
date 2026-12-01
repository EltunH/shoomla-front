// Gate BG4 round 1 fixes (docs/inventory/gates/bg4-field-work-irrigation.md). Each block names its finding and the
// behaviour-table line it was added to (docs/inventory/drafts/irrigation-ir.md, bw8g-field-work-attendance.md).
import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { planFormSchema } from '@/features/field-work/schemas';
import { db } from '@/mocks/db';
import { MACHINES } from '@/mocks/machinery';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);

async function openLakes(email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  const app = renderApp(MODULE_PATHS.irrigation);
  await app.user.click(await screen.findByRole('tab', { name: 'Göllər' }));
  return app;
}
const lakeCard = async (name: string) =>
  (await within(await screen.findByRole('list', { name: 'Göllər' })).findByText(name)).closest(
    'li',
  )!;

describe('G-15: the machine name on the real DTO (machine id only) is joined from the machine options', () => {
  const dropName = (docNo: string) => {
    const entry = db.workEntries.find((item) => item.docNo === docNo)!;
    entry.machineName = null;
    return MACHINES.find((machine) => machine.id === entry.machineId)!.name;
  };
  const openJournal = async () => {
    signInAs('sahib@shoomla.az');
    const app = renderApp(MODULE_PATHS.fieldWork);
    await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
    const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
    if (clear) await app.user.click(clear);
    await screen.findByText('Sİ-001');
    return app;
  };
  const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;

  test('W-G15 the detail «TEXNİKA» row of Sİ-007 names the machine', async () => {
    const name = dropName('Sİ-007');
    const { user } = await openJournal();
    await user.click(
      within(rowOf('Sİ-007')).getByRole('button', {
        name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-007' }),
      }),
    );
    const detail = await screen.findByRole('dialog', { name: /Sİ-007/ });
    expect(await within(detail).findByText(new RegExp(`^${name} — `))).toBeInTheDocument();
  });

  test('W-G15 «Tamamla» of Sİ-011: the motor-hours label names the machine', async () => {
    const name = dropName('Sİ-011');
    const { user } = await openJournal();
    await user.click(
      within(rowOf('Sİ-011')).getByRole('button', { name: t('fieldWork.journal.complete') }),
    );
    const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
    expect(
      await within(dialog).findByLabelText(t('fieldWork.machine.hours', { machine: name }), {
        exact: false,
      }),
    ).toBeInTheDocument();
  });
});

describe('G-16 (openapi WorkRowRangeDTO minimum 1): a plan row 0 is the rows field error', () => {
  const rows = planFormSchema.shape.lines.element.shape.rows;
  test.each(['0', '0-5', '5-0', '00'])(
    'W-G16 plan rows «%s»: refused with the rows error',
    (typed) => {
      const parsed = rows.safeParse(typed);
      expect(parsed.success).toBe(false);
      expect(parsed.error?.issues[0]?.message).toBe('validation.rowSpan');
    },
  );
  test.each(['', '5', '1-10', '7 - 9'])('W-G16 control: plan rows «%s» pass', (typed) => {
    expect(rows.safeParse(typed).success).toBe(true);
  });
});

describe('G-1: the dimensions → volume line (P:3626, P:10448; AN-324, BR-81)', () => {
  test('L-G1 the saved lake: «= 12 000 m³» from the backend; other dimensions «= — m³»; one empty: the hint', async () => {
    const app = await openLakes();
    await app.user.click(within(await lakeCard('Göl №1')).getByRole('button', { name: 'Redaktə' }));
    const dialog = await screen.findByRole('dialog', { name: 'Gölü redaktə et' });
    expect(within(dialog).getByText('= 12 000 m³')).toBeInTheDocument();
    const depth = within(dialog).getByRole('textbox', { name: 'dərinlik, m' });
    await app.user.clear(depth);
    await app.user.type(depth, '4');
    expect(within(dialog).getByText('= — m³')).toBeInTheDocument();
    expect(within(dialog).queryByText(/12 000/)).toBeNull();
    await app.user.clear(depth);
    expect(within(dialog).getByText('en × uzunluq × dərinlik (m)')).toBeInTheDocument();
    await app.user.type(depth, '3');
    expect(within(dialog).getByText('= 12 000 m³')).toBeInTheDocument();
  });
});
