// S3 RC1 (inventory docs/inventory/drafts/registry-catalog-frame-units-rc1.md): the catalogue detail, delete, add /
// edit and status switch on «Vahidlər». Built on the «Tövsiyəm» line of the open owner questions: Q203 a (create toast),
// Q205 a (one usage count), Q206 b (base hint), Q207 a / Q208 a (409 duplicate, modal stays), Q209 a (never blocked).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { db } from '@/mocks/db';
import { MATERIALS } from '@/mocks/materials';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

const t = i18n.t.bind(i18n);
const unitsPath = ROUTES.registryTab('units');
const SEED_COUNT = 15;
/** A used user unit (Q204 a made «litr» a system row): Topaz 100 EC's two «L» stock lines take the short of «test». */
const useTest = () =>
  MATERIALS.filter((material) => material.unit === 'L').forEach((material) => {
    material.unit = 'tst';
  });
const down = () =>
  HttpResponse.json({ error: { code: 'UNAVAILABLE', message: 'down' } }, { status: 503 });

async function openUnits() {
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(unitsPath);
  const table = await screen.findByRole('table');
  await within(table).findByRole('button', { name: 'test' });
  return { ...rendered, table };
}

const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name) as HTMLElement;

async function openDetail(name: string) {
  const rendered = await openUnits();
  await rendered.user.click(within(rendered.table).getByRole('button', { name }));
  return { ...rendered, detail: await screen.findByRole('dialog', { name }) };
}

async function openCreate() {
  const rendered = await openUnits();
  await rendered.user.click(screen.getByRole('button', { name: 'Yeni vahid' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni vahid' });
  return {
    ...rendered,
    dialog,
    name: within(dialog).getByLabelText(/Vahid adı/),
    short: within(dialog).getByLabelText(/Qısaltma/),
    add: within(dialog).getByRole('button', { name: t('common.actions.add') }),
  };
}

describe('step 3: detail and delete', () => {
  test('I-47, I-48, I-49 (Q206 b): a base unit: short, source, usage, the base hint, no buttons', async () => {
    // BW8b1: the system row KILOGRAM by its labels (Q449 a): the long name in the title (Q346 b), «kq» in «Qısaltma».
    const { detail } = await openDetail('Kiloqram');
    expect(within(detail).getByText('kq')).toBeInTheDocument();
    expect(within(detail).getByText('baza qeydi')).toBeInTheDocument();
    // One count (Q205 a): a base unit's short counts too, «kq» stock lines of every orchard (the prototype counts the
    // long name only and says «istifadə yoxdur», P:9902).
    const kq = MATERIALS.filter((material) => material.unit === 'kq').length;
    expect(kq).toBeGreaterThan(0);
    expect(await within(detail).findByText(`${String(kq)} sətir`)).toBeInTheDocument();
    expect(
      within(detail).getByText('Baza qeydidir — ad və qısaltma sistemə bağlıdır.'),
    ).toBeInTheDocument();
    expect(within(detail).queryByRole('button', { name: t('common.actions.delete') })).toBeNull();
    expect(within(detail).queryByRole('button', { name: t('common.actions.edit') })).toBeNull();
  });

  test('I-48: a unit no stock line uses: «istifadə yoxdur»', async () => {
    const { detail } = await openDetail('Hektar');
    expect(await within(detail).findByText('istifadə yoxdur')).toBeInTheDocument();
  });

  test('I-17: any text cell of a row opens its detail (P:10026-10029)', async () => {
    const { user, table } = await openUnits();
    await user.click(within(rowOf(table, 'Ton')).getByText('Çəki'));
    expect(await screen.findByRole('dialog', { name: 'Ton' })).toBeInTheDocument();
  });

  test('I-48, I-50 (Q205 a): a user unit counts stock lines of every orchard by name or short; «Sil» and «Redaktə et»', async () => {
    useTest();
    const { detail } = await openDetail('test');
    expect(within(detail).getByText('istifadəçi əlavəsi')).toBeInTheDocument();
    expect(await within(detail).findByText('2 sətir')).toBeInTheDocument();
    expect(
      within(detail).getByRole('button', { name: t('common.actions.delete') }),
    ).toBeInTheDocument();
    expect(within(detail).queryByText(/Baza qeydidir/)).toBeNull();
  });

  test('I-28: the detail «Redaktə et» opens the edit without «Sil» (P:9925)', async () => {
    const { user, detail } = await openDetail('test');
    await user.click(within(detail).getByRole('button', { name: t('common.actions.edit') }));
    const form = await screen.findByRole('dialog', { name: 'Redaktə — vahid' });
    expect(within(form).getByLabelText(/Vahid adı/)).toHaveValue('test');
    expect(within(form).getByLabelText(/Qısaltma/)).toHaveValue('tst');
    expect(within(form).queryByRole('button', { name: t('common.actions.delete') })).toBeNull();
  });

  test('I-31, I-32, I-57 (Q209 a): a used unit warns with the count, «Sil» stays red; confirm deletes once', async () => {
    const deletes = recordRequests('DELETE', '/v1/units/');
    useTest();
    const { user, detail, table } = await openDetail('test');
    await user.click(within(detail).getByRole('button', { name: t('common.actions.delete') }));
    let dialog = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    expect(dialog).toHaveTextContent('test — Vahidlər siyahısından silinəcək.');
    expect(
      await within(dialog).findByText(
        t('registry.delete.warn', { n: 2, what: t('registry.catalog.impact.units') }),
      ),
    ).toBeInTheDocument();
    expect(t('registry.delete.warn', { n: 2, what: t('registry.catalog.impact.units') })).toBe(
      'Bu qeydlə bağlı 2 anbar sətri var — silinsə tarixçə köhnə adla qalır (kağız-dəftər prinsipi).',
    );
    // Escape closes the plain confirm (CF1b, owner Q710 a; was «keeps it», P:4108).
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: t('registry.delete.title') })).toBeNull(),
    );
    // The confirm replaced the detail: open it again from the row.
    await user.click(within(table).getByRole('button', { name: 'test' }));
    const again = await screen.findByRole('dialog', { name: 'test' });
    await user.click(within(again).getByRole('button', { name: t('common.actions.delete') }));
    dialog = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    await within(dialog).findByText(
      t('registry.delete.warn', { n: 2, what: t('registry.catalog.impact.units') }),
    );
    const confirm = within(dialog).getByRole('button', { name: t('common.actions.delete') });
    expect(confirm).toBeEnabled();
    await slowDoubleClick(confirm);
    expect(
      await screen.findByText(t('registry.toast.deleted', { name: 'test' })),
    ).toBeInTheDocument();
    expect(deletes).toHaveLength(1);
    await waitFor(() => expect(within(table).queryByRole('button', { name: 'test' })).toBeNull());
    expect(screen.getByText(t('registry.subtitle', { count: SEED_COUNT - 1 }))).toBeInTheDocument();
  });

  test('I-31: a free unit: «sərbəst silinir»; the pencil modal «Sil» opens the same dialog', async () => {
    const { user, table } = await openUnits();
    await user.click(
      within(rowOf(table, 'QA-S Yeşik')).getByRole('button', { name: /Redaktə et/ }),
    );
    const form = await screen.findByRole('dialog', { name: 'Redaktə — vahid' });
    await user.click(within(form).getByRole('button', { name: t('common.actions.delete') }));
    const dialog = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    expect(await within(dialog).findByText(t('registry.delete.free'))).toBeInTheDocument();
  });

  test('I-32: a failed delete keeps the dialog and toasts the error', async () => {
    server.use(http.delete(`${env.apiBaseUrl}/v1/units/:id`, down));
    const { user, detail } = await openDetail('test');
    await user.click(within(detail).getByRole('button', { name: t('common.actions.delete') }));
    const dialog = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    await within(dialog).findByText(t('registry.delete.free'));
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.delete') }));
    expect(await screen.findByText(t('common.errors.unavailable'))).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
    expect(db.units.some((unit) => unit.name === 'test')).toBe(true);
  });
});

describe('step 4: add and edit', () => {
  test('I-51, I-52: «Yeni vahid»: labels, placeholders, create note, the save gate, name max 120', async () => {
    const { user, dialog, name, short, add } = await openCreate();
    expect(name).toHaveAttribute('placeholder', 'məs. Litr');
    expect(short).toHaveAttribute('placeholder', 'məs. l');
    expect(name).toHaveAttribute('maxLength', '120');
    expect(within(dialog).getByText(t('registry.form.createNote'))).toBeInTheDocument();
    const gate: [string, string, boolean][] = [
      ['', '', false],
      ['L', 'l', false],
      [' L ', 'l', false],
      ['Litr', ' ', false],
      ['Li', 'l', true],
      ['Litr', '0', true],
      ['Litr', '1,5', true],
      ['12', '1', true],
    ];
    for (const [nameValue, shortValue, open] of gate) {
      await user.clear(name);
      await user.clear(short);
      if (nameValue) await user.type(name, nameValue);
      if (shortValue) await user.type(short, shortValue);
      if (open) expect(add).toBeEnabled();
      else expect(add).toBeDisabled();
    }
    await user.clear(name);
    await user.type(name, 'x'.repeat(130));
    expect(name).toHaveValue('x'.repeat(120));
  });

  test('I-53 (Q203 a): «Litr» + «l» is added after the user rows, toast «Yadda saxlanıldı», one POST on a double click', async () => {
    const posts = recordRequests('POST', '/v1/units');
    const { user, table, name, short, add } = await openCreate();
    await user.type(name, ' Qab ');
    await user.type(short, ' q ');
    await slowDoubleClick(add);
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    expect(posts).toHaveLength(1);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const row = await within(table).findByRole('button', { name: 'Qab' });
    const cells = within(row.closest('tr') as HTMLElement).getAllByRole('cell');
    expect(cells.slice(0, 3).map((cell) => cell.textContent)).toEqual([
      'Qab',
      'İstifadəçi əlavəsi',
      'q',
    ]);
    expect(within(table).getAllByRole('row').at(-1)).toBe(row.closest('tr'));
    expect(screen.getByText(t('registry.subtitle', { count: SEED_COUNT + 1 }))).toBeInTheDocument();
  });

  // BW8b1: the backend's 3.10.5-unique has no `details` yet (BR-26), so the error names the typed name and cannot say
  // the unit is off. A system unit is stored in English: the app refuses its label itself and names it (owner Q498 a,
  // gate BG1a G-1; AN-285).
  test('I-54 (Q207 a): a folded duplicate of any unit keeps the modal with the field error', async () => {
    const { user, dialog, name, short, add } = await openCreate();
    await user.type(short, 'x');
    for (const [typed, text] of [
      ['DƏST', '«dəst» adlı vahid artıq var.'],
      ['TEST', '«TEST» adlı vahid artıq var.'],
      ['bağlama', '«bağlama» adlı vahid artıq var.'],
    ] as const) {
      await user.clear(name);
      await user.type(name, typed);
      await user.click(add);
      expect(await within(dialog).findByText(text)).toBeInTheDocument();
      expect(dialog).toBeInTheDocument();
    }
    expect(db.units).toHaveLength(SEED_COUNT);
    // Typing again clears the error.
    await user.type(name, 'z');
    expect(within(dialog).queryByText(/adlı vahid artıq var/)).toBeNull();
  });

  test('I-54: a failed create keeps the modal and toasts the error', async () => {
    server.use(http.post(`${env.apiBaseUrl}/v1/units`, down));
    const { user, dialog, name, short, add } = await openCreate();
    await user.type(name, 'Qab');
    await user.type(short, 'q');
    await user.click(add);
    expect(await screen.findByText(t('common.errors.unavailable'))).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
    await waitFor(() => expect(add).toBeEnabled());
  });

  test('I-55, I-56: the pencil edit: prefilled, edit note, «Sil»; unchanged save toasts «test yeniləndi»', async () => {
    const { user, table } = await openUnits();
    await user.click(within(rowOf(table, 'test')).getByRole('button', { name: /Redaktə et/ }));
    const form = await screen.findByRole('dialog', { name: 'Redaktə — vahid' });
    expect(within(form).getByText(t('registry.form.editNote'))).toBeInTheDocument();
    expect(
      within(form).getByRole('button', { name: t('common.actions.delete') }),
    ).toBeInTheDocument();
    const short = within(form).getByLabelText(/Qısaltma/);
    const save = within(form).getByRole('button', { name: t('common.actions.save') });
    await user.clear(short);
    expect(save).toBeDisabled();
    await user.type(short, 'tst');
    await user.click(save);
    expect(
      await screen.findByText(t('registry.toast.updated', { name: 'test' })),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  test('I-56 (Q208 a): a rename onto another unit is refused with the rename text; a free rename saves', async () => {
    const { user, table } = await openUnits();
    await user.click(within(rowOf(table, 'test')).getByRole('button', { name: /Redaktə et/ }));
    const form = await screen.findByRole('dialog', { name: 'Redaktə — vahid' });
    const name = within(form).getByLabelText(/Vahid adı/);
    const save = within(form).getByRole('button', { name: t('common.actions.save') });
    await user.clear(name);
    // BW8b1: no `details` on the 422 (BR-26): the text names the typed name.
    await user.type(name, 'QA-QUTU');
    await user.click(save);
    expect(
      await within(form).findByText(
        '«QA-QUTU» adlı qeyd artıq var — ad dəyişdirilmədi (hərf ölçüsü və i/ı fərqi eyni ad sayılır).',
      ),
    ).toBeInTheDocument();
    await user.clear(name);
    await user.type(name, 'Test 2');
    await user.click(save);
    expect(
      await screen.findByText(t('registry.toast.updated', { name: 'Test 2' })),
    ).toBeInTheDocument();
    expect(await within(table).findByRole('button', { name: 'Test 2' })).toBeInTheDocument();
  });

  test('I-20: switching a unit off is confirmed, dims the row; on again in one click, one PATCH', async () => {
    const patches = recordRequests('PATCH', '/v1/units/');
    const { user, table } = await openUnits();
    const name = 'QA-Qutu';
    await user.click(within(rowOf(table, name)).getByRole('switch'));
    const confirm = await screen.findByRole('dialog', {
      name: t('registry.deactivate.title', { name }),
    });
    await user.click(
      within(confirm).getByRole('button', { name: t('registry.deactivate.confirm') }),
    );
    expect(await screen.findByText(t('registry.toast.deactivated', { name }))).toBeInTheDocument();
    await waitFor(() => expect(rowOf(table, name)).toHaveClass('opacity-50'));
    const toggle = within(rowOf(table, name)).getByRole('switch');
    expect(toggle).toHaveAttribute('title', t('registry.inactiveHint'));
    await slowDoubleClick(toggle);
    expect(await screen.findByText(t('registry.toast.activated', { name }))).toBeInTheDocument();
    expect(patches).toHaveLength(2);
    await waitFor(() => expect(rowOf(table, name)).not.toHaveClass('opacity-50'));
  });

  test('I-20: a failed switch toasts the error and the switch stays', async () => {
    server.use(http.patch(`${env.apiBaseUrl}/v1/units/:id`, down));
    const { user, table } = await openUnits();
    const toggle = within(rowOf(table, 'Bağlama')).getByRole('switch');
    await user.click(toggle);
    expect(await screen.findByText(t('common.errors.unavailable'))).toBeInTheDocument();
    await waitFor(() => expect(toggle).toBeEnabled());
    expect(toggle).not.toBeChecked();
  });
});
