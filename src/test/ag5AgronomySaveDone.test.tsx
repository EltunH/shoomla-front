import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { addDaysIso } from '@/features/field-work';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { holdRequests } from './requests';
import { server } from './server';

// Slice AG5 (docs/inventory/drafts/ag5-agronomy-save-done.md, behaviour table B5-1 .. B5-21): what «Tövsiyəni yaz»
// checks and sends, the toast and the list after a save, a new «Başqa» target, the failed answers; the «Tövsiyə
// görülüb?» modal, its write and its failed answers.

const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const TITLE = 'Yeni tövsiyə';
const ADD = '+ Tövsiyə yaz';
const SAVE = 'Tövsiyəni yaz';
const OTHER = '__other';
const DONE_TITLE = 'Tövsiyə görülüb?';

type Body = Record<string, unknown>;

// The app runs on the mock here (`VITE_API_MOCKING=false` in the test env): the structured keys go to the mock only.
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

async function openForm(email = SAHIB, selection: string | null = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  renderApp(MODULE_PATHS.agronomy);
  fireEvent.click(await screen.findByRole('button', { name: ADD }));
  return screen.findByRole('dialog', { name: TITLE });
}

const select = (dialog: HTMLElement, label: RegExp | string) =>
  within(dialog).getByLabelText<HTMLSelectElement>(label);
const names = (dialog: HTMLElement) =>
  within(dialog).getAllByLabelText<HTMLSelectElement>('Preparat');
const doses = (dialog: HTMLElement) => within(dialog).getAllByLabelText<HTMLInputElement>('Doza');
const save = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: SAVE });
const line = (dialog: HTMLElement) => within(dialog).queryByTestId('agro-missing');

async function pickParcel(dialog: HTMLElement, parcelId?: string) {
  const parcel = () => select(dialog, /^Kvartal|^Parsel/);
  await waitFor(() => {
    expect(parcel().options.length).toBeGreaterThan(1);
  });
  fireEvent.change(parcel(), { target: { value: parcelId ?? parcel().options[1]!.value } });
}

async function pickTarget(dialog: HTMLElement, name: string) {
  const target = () => select(dialog, /^Hədəf \(nəyə qarşı\)/);
  if (name !== OTHER) {
    await waitFor(() => {
      expect([...target().options].map((option) => option.value)).toContain(name);
    });
  }
  fireEvent.change(target(), { target: { value: name } });
}

async function pickName(dialog: HTMLElement, index: number, text: string) {
  await waitFor(() => {
    expect([...names(dialog)[index]!.options].map((option) => option.textContent)).toContain(text);
  });
  const option = [...names(dialog)[index]!.options].find((item) => item.textContent === text)!;
  fireEvent.change(names(dialog)[index]!, { target: { value: option.value } });
}

/** Kvartal, target and one preparation: the form is ok. */
async function fill(dialog: HTMLElement) {
  await pickParcel(dialog, 'f1k1');
  await pickTarget(dialog, 'Unlu şeh');
  await pickName(dialog, 0, 'Topaz 100 EC');
}

const list = async () => screen.findByRole('list', { name: 'Aqronom tövsiyələri' });
async function card(docNo: string) {
  const items = within(await list()).getAllByRole('listitem');
  const found = items.find((item) => within(item).queryByText(docNo, { exact: true }));
  if (!found) throw new Error(`no card ${docNo}`);
  return found;
}

async function openDone(docNo: string, email = SAHIB) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  renderApp(MODULE_PATHS.agronomy);
  fireEvent.click(within(await card(docNo)).getByRole('button', { name: 'Görülüb' }));
  return screen.findByRole('dialog', { name: DONE_TITLE });
}

describe('AG5 «Tövsiyəni yaz» and «Görülüb»', () => {
  test('T1 B5-1 .. B5-4: the line lists the missing fields in order, a duplicate preparation wins, empty rows and a blank «Başqa» behave, a grey save sends nothing', async () => {
    const bodies = bodiesOf('/agro-tasks');
    const dialog = await openForm();
    // The kvartal is optional (owner Q688 b, OA3): the line asks for the target and the preparation only.
    expect(line(dialog)).toHaveTextContent('Doldurun: hədəf, preparat');
    expect(save(dialog)).toHaveAttribute('aria-disabled', 'true');
    await pickParcel(dialog, 'f1k1');
    expect(line(dialog)).toHaveTextContent('Doldurun: hədəf, preparat');
    await pickTarget(dialog, 'Unlu şeh');
    expect(line(dialog)).toHaveTextContent('Doldurun: preparat');
    await pickName(dialog, 0, 'Topaz 100 EC');
    expect(line(dialog)).toBeNull();
    expect(save(dialog)).not.toHaveAttribute('aria-disabled');
    // B5-3: an empty second row is ignored; a blank «Başqa» is no target.
    fireEvent.click(within(dialog).getByRole('button', { name: '+ preparat' }));
    expect(line(dialog)).toBeNull();
    await pickTarget(dialog, OTHER);
    fireEvent.change(within(dialog).getByLabelText('Yeni hədəf'), { target: { value: '   ' } });
    expect(line(dialog)).toHaveTextContent('Doldurun: hədəf');
    // B5-2: the same preparation twice wins over the missing fields.
    await pickName(dialog, 1, 'Topaz 100 EC');
    expect(line(dialog)).toHaveTextContent(
      '«Topaz 100 EC» iki dəfə seçilib — bir sətirdə saxlayın, dozanı orada yazın',
    );
    expect(line(dialog)).not.toHaveTextContent('Doldurun');
    // B5-4: the grey button and Enter send nothing.
    fireEvent.click(save(dialog));
    fireEvent.keyDown(within(dialog).getByLabelText('Qeyd'), { key: 'Enter' });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(bodies).toHaveLength(0);
    expect(screen.getByRole('dialog', { name: TITLE })).toBeInTheDocument();
  });

  test('T2 B5-5, B5-6: doses with comma or dot go as numbers; a dose that is not a positive number blocks the save with its message', async () => {
    const bodies = bodiesOf('/agro-tasks');
    const dialog = await openForm();
    await fill(dialog);
    fireEvent.click(within(dialog).getByRole('button', { name: '+ preparat' }));
    await pickName(dialog, 1, 'Bordo qarışığı');
    for (const bad of ['abc', '-3', '0']) {
      fireEvent.change(doses(dialog)[0]!, { target: { value: bad } });
      expect(within(dialog).getByText('Doza düzgün deyil')).toBeInTheDocument();
      expect(save(dialog)).toHaveAttribute('aria-disabled', 'true');
    }
    fireEvent.change(doses(dialog)[0]!, { target: { value: '1,5' } });
    fireEvent.change(doses(dialog)[1]!, { target: { value: ' 2.25 ' } });
    expect(within(dialog).queryByText('Doza düzgün deyil')).not.toBeInTheDocument();
    fireEvent.click(save(dialog));
    await waitFor(() => {
      expect(bodies).toHaveLength(1);
    });
    expect(bodies[0]!.materials).toEqual([
      expect.objectContaining({ materialId: 'mat-f1-topaz', dose: 1.5 }),
      expect.objectContaining({ materialId: 'mat-f1-bordo', dose: 2.25 }),
    ]);
  });

  test('T2b B5-6: an empty dose is no dose (no `dose` key)', async () => {
    const bodies = bodiesOf('/agro-tasks');
    const dialog = await openForm();
    await fill(dialog);
    fireEvent.change(doses(dialog)[0]!, { target: { value: '' } });
    fireEvent.click(save(dialog));
    await waitFor(() => {
      expect(bodies).toHaveLength(1);
    });
    const [line0] = bodies[0]!.materials as Body[];
    expect(Object.keys(line0!).sort()).toEqual(['doseUnit', 'materialId']);
    expect(line0!.materialId).toBe('mat-f1-topaz');
  });

  test('T3 B5-7, B5-8: the body: trimmed text, `varietyIds` only for a part of the sorts, no null keys, the note capped at 200', async () => {
    const bodies = bodiesOf('/agro-tasks');
    // An ACTIVE f1 parcel with two planted sorts or more.
    const parcel = db.parcels.find(
      (item) =>
        item.farmId === 'f1' &&
        item.status === 'ACTIVE' &&
        new Set(db.plantings.filter((row) => row.parcelId === item.id).map((row) => row.varietyId))
          .size > 1,
    )!;
    const dialog = await openForm();
    await pickParcel(dialog, parcel.id);
    await pickTarget(dialog, 'Unlu şeh');
    await pickName(dialog, 0, 'Topaz 100 EC');
    fireEvent.click(await within(dialog).findByRole('button', { expanded: false }));
    const sorts = within(within(dialog).getByRole('group', { name: /^Sort/ })).getAllByRole(
      'button',
    );
    fireEvent.click(sorts[1]!);
    fireEvent.click(within(dialog).getByRole('button', { name: 'çiləmə' }));
    fireEvent.change(within(dialog).getByLabelText('Son icra tarixi'), { target: { value: '' } });
    const note = within(dialog).getByLabelText('Qeyd');
    expect(note).toHaveAttribute('maxLength', '200');
    fireEvent.change(note, { target: { value: '  küləksiz səhər  ' } });
    fireEvent.click(save(dialog));
    await waitFor(() => {
      expect(bodies).toHaveLength(1);
    });
    const body = bodies[0]!;
    expect(body).toMatchObject({
      farmId: 'f1',
      parcelId: parcel.id,
      text: 'küləksiz səhər',
      priority: 'NORMAL',
      target: 'Unlu şeh',
    });
    expect(body.varietyIds).toHaveLength(1);
    expect(typeof body.clientUuid).toBe('string');
    expect(Object.keys(body)).not.toContain('method');
    expect(Object.keys(body)).not.toContain('dueDate');
    expect(Object.values(body)).not.toContain(null);
  });

  test('T3b AG5-9, gate G-2: on the real backend only the keys its create takes; the picked parts go into `text` as one line (Q701 default, until BR-129)', async () => {
    mutableEnv.isApiMocking = false;
    server.use(http.post(`${v1}/agro-tasks`, () => apiError(403, 'FORBIDDEN_SCOPE', 'stop')));
    const bodies = bodiesOf('/agro-tasks');
    const dialog = await openForm();
    await fill(dialog);
    fireEvent.change(doses(dialog)[0]!, { target: { value: '1,5' } });
    fireEvent.change(within(dialog).getAllByLabelText('Ölçü vahidi')[0]!, {
      target: { value: 'L_PER_HA' },
    });
    fireEvent.change(within(dialog).getByLabelText('Qeyd'), {
      target: { value: ' Monilioz əlaməti ' },
    });
    fireEvent.click(save(dialog));
    await waitFor(() => {
      expect(bodies).toHaveLength(1);
    });
    expect(Object.keys(bodies[0]!).sort()).toEqual([
      'clientUuid',
      'farmId',
      'parcelId',
      'priority',
      'text',
    ]);
    const due = formatDate(addDaysIso(todayIso(), 5));
    expect(bodies[0]!.text).toBe(
      `Unlu şeh · Topaz 100 EC 1,5 L/ha · çiləmə · Son tarix: ${due} · Monilioz əlaməti`,
    );
  });

  test('T3d gate AG R2-1: on the real backend the folded text keeps the dose as typed (no rounding)', async () => {
    mutableEnv.isApiMocking = false;
    server.use(http.post(`${v1}/agro-tasks`, () => apiError(403, 'FORBIDDEN_SCOPE', 'stop')));
    const bodies = bodiesOf('/agro-tasks');
    const dialog = await openForm();
    await fill(dialog);
    fireEvent.change(doses(dialog)[0]!, { target: { value: ' 0.125 ' } });
    fireEvent.click(save(dialog));
    await waitFor(() => {
      expect(bodies).toHaveLength(1);
    });
    expect(bodies[0]!.text).toContain('Topaz 100 EC 0,125 ');
  });

  test('T3c gate G-2: on the real backend a folded text over 200 characters shows the line and sends nothing (no silent cut)', async () => {
    mutableEnv.isApiMocking = false;
    const bodies = bodiesOf('/agro-tasks');
    const dialog = await openForm();
    await fill(dialog);
    fireEvent.change(within(dialog).getByLabelText('Qeyd'), {
      target: { value: 'a'.repeat(200) },
    });
    expect(line(dialog)).toHaveTextContent(
      'Tövsiyə mətni 200 simvoldan uzun alınır (hədəf, preparat, üsul, tarix və qeyd bir mətndə) — qeydi, hədəfi və ya preparat siyahısını qısaldın.',
    );
    expect(save(dialog)).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(save(dialog));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(bodies).toHaveLength(0);
    // The mock stores the note on its own: the same note is fine there.
    mutableEnv.isApiMocking = true;
    fireEvent.change(within(dialog).getByLabelText('Qeyd'), {
      target: { value: 'b'.repeat(200) },
    });
    expect(line(dialog)).toBeNull();
  });

  test('T4 B5-9 .. B5-11: one POST for a double click, the toast with the number, the list refetched; another orchard adds no card here', async () => {
    const bodies = bodiesOf('/agro-tasks');
    const dialog = await openForm();
    await fill(dialog);
    const release = holdRequests('post', '/v1/agro-tasks');
    fireEvent.click(save(dialog));
    fireEvent.click(save(dialog));
    await waitFor(() => {
      expect(save(dialog)).toBeDisabled();
    });
    expect(save(dialog)).toHaveAttribute('aria-busy', 'true');
    release();
    const made = await waitFor(() => {
      const found = db.agroTasks.find(
        (item) => item.target === 'Unlu şeh' && item.taskDate && item.clientUuid,
      );
      if (!found) throw new Error('not saved');
      return found;
    });
    expect(await screen.findByText(`Tövsiyə yazıldı — ${made.docNo}`)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: TITLE })).not.toBeInTheDocument();
    });
    expect(bodies).toHaveLength(1);
    expect(await card(made.docNo)).toBeInTheDocument();
  });

  test('T4b B5-11: a save to another orchard: the toast, no card here, the head unchanged', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(SAHIB);
    renderApp(MODULE_PATHS.agronomy);
    const count = within(await list()).getAllByRole('listitem').length;
    const before = screen.getByText(/^Açıq: \d+/).textContent;
    fireEvent.click(screen.getByRole('button', { name: ADD }));
    const dialog = await screen.findByRole('dialog', { name: TITLE });
    fireEvent.change(select(dialog, 'Bağ'), { target: { value: 'f2' } });
    await pickParcel(dialog);
    await pickTarget(dialog, 'Monilioz');
    await pickName(dialog, 0, 'Topaz 100 EC');
    fireEvent.click(save(dialog));
    expect(await screen.findByText(/^Tövsiyə yazıldı — AQ-\d{3}$/)).toBeInTheDocument();
    expect(db.agroTasks.some((item) => item.farmId === 'f2')).toBe(true);
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: TITLE })).not.toBeInTheDocument();
    });
    expect(within(await list()).getAllByRole('listitem')).toHaveLength(count);
    expect(screen.getByText(/^Açıq: \d+/).textContent).toBe(before);
  });

  test('T4c B5-14: the Aqronom saves: its name as the author, no execution buttons on its card', async () => {
    const dialog = await openForm('aqronom@shoomla.az');
    await fill(dialog);
    fireEvent.click(save(dialog));
    const text = await screen.findByText(/^Tövsiyə yazıldı — AQ-\d{3}$/);
    const docNo = text.textContent.split(' — ')[1];
    if (!docNo) throw new Error('no number');
    const item = await waitFor(() => card(docNo));
    expect(item).toHaveTextContent('yazdı: Zaur Əliyev');
    expect(within(item).queryByRole('button', { name: 'Görülüb' })).not.toBeInTheDocument();
  });

  test('T5 B5-12: «Başqa» adds a new target once; a list name in another case or with spaces adds nothing', async () => {
    const bodies = bodiesOf('/agro-tasks');
    let dialog = await openForm();
    await pickParcel(dialog, 'f1k1');
    await pickName(dialog, 0, 'Topaz 100 EC');
    await pickTarget(dialog, OTHER);
    fireEvent.change(within(dialog).getByLabelText('Yeni hədəf'), {
      target: { value: '  unlu ŞEH ' },
    });
    fireEvent.click(save(dialog));
    await screen.findByText(/^Tövsiyə yazıldı — AQ-\d{3}$/);
    expect(bodies[0]!.target).toBe('Unlu şeh');
    expect(db.agroTargets).toHaveLength(0);

    fireEvent.click(await screen.findByRole('button', { name: ADD }));
    dialog = await screen.findByRole('dialog', { name: TITLE });
    await pickParcel(dialog, 'f1k1');
    await pickName(dialog, 0, 'Topaz 100 EC');
    await pickTarget(dialog, OTHER);
    fireEvent.change(within(dialog).getByLabelText('Yeni hədəf'), {
      target: { value: ' Yeni zərərverici ' },
    });
    fireEvent.click(save(dialog));
    await waitFor(() => {
      expect(bodies).toHaveLength(2);
    });
    expect(bodies[1]!.target).toBe('Yeni zərərverici');
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: TITLE })).not.toBeInTheDocument();
    });
    expect(db.agroTargets.map((item) => item.name)).toEqual(['Yeni zərərverici']);
    fireEvent.click(screen.getByRole('button', { name: ADD }));
    dialog = await screen.findByRole('dialog', { name: TITLE });
    await pickTarget(dialog, 'Yeni zərərverici');
  });

  test('T6 B5-13: a 422 on the parcel marks Kvartal, a 422 on the text marks Qeyd, 403 / 500 show the toast; the modal keeps its values', async () => {
    const answers = [
      apiError(422, 'VALIDATION', 'parcelId must name a live, active parcel of this farm', {
        rule: '3.10.5-fk',
        details: { field: 'parcelId' },
      }),
      apiError(422, 'VALIDATION', 'Validation failed', {
        details: [{ field: 'text', constraints: { minLength: 'text is not valid' } }],
      }),
      apiError(403, 'FORBIDDEN_SCOPE', 'You are not allowed to perform this action'),
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 }),
    ];
    server.use(http.post(`${v1}/agro-tasks`, () => answers.shift()));
    const dialog = await openForm();
    await fill(dialog);
    fireEvent.change(within(dialog).getByLabelText('Qeyd'), { target: { value: 'abc' } });
    fireEvent.click(save(dialog));
    expect(await within(dialog).findByText(/artıq aktiv deyil/)).toBeInTheDocument();
    await waitFor(() => {
      expect(save(dialog)).not.toBeDisabled();
    });
    fireEvent.click(save(dialog));
    expect(await within(dialog).findByText(/ən az 5/)).toBeInTheDocument();
    await waitFor(() => {
      expect(save(dialog)).not.toBeDisabled();
    });
    fireEvent.click(save(dialog));
    expect(await screen.findByText('Bu əməliyyat üçün icazəniz yoxdur.')).toBeInTheDocument();
    await waitFor(() => {
      expect(save(dialog)).not.toBeDisabled();
    });
    fireEvent.click(save(dialog));
    expect(await screen.findByText('Xəta baş verdi. Yenidən cəhd edin.')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: TITLE })).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Qeyd')).toHaveValue('abc');
    expect(select(dialog, /^Kvartal/)).toHaveValue('f1k1');
  });

  test('T7 B5-15 .. B5-18: the done modal: İmtina sends nothing, a clean Escape closes it (OB6), the note is trimmed and capped, a double click sends one request', async () => {
    const bodies = bodiesOf('/agro-tasks/:id/done');
    let dialog = await openDone('AQ-002');
    expect(dialog).toHaveTextContent(
      'Bağlayan şəxs profildən yazılır; istəsəniz qeyd əlavə edin (məs. hansı iş qeydi ilə görüldü).',
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'İmtina' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: DONE_TITLE })).not.toBeInTheDocument();
    });
    expect(bodies).toHaveLength(0);

    fireEvent.click(within(await card('AQ-002')).getByRole('button', { name: 'Görülüb' }));
    dialog = await screen.findByRole('dialog', { name: DONE_TITLE });
    // OB6 (owner Q717 a): the clean modal closes on Escape.
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: DONE_TITLE })).not.toBeInTheDocument();
    });
    fireEvent.click(within(await card('AQ-002')).getByRole('button', { name: 'Görülüb' }));
    dialog = await screen.findByRole('dialog', { name: DONE_TITLE });
    const note = within(dialog).getByRole('textbox', { name: 'qeyd — istəyə bağlı' });
    expect(note).toHaveAttribute('maxLength', '200');
    fireEvent.change(note, { target: { value: ' Sİ-090 ilə ' } });
    const release = holdRequests('post', '/v1/agro-tasks/:id/done');
    const confirm = within(dialog).getByRole('button', { name: 'Görülüb' });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => {
      expect(confirm).toBeDisabled();
    });
    release();
    expect(await screen.findByText('Tövsiyə bağlandı')).toBeInTheDocument();
    expect(bodies).toEqual([{ farmId: 'f1', doneNote: 'Sİ-090 ilə' }]);
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: DONE_TITLE })).not.toBeInTheDocument();
    });
    await waitFor(async () => {
      expect(await card('AQ-002')).toHaveTextContent(/✓ görülüb — Elçin Şəfa · .* · Sİ-090 ilə/);
    });
  });

  test('T7b B5-16: a blank note sends no `doneNote`', async () => {
    const bodies = bodiesOf('/agro-tasks/:id/done');
    const dialog = await openDone('AQ-002');
    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: '   ' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Görülüb' }));
    await screen.findByText('Tövsiyə bağlandı');
    expect(bodies).toEqual([{ farmId: 'f1' }]);
  });

  test('T8 B5-19: 409 and 404 close the modal with the stale toast and refetch; 403 / 500 keep it open with the error; a 422 note marks the note', async () => {
    const answers = [
      apiError(403, 'FORBIDDEN_SCOPE', 'You are not allowed to perform this action'),
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 }),
      apiError(422, 'VALIDATION', 'Validation failed', {
        details: [{ field: 'doneNote', constraints: { maxLength: 'doneNote is not valid' } }],
      }),
      apiError(409, 'STALE_UPDATE', 'The recommendation is no longer open', { rule: '3.0.4-2' }),
      apiError(404, 'NOT_FOUND', 'Recommendation not found'),
    ];
    server.use(http.post(`${v1}/agro-tasks/:id/done`, () => answers.shift()));
    let reads = 0;
    server.use(
      http.get(`${v1}/agro-tasks`, () => {
        reads += 1;
      }),
    );
    let dialog = await openDone('AQ-002');
    const confirm = () => within(dialog).getByRole('button', { name: 'Görülüb' });
    fireEvent.click(confirm());
    expect(await screen.findByText('Bu əməliyyat üçün icazəniz yoxdur.')).toBeInTheDocument();
    await waitFor(() => {
      expect(confirm()).not.toBeDisabled();
    });
    fireEvent.click(confirm());
    expect(await screen.findByText('Xəta baş verdi. Yenidən cəhd edin.')).toBeInTheDocument();
    await waitFor(() => {
      expect(confirm()).not.toBeDisabled();
    });
    fireEvent.click(confirm());
    expect(await within(dialog).findByText(/200 simvol/)).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: DONE_TITLE })).toBeInTheDocument();
    await waitFor(() => {
      expect(confirm()).not.toBeDisabled();
    });
    for (const _status of [409, 404]) {
      const before = reads;
      fireEvent.click(confirm());
      expect(await screen.findAllByText('Bu tövsiyə artıq bağlanıb.')).not.toHaveLength(0);
      await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: DONE_TITLE })).not.toBeInTheDocument();
      });
      await waitFor(() => {
        expect(reads).toBeGreaterThan(before);
      });
      if (answers.length) {
        fireEvent.click(within(await card('AQ-002')).getByRole('button', { name: 'Görülüb' }));
        dialog = await screen.findByRole('dialog', { name: DONE_TITLE });
      }
    }
  });
});
