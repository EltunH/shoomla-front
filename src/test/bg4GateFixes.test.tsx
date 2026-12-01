// Gate BG4 round 1 fixes (docs/inventory/gates/bg4-field-work-irrigation.md). Each block names its finding and the
// behaviour-table line it was added to (docs/inventory/drafts/irrigation-ir.md, bw8g-field-work-attendance.md).
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { toRowRanges } from '@/features/field-work/format';
import { cancelFormSchema, planFormSchema } from '@/features/field-work/schemas';
import { ME_SHAPE_KEY } from '@/mocks/backendMe';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { MACHINES } from '@/mocks/machinery';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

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
  // Gate BG4 G-36: a leading zero is the row itself (P:14056-14057 `+m[1]`, then `a>=1`).
  test.each([
    ['05', [{ fromRow: 5, toRow: 5 }]],
    ['03-07', [{ fromRow: 3, toRow: 7 }]],
  ])('W-G36 plan rows «%s» pass and send %j', (typed, ranges) => {
    expect(rows.safeParse(typed).success).toBe(true);
    expect(toRowRanges(typed)).toEqual(ranges);
  });
});

describe('G-17 (openapi CancelWorkEntryRequestDTO.reason 3..200, ResolvePhiRequestDTO.reason 5..200)', () => {
  test('W-G17 the cancel schema: 200 characters pass, 201 are «Ən çox 200 simvol yazın»', () => {
    expect(cancelFormSchema.safeParse({ reason: 'x'.repeat(200) }).success).toBe(true);
    expect(cancelFormSchema.safeParse({ reason: 'x'.repeat(201) }).error?.issues[0]?.message).toBe(
      'validation.textTooLong',
    );
  });

  test('W-G17 the cancel dialog keeps 200 characters; a backend 422 on `reason` is the field error, not a toast', async () => {
    server.use(
      http.post(`${env.apiBaseUrl}/v1/work-entries/:id/cancel`, () =>
        HttpResponse.json(
          { error: { code: 'VALIDATION', message: 'reason', details: { field: 'reason' } } },
          { status: 422 },
        ),
      ),
    );
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.fieldWork);
    await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
    const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
    if (clear) await user.click(clear);
    await user.click(
      await screen.findByRole('button', {
        name: t('fieldWork.journal.cancelEntry', { docNo: 'Sİ-011' }),
      }),
    );
    const dialog = await screen.findByRole('dialog', { name: t('fieldWork.cancel.title') });
    const reason = within(dialog).getByRole('textbox');
    fireEvent.change(reason, { target: { value: 'y'.repeat(150) } });
    await user.type(reason, 'z'.repeat(60));
    expect((reason as HTMLInputElement).value).toHaveLength(200);
    await user.click(within(dialog).getByRole('button', { name: t('fieldWork.cancel.submit') }));
    expect(await within(dialog).findByText(t('validation.textTooLong'))).toBeInTheDocument();
  });
});

describe('G-2 (Q590 IQ-13): lake archive / restore by the `registry:lakes` VOID cell, not the role', () => {
  /** The backend-shape `/me` of the Menecer with the lakes cell's actions replaced. */
  async function managerWithLakes(actions: string[]) {
    sessionStorage.setItem(ME_SHAPE_KEY, 'backend');
    const user = USERS.find((item) => item.email === 'menecer@shoomla.az')!;
    const response = await fetch(`${env.apiBaseUrl}/v1/auth/me`, {
      headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
    });
    const body = ((await response.json()) as { data: { permissions: { subject: string }[] } }).data;
    body.permissions = body.permissions.map((cell) =>
      cell.subject === 'registry:lakes' ? { subject: cell.subject, actions } : cell,
    );
    server.use(http.get(`${env.apiBaseUrl}/v1/auth/me`, () => HttpResponse.json({ data: body })));
  }
  const removeButton = async (email: string) => {
    const app = await openLakes(email);
    await app.user.click(within(await lakeCard('Göl №1')).getByRole('button', { name: 'Redaktə' }));
    const dialog = await screen.findByRole('dialog', { name: 'Gölü redaktə et' });
    return within(dialog).queryByRole('button', { name: 'Sil / Arxiv' });
  };

  test('L-G2 a Menecer granted VOID on lakes gets «Sil / Arxiv»', async () => {
    await managerWithLakes(['read', 'create', 'update', 'void']);
    expect(await removeButton('menecer@shoomla.az')).toBeInTheDocument();
  });

  test('L-G2 control: the Menecer at the default cell (no VOID) has none; the Sahib has it', async () => {
    await managerWithLakes(['read', 'create', 'update']);
    expect(await removeButton('menecer@shoomla.az')).toBeNull();
    cleanup();
    sessionStorage.removeItem(ME_SHAPE_KEY);
    server.resetHandlers();
    expect(await removeButton('sahib@shoomla.az')).toBeInTheDocument();
  });
});

describe('G-4: the tab and the filters stay when the user leaves «Suvarma» and comes back (P:10324, P:10338)', () => {
  test('I-G4 Qrafik «Bitmiş» or the Göllər tab, Sahə işləri, back: the same segment and tab', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user, router } = renderApp(MODULE_PATHS.irrigation);
    await user.click(await screen.findByRole('button', { name: /^Bitmiş/ }));
    await router.navigate(MODULE_PATHS.fieldWork);
    await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
    await router.navigate(MODULE_PATHS.irrigation);
    expect(await screen.findByRole('button', { name: /^Bitmiş/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(screen.getByRole('tab', { name: 'Göllər' }));
    await router.navigate(MODULE_PATHS.fieldWork);
    await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
    await router.navigate(MODULE_PATHS.irrigation);
    expect(await screen.findByRole('tab', { name: 'Göllər' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  test('I-G4 the kvartal link `?tab=journal` still opens Jurnal over a kept tab', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user, router } = renderApp(MODULE_PATHS.irrigation);
    await user.click(await screen.findByRole('tab', { name: 'Göllər' }));
    await router.navigate(`${MODULE_PATHS.irrigation}?tab=journal`);
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: 'Jurnal' })).toHaveAttribute('aria-selected', 'true'),
    );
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
