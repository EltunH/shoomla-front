import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { addDaysIso } from '@/features/field-work';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { stateOf, type AgroTaskRecord } from '@/mocks/agroTasks';
import { db } from '@/mocks/db';
import { TASK_TYPES } from '@/mocks/fieldWork';
import { USERS } from '@/mocks/fixtures';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { holdRequests } from './requests';
import { server } from './server';

// Slice AG6 (docs/inventory/drafts/ag6-agronomy-worklog-eval.md, behaviour table B6-1 .. B6-15): «İş qeydinə çevir»
// opens the field-work plan drawer prefilled and links the saved line; «Təsirli oldu» writes the evaluation; «Təkrar
// lazımdır» opens «Yeni tövsiyə» prefilled and its save evaluates the old one.

const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const AQRONOM = 'aqronom@shoomla.az';
const DRAWER = 'Yeni əməliyyat';
const FORM = 'Yeni tövsiyə';
const PLAN_TEXT = 'Səhər planı — nə görüləcək (təsvir)';
const TO_WORK = 'İş qeydinə çevir';
const EFFECTIVE = 'Təsirli oldu';
const REPEAT = 'Təkrar lazımdır';
const STALE = 'Bu tövsiyənin nəticəsi artıq yazılıb.';

type Body = Record<string, unknown>;
type Entry = Record<string, unknown>;

const mutableEnv = env as { isApiMocking: boolean };
beforeEach(() => {
  mutableEnv.isApiMocking = true;
});
afterEach(() => {
  mutableEnv.isApiMocking = false;
});

/** Every body sent to `POST path` (the real mock handler still answers). */
function bodiesOf(path: string) {
  const bodies: Body[] = [];
  server.use(
    http.post(`${v1}${path}`, async ({ request }) => {
      bodies.push((await request.clone().json()) as Body);
    }),
  );
  return bodies;
}

const recordOf = (id: string) => {
  const found = db.agroTasks.find((item) => item.id === id);
  if (!found) throw new Error(`no record ${id}`);
  return found;
};
const taskId = (systemKey: string) =>
  TASK_TYPES.find((item) => item.farmId === 'f1' && item.systemKey === systemKey)?.id;

/** An executed, not evaluated copy of AQ-005 (its completed links) with the given changes. */
function addExecuted(id: string, extra: Partial<AgroTaskRecord>) {
  const base = recordOf('ag-f1-4');
  const record: AgroTaskRecord = {
    ...base,
    materials: [...base.materials],
    varieties: [],
    entryIds: [...base.entryIds],
    evaluation: null,
    id,
    ...extra,
  };
  db.agroTasks.push(record);
  return record;
}

function open(email = SAHIB, selection: string | null = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  renderApp(MODULE_PATHS.agronomy);
}

const list = async () => screen.findByRole('list', { name: 'Aqronom tövsiyələri' });
async function card(docNo: string, farmName?: string) {
  const items = within(await list()).getAllByRole('listitem');
  const found = items.find(
    (item) =>
      within(item).queryByText(docNo, { exact: true }) &&
      (!farmName || item.textContent.includes(farmName)),
  );
  if (!found) throw new Error(`no card ${docNo}`);
  return found;
}

async function toWork(docNo: string, farmName?: string) {
  fireEvent.click(within(await card(docNo, farmName)).getByRole('button', { name: TO_WORK }));
  return screen.findByRole('dialog', { name: DRAWER });
}

const planText = (drawer: HTMLElement) =>
  within(drawer).getByLabelText<HTMLInputElement>(PLAN_TEXT);

async function saveDrawer(drawer: HTMLElement) {
  // Wait for `PlanDrawer` lookups to finish refilling task type and parcel from `prefill` before clicking Save;
  // `planText` is populated synchronously on mount, so under load clicking earlier fails client validation.
  await waitFor(() => {
    expect(within(drawer).getByRole('combobox', { name: 'iş növü seçin' })).not.toHaveValue('');
    expect(within(drawer).getByRole('combobox', { name: 'kvartal seçin' })).not.toHaveValue('');
  });
  fireEvent.click(within(drawer).getByRole('button', { name: 'Yadda saxla' }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: DRAWER })).not.toBeInTheDocument();
  });
}

const formField = (dialog: HTMLElement, label: RegExp) =>
  within(dialog).getByLabelText<HTMLSelectElement | HTMLInputElement>(label);

describe('AG6 «İş qeydinə çevir» and the evaluation', () => {
  test('T1 B6-1: a text-only whole-orchard recommendation opens the field-work drawer: a kvartal, no task, «Aqronom tövsiyəsi: {text}»', async () => {
    const bodies = [...bodiesOf('/agro-tasks'), ...bodiesOf('/work-entries')];
    open();
    const drawer = await toWork('AQ-002');
    // The page behind the drawer is «Sahə işləri» (Radix hides its roles while the drawer is open; T2 checks it closed).
    await waitFor(() => {
      expect(planText(drawer)).toHaveValue(`Aqronom tövsiyəsi: ${recordOf('ag-f1-1').text}`);
    });
    expect(within(drawer).getByRole('combobox', { name: 'iş növü seçin' })).toHaveValue('');
    expect(within(drawer).getByRole('combobox', { name: 'kvartal seçin' })).not.toHaveValue('');
    expect(bodies).toHaveLength(0);
  });

  test('T1b B6-2: a structured spray with one sort: its kvartal, «Dərmanlama», the sort and the plan text without a text part', async () => {
    const record = recordOf('ag-f1-2');
    record.varieties = [{ id: 'var-f1-golden', name: 'Golden' }];
    const bodies = bodiesOf('/work-entries');
    open();
    const drawer = await toWork('AQ-003');
    const [bordo, copper] = record.materials;
    const text = `Aqronom tövsiyəsi AQ-003: ${bordo!.name} 3 kq/ha + ${copper!.name} · çiləmə`;
    await waitFor(() => {
      expect(planText(drawer)).toHaveValue(text);
    });
    await saveDrawer(drawer);
    expect(bodies).toHaveLength(1);
    expect((bodies[0]!.entries as Entry[])[0]).toMatchObject({
      parcelId: 'f1k1',
      taskTypeId: taskId('SPRAYING'),
      varietyId: 'var-f1-golden',
      planText: text,
      recommendationId: 'ag-f1-2',
    });
  });

  test('T1c B6-3, B6-6: a fertigation with two sorts and a text: «Fertiqasiya», both sorts, the text last; the saved line puts the card in work', async () => {
    const record = recordOf('ag-f1-7');
    record.varieties = [
      { id: 'var-f1-golden', name: 'Golden' },
      { id: 'var-f1-fuji', name: 'Fuji' },
    ];
    const bodies = bodiesOf('/work-entries');
    open();
    const drawer = await toWork('AQ-008');
    const text = `Aqronom tövsiyəsi AQ-008: Qidalanma çatışmazlığı · ${record.materials[0]!.name} 50 kq/ha · fertiqasiya · Təkrar: AQ-007`;
    await waitFor(() => {
      expect(planText(drawer)).toHaveValue(text);
    });
    await saveDrawer(drawer);
    expect((bodies[0]!.entries as Entry[])[0]).toMatchObject({
      parcelId: 'f1k1',
      taskTypeId: taskId('FERTIGATION'),
      varietyIds: ['var-f1-golden', 'var-f1-fuji'],
      planText: text,
      recommendationId: 'ag-f1-7',
    });
    expect(record.entryIds).toHaveLength(1);
    expect(stateOf(record, db.workEntries)).toBe('IN_WORK');
  });

  test('T2 B6-4, B6-5: on an orchard the drawer opens on the card’s orchard; closing it writes nothing', async () => {
    const bodies = [...bodiesOf('/agro-tasks'), ...bodiesOf('/work-entries')];
    open();
    const drawer = await toWork('AQ-003', 'Quba Bağı');
    expect(within(drawer).getByLabelText<HTMLSelectElement>('Bağ')).toHaveValue('f1');
    fireEvent.click(within(drawer).getByRole('button', { name: 'Ləğv et' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: DRAWER })).not.toBeInTheDocument();
    });
    expect(screen.getByRole('heading', { name: 'Sahə işləri', level: 1 })).toBeInTheDocument();
    expect(bodies).toHaveLength(0);
    expect(recordOf('ag-f1-2').entryIds).toHaveLength(0);
  });

  test('T2b gate G-1: «Bütün bağlar» is view only (OQ-2 c, as owner Q397 b): no write button on the page or a card, the notice', async () => {
    open(SAHIB, ALL_FARMS);
    // The same cards that offer every write on Quba Bağı (T1 .. T4): open AQ-003, executed and not evaluated AQ-005.
    const cards = [await card('AQ-003', 'Quba Bağı'), await card('AQ-005', 'Quba Bağı')];
    const writes = cards.flatMap((item) =>
      [TO_WORK, 'Görülüb', EFFECTIVE, REPEAT].filter(
        (name) => within(item).queryByRole('button', { name }) !== null,
      ),
    );
    expect(writes).toEqual([]);
    expect(screen.queryByRole('button', { name: '+ Tövsiyə yaz' })).toBeNull();
    expect(
      screen.getByText(
        'Bütün bağlar seçilib — hər bağın tövsiyələri bir siyahıda, yalnız baxış. Tövsiyə yazmaq, icra etmək və nəticə yazmaq üçün yuxarıdan bir bağ seçin.',
      ),
    ).toBeInTheDocument();
  });

  test('T3 B6-8: a line planned from the field-work page button carries no `recommendationId`', async () => {
    const bodies = bodiesOf('/work-entries');
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(SAHIB);
    const { user } = renderApp(MODULE_PATHS.fieldWork);
    fireEvent.click(await screen.findByRole('button', { name: 'Yeni iş qeydi' }));
    const drawer = await screen.findByRole('dialog', { name: DRAWER });
    const task = within(drawer).getByRole('combobox', { name: 'iş növü seçin' });
    await user.click(task);
    await user.click(await within(task.parentElement!).findByRole('option', { name: 'Ot biçini' }));
    await saveDrawer(drawer);
    expect(bodies).toHaveLength(1);
    expect((bodies[0]!.entries as Entry[])[0]).not.toHaveProperty('recommendationId');
  });

  test('T3b AG6-13: on the real backend the plan body has no `recommendationId` (the work plan refuses it until AN-75)', async () => {
    mutableEnv.isApiMocking = false;
    const bodies = bodiesOf('/work-entries');
    open();
    const drawer = await toWork('AQ-004');
    await waitFor(() => {
      expect(planText(drawer).value).toMatch(/^Aqronom tövsiyəsi AQ-004: Monilioz/);
    });
    await saveDrawer(drawer);
    expect((bodies[0]!.entries as Entry[])[0]).not.toHaveProperty('recommendationId');
    expect(recordOf('ag-f1-3').entryIds).toHaveLength(0);
  });

  test('T4 B6-9, B6-10: «Təsirli oldu» sends one evaluation for a double click, the toast and the green result; the Aqronom’s name', async () => {
    const bodies = bodiesOf('/agro-tasks/:id/evaluation');
    open();
    const release = holdRequests('post', '/v1/agro-tasks/:id/evaluation');
    const button = within(await card('AQ-005')).getByRole('button', { name: EFFECTIVE });
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => {
      expect(button).toBeDisabled();
    });
    release();
    expect(await screen.findByText('Nəticə yazıldı — AQ-005')).toBeInTheDocument();
    expect(
      await within(await card('AQ-005')).findByText(/^Nəticə: təsirli oldu — /),
    ).toBeInTheDocument();
    expect(within(await card('AQ-005')).queryByRole('button', { name: EFFECTIVE })).toBeNull();
    expect(bodies).toEqual([{ farmId: 'f1', result: 'EFFECTIVE' }]);
    expect(recordOf('ag-f1-4').evaluation?.result).toBe('EFFECTIVE');
  });

  test('T4b B6-10: the Aqronom evaluates: its own name in the result', async () => {
    open(AQRONOM);
    fireEvent.click(within(await card('AQ-005')).getByRole('button', { name: EFFECTIVE }));
    const agronomist = USERS.find(
      (user) => user.role === 'AGRONOMIST' && user.farms.some((farm) => farm.id === 'f1'),
    );
    expect(
      await within(await card('AQ-005')).findByText(
        new RegExp(`^Nəticə: təsirli oldu — ${agronomist!.name} · `),
      ),
    ).toBeInTheDocument();
  });

  test('T5 B6-11: a 409 shows its toast and reads the list again; 403 / 500 show the write error', async () => {
    const answers = [
      apiError(403, 'FORBIDDEN_SCOPE', 'You are not allowed to perform this action'),
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 }),
      apiError(409, 'STALE_UPDATE', 'Already evaluated'),
    ];
    server.use(http.post(`${v1}/agro-tasks/:id/evaluation`, () => answers.shift()));
    let reads = 0;
    server.use(
      http.get(`${v1}/agro-tasks`, () => {
        reads += 1;
      }),
    );
    open();
    const button = async () =>
      within(await card('AQ-005')).getByRole('button', { name: EFFECTIVE });
    fireEvent.click(await button());
    expect(await screen.findByText('Bu əməliyyat üçün icazəniz yoxdur.')).toBeInTheDocument();
    await waitFor(async () => {
      expect(await button()).not.toBeDisabled();
    });
    fireEvent.click(await button());
    expect(await screen.findByText('Xəta baş verdi. Yenidən cəhd edin.')).toBeInTheDocument();
    await waitFor(async () => {
      expect(await button()).not.toBeDisabled();
    });
    const before = reads;
    fireEvent.click(await button());
    expect(await screen.findByText(STALE)).toBeInTheDocument();
    await waitFor(() => {
      expect(reads).toBeGreaterThan(before);
    });
  });

  test('T6 B6-12: «Təkrar lazımdır» prefills «Yeni tövsiyə»: structured, a target not in the list, a text-only record without a number', async () => {
    const bodies = bodiesOf('/agro-tasks');
    addExecuted('ag6-other', {
      docNo: 'AQ-091',
      parcelId: 'f1k2',
      target: 'Xüsusi zərər',
      materials: [{ ...recordOf('ag-f1-4').materials[0]!, dose: null, doseUnit: 'ML_PER_100L' }],
      method: null,
      taskDate: addDaysIso(todayIso(), -60),
    });
    addExecuted('ag6-text', {
      docNo: '',
      parcelId: 'f1k2',
      target: null,
      materials: [],
      method: null,
      text: 'Yalnız mətnli tövsiyə',
      taskDate: addDaysIso(todayIso(), -61),
    });
    open();
    const due = addDaysIso(todayIso(), 5);
    const check = async (
      docNo: string,
      expected: {
        parcel: string;
        target: string;
        other?: string;
        prep: string;
        dose: string;
        unit: string;
        note: string;
      },
    ) => {
      fireEvent.click(within(await card(docNo)).getByRole('button', { name: REPEAT }));
      const dialog = await screen.findByRole('dialog', { name: FORM });
      expect(formField(dialog, /^Bağ/)).toHaveValue('f1');
      await waitFor(() => {
        expect(formField(dialog, /^Kvartal/)).toHaveValue(expected.parcel);
      });
      await waitFor(() => {
        expect(formField(dialog, /^Hədəf \(nəyə qarşı\)/)).toHaveValue(expected.target);
      });
      if (expected.other !== undefined)
        expect(within(dialog).getByLabelText('Yeni hədəf')).toHaveValue(expected.other);
      const names = within(dialog).getAllByLabelText<HTMLSelectElement>('Preparat');
      expect(names).toHaveLength(1);
      await waitFor(() => {
        expect(names[0]).toHaveValue(expected.prep);
      });
      expect(within(dialog).getByLabelText('Doza')).toHaveValue(expected.dose);
      expect(within(dialog).getByLabelText('Ölçü vahidi')).toHaveValue(expected.unit);
      expect(within(dialog).getByRole('button', { name: 'çiləmə' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(formField(dialog, /^Prioritet/)).toHaveValue('IMPORTANT');
      expect(formField(dialog, /^Qeyd/)).toHaveValue(expected.note);
      expect(formField(dialog, /^Son icra tarixi/)).toHaveValue(due);
      fireEvent.click(within(dialog).getByRole('button', { name: 'İmtina' }));
      await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: FORM })).not.toBeInTheDocument();
      });
    };
    const prep = recordOf('ag-f1-4').materials[0]!.materialId;
    await check('AQ-005', {
      parcel: 'f1k3',
      target: 'Unlu şeh',
      prep,
      dose: '40',
      unit: 'ML_PER_100L',
      note: 'Təkrar: AQ-005',
    });
    await check('AQ-091', {
      parcel: 'f1k2',
      target: '__other',
      other: 'Xüsusi zərər',
      prep,
      dose: '',
      unit: 'ML_PER_100L',
      note: 'Təkrar: AQ-091',
    });
    // Owner Q700 a: no number → the old recommendation's date.
    fireEvent.click(
      within(await card('Yalnız mətnli tövsiyə')).getByRole('button', { name: REPEAT }),
    );
    const dialog = await screen.findByRole('dialog', { name: FORM });
    await waitFor(() => {
      expect(formField(dialog, /^Kvartal/)).toHaveValue('f1k2');
    });
    expect(formField(dialog, /^Hədəf \(nəyə qarşı\)/)).toHaveValue('');
    expect(within(dialog).getAllByLabelText('Preparat')).toHaveLength(1);
    expect(within(dialog).getByLabelText('Preparat')).toHaveValue('');
    expect(within(dialog).getByLabelText('Ölçü vahidi')).toHaveValue('L_PER_HA');
    expect(formField(dialog, /^Qeyd/)).toHaveValue(
      `Təkrar: ${formatDate(addDaysIso(todayIso(), -61))} tövsiyəsi`,
    );
    expect(bodies).toHaveLength(0);
  });

  test('T7 B6-13 .. B6-15: İmtina drops the repeat; the repeat save sends `repeatOfId` once, keeps the edits and the old card shows the amber result; a 409 keeps the form', async () => {
    const bodies = bodiesOf('/agro-tasks');
    open();
    // İmtina, then a plain save: no `repeatOfId`, the old one stays unevaluated.
    fireEvent.click(within(await card('AQ-005')).getByRole('button', { name: REPEAT }));
    let dialog = await screen.findByRole('dialog', { name: FORM });
    fireEvent.click(within(dialog).getByRole('button', { name: 'İmtina' }));
    fireEvent.click(await screen.findByRole('button', { name: '+ Tövsiyə yaz' }));
    dialog = await screen.findByRole('dialog', { name: FORM });
    await waitFor(() => {
      expect(formField(dialog, /^Kvartal/).querySelectorAll('option').length).toBeGreaterThan(1);
    });
    fireEvent.change(formField(dialog, /^Kvartal/), { target: { value: 'f1k1' } });
    await waitFor(() => {
      expect(
        [...formField(dialog, /^Hədəf \(nəyə qarşı\)/).querySelectorAll('option')].map(
          (o) => o.value,
        ),
      ).toContain('Monilioz');
    });
    fireEvent.change(formField(dialog, /^Hədəf \(nəyə qarşı\)/), { target: { value: 'Monilioz' } });
    const name = within(dialog).getByLabelText<HTMLSelectElement>('Preparat');
    await waitFor(() => {
      expect(name.options.length).toBeGreaterThan(1);
    });
    fireEvent.change(name, { target: { value: name.options[1]!.value } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tövsiyəni yaz' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: FORM })).not.toBeInTheDocument();
    });
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).not.toHaveProperty('repeatOfId');
    expect(recordOf('ag-f1-4').evaluation).toBeNull();

    // The repeat save with a changed target and priority.
    fireEvent.click(within(await card('AQ-005')).getByRole('button', { name: REPEAT }));
    dialog = await screen.findByRole('dialog', { name: FORM });
    await waitFor(() => {
      expect(formField(dialog, /^Hədəf \(nəyə qarşı\)/)).toHaveValue('Unlu şeh');
    });
    fireEvent.change(formField(dialog, /^Hədəf \(nəyə qarşı\)/), { target: { value: '__other' } });
    fireEvent.change(within(dialog).getByLabelText('Yeni hədəf'), {
      target: { value: 'Yeni təkrar hədəfi' },
    });
    fireEvent.change(formField(dialog, /^Prioritet/), { target: { value: 'NORMAL' } });
    const release = holdRequests('post', '/v1/agro-tasks');
    const submit = within(dialog).getByRole('button', { name: 'Tövsiyəni yaz' });
    fireEvent.click(submit);
    fireEvent.click(submit);
    await waitFor(() => {
      expect(submit).toBeDisabled();
    });
    release();
    const made = await waitFor(() => {
      const found = db.agroTasks.find((item) => item.target === 'Yeni təkrar hədəfi');
      if (!found) throw new Error('not saved');
      return found;
    });
    expect(await screen.findByText(`Tövsiyə yazıldı — ${made.docNo}`)).toBeInTheDocument();
    expect(bodies).toHaveLength(2);
    expect(bodies[1]).toMatchObject({
      repeatOfId: 'ag-f1-4',
      priority: 'NORMAL',
      target: 'Yeni təkrar hədəfi',
      text: 'Təkrar: AQ-005',
    });
    expect(made.priority).toBe('NORMAL');
    expect(
      await within(await card('AQ-005')).findByText(
        new RegExp(`^Nəticə: təkrar lazımdır → ${made.docNo} — `),
      ),
    ).toBeInTheDocument();
    expect(within(await card('AQ-005')).queryByRole('button', { name: REPEAT })).toBeNull();
  });

  test('T7b B6-15: someone evaluated the old one meanwhile: the repeat save answers 409, its toast, the form stays, nothing is made', async () => {
    open();
    fireEvent.click(within(await card('AQ-005')).getByRole('button', { name: REPEAT }));
    const dialog = await screen.findByRole('dialog', { name: FORM });
    await waitFor(() => {
      expect(formField(dialog, /^Hədəf \(nəyə qarşı\)/)).toHaveValue('Unlu şeh');
    });
    const count = db.agroTasks.length;
    recordOf('ag-f1-4').evaluation = {
      result: 'EFFECTIVE',
      byId: null,
      at: new Date().toISOString(),
      repeatId: null,
    };
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tövsiyəni yaz' }));
    expect(await screen.findByText(STALE)).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: FORM })).toBeInTheDocument();
    expect(db.agroTasks).toHaveLength(count);
  });
});
