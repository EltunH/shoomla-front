// S3 RC5 (inventory docs/inventory/drafts/registry-catalog-tasks-rc5.md): the «Əməliyyatlar» detail (norm, median,
// work entries), «Yeni əməliyyat növü» (units, «+ Yeni vahid», group, material need, norm), «Redaktə — əməliyyat növü»
// (unit lock, rename), the switch and the delete. Built on the «Tövsiyəm» line of the open owner questions: Q236 a
// (norm: empty or a number > 0), Q240 a (one material value per orchard, last write wins), Q242 a (observation detail),
// Q244 b («Sil» inside the edit modal), Q245 a (the norm label once), Q246 a + Q248 a + Q215 a (every duplicate is the
// field error), Q247 a (a refused task writes no unit), Q249 a (lines keep the written name, lock by id; vault R-25), Q276 a (a used task type is
// not deleted).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { TASK_TYPES } from '@/mocks/fieldWork';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';

const t = i18n.t.bind(i18n);
const tasksPath = ROUTES.registryTab('tasks');
const POST_PATH = /\/v1\/task-types$/;

const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name) as HTMLElement;
const task = (farmId: string, name: string) =>
  TASK_TYPES.find((item) => item.farmId === farmId && item.name === name);
/** The detail's key / value rows «label | value» and its relations. */
const detailRows = (dialog: HTMLElement) =>
  [...dialog.querySelectorAll('dl > div')].map((row) =>
    [...row.children].map((part) => part.textContent).join(' | '),
  );

async function openTasks(email = 'sahib@shoomla.az') {
  signInAs(email);
  const rendered = renderApp(tasksPath);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, 'Budama')).toBeTruthy());
  return { ...rendered, table };
}

async function openDetail(name: string, email?: string) {
  const rendered = await openTasks(email);
  await rendered.user.click(within(rowOf(rendered.table, name)).getByRole('button', { name }));
  const dialog = await screen.findByRole('dialog', { name });
  return { ...rendered, dialog };
}

async function openCreate() {
  const rendered = await openTasks();
  await rendered.user.click(screen.getByRole('button', { name: 'Yeni əməliyyat' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni əməliyyat növü' });
  return { ...rendered, dialog, ...formOf(dialog) };
}

function formOf(dialog: HTMLElement) {
  return {
    name: within(dialog).getByLabelText(/^Ad/),
    group: within(dialog).getByLabelText<HTMLSelectElement>(/^Qrup — formada nə soruşulur/),
    material: within(dialog).getByLabelText<HTMLSelectElement>(/^Material tələbi/),
    norm: within(dialog).getByLabelText(/^Norma — adambaşı\/gün \(bu bağ üçün\)/),
    unit: () => within(dialog).queryByLabelText<HTMLSelectElement>(/^Vahid/),
    save: within(dialog).getByRole('button', {
      name: new RegExp(`^(${t('common.actions.add')}|${t('common.actions.save')})$`),
    }),
  };
}

async function openEdit(name: string, farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  const rendered = await openTasks();
  await rendered.user.click(
    within(rowOf(rendered.table, name)).getByRole('button', { name: `Redaktə et: ${name}` }),
  );
  const dialog = await screen.findByRole('dialog', { name: 'Redaktə — əməliyyat növü' });
  return { ...rendered, dialog, ...formOf(dialog) };
}

const HOW =
  'Necə hesablanır | adambaşı/gün = işin həcmi ÷ işləyən nəfər sayı; median — bu bağda bu iş növünün son 10 ' +
  'qeydinin ortanc dəyəri. Kişi və qadın AYRILMIR — gündəlik haqq cinsə görə fərqlidir, norma eynidir.';

describe('step 5: detail', () => {
  test('I-25 .. I-29, B-24: base «Budama»: rows, the median of the completed lines, entries, the base hint', async () => {
    const { dialog } = await openDetail('Budama');
    expect(detailRows(dialog)).toEqual([
      'Qrup | Adi iş',
      'Vahid | cərgə',
      'Material tələbi | tələb olunmur',
      'Norma — adambaşı/gün | yazılmayıb — son 10 qeydin medianı işləyir',
      'Son 10 qeydin medianı | 5 cərgə · 7 qeyd',
      HOW,
      'Mənbə | baza qeydi',
      'İş qeydləri | 11 qeyd',
    ]);
    expect(within(dialog).getByText(t('registry.catalog.baseHint.tasks'))).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: t('common.actions.edit') })).toBeNull();
  });

  test('I-26, I-27, B-23: a user task with a hand norm and < 5 lines: «400 metr — əl ilə (reyestr)», «hesablanmır»', async () => {
    const { dialog } = await openDetail('Kölgələmə toru');
    expect(detailRows(dialog)).toEqual([
      'Qrup | Dərman-gübrə',
      'Vahid | metr',
      'Material tələbi | tələb olunur',
      'Norma — adambaşı/gün | 400 metr — əl ilə (reyestr)',
      'Son 10 qeydin medianı | hesablanmır — ≥5 tamamlanmış qeyd lazımdır',
      HOW,
      'Mənbə | istifadəçi əlavəsi',
      'İş qeydləri | qeyd yoxdur',
    ]);
    expect(
      within(dialog).getByRole('button', { name: t('common.actions.delete') }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: t('common.actions.edit') }),
    ).toBeInTheDocument();
  });

  test('B-26 (Q242 a): an observation task: «— müşahidə işi (kəmiyyətsiz)», no median row', async () => {
    const { dialog } = await openDetail('Scouting');
    expect(detailRows(dialog)).toEqual([
      'Qrup | Adi iş',
      'Vahid | müşahidə (kəmiyyətsiz)',
      'Material tələbi | tələb olunmur',
      'Norma — adambaşı/gün | — müşahidə işi (kəmiyyətsiz)',
      HOW,
      'Mənbə | baza qeydi',
      'İş qeydləri | 1 qeyd',
    ]);
  });

  test('B-27: «Bütün bağlar»: «bağ seçin — norma bağ-bağdır», no median row, entries of every orchard', async () => {
    useFarmScopeStore.setState({ selection: 'all' });
    const { dialog } = await openDetail('Budama');
    expect(detailRows(dialog)).toContain('Norma — adambaşı/gün | bağ seçin — norma bağ-bağdır');
    expect(detailRows(dialog).some((row) => row.startsWith('Son 10 qeydin medianı'))).toBe(false);
    expect(detailRows(dialog)).toContain('İş qeydləri | 12 qeyd');
  });

  test('B-51: Mühasib on a user task: the wide card, no buttons', async () => {
    const { dialog } = await openDetail('Kölgələmə toru', 'muhasib@shoomla.az');
    expect(within(dialog).queryByRole('button', { name: t('common.actions.delete') })).toBeNull();
    expect(detailRows(dialog)).toContain('Norma — adambaşı/gün | 400 metr — əl ilə (reyestr)');
  });
});

describe('step 6: create', () => {
  test('I-30 .. I-33 (Q245 a), B-28: fields, options, defaults, the save gate', async () => {
    const { user, dialog, name, group, material, norm, unit, save } = await openCreate();
    expect(name).toHaveAttribute('placeholder', 'məs. Kölgələmə toru çəkilməsi');
    // One unit catalogue (Q204 a, 3.10-registry.md:18, :73): the active system units, «müşahidə», the active user units.
    expect([...unit()!.options].map((option) => option.text)).toEqual([
      // BW8b1: a system unit by its short (owner Q346 b); «dəst» is a user unit (Q496 b).
      'əd',
      'metr',
      'kq',
      'L',
      'cərgə',
      'ha',
      't',
      '₼',
      'müşahidə',
      'dəst',
      'test',
      'QA-Qutu',
      'QA-S Ağac',
      'QA-S Yeşik',
      'cüt',
      '+ Yeni vahid əlavə et',
    ]);
    expect(unit()).toHaveDisplayValue('cərgə');
    expect([...group.options].map((option) => option.text)).toEqual([
      'Adi iş',
      'Suvarma',
      'Dərman-gübrə',
    ]);
    expect(group).toHaveDisplayValue('Adi iş');
    expect([...material.options].map((option) => option.text)).toEqual([
      'Tələb olunmur',
      'Tələb olunur',
    ]);
    expect(material).toHaveDisplayValue('Tələb olunmur');
    expect(norm).toHaveAttribute('placeholder', 'məs. 400 — boşdursa son işlərin medianı işləyir');
    expect(
      within(dialog).getByText('Norma — adambaşı/gün (bu bağ üçün)').parentElement!.textContent,
    ).toBe('Norma — adambaşı/gün (bu bağ üçün) (istəyə bağlı)');
    expect(within(dialog).getByText(t('registry.form.createNote'))).toBeInTheDocument();
    for (const typed of ['', 'K', ' K ']) {
      await user.clear(name);
      if (typed) await user.type(name, typed);
      expect(save).toBeDisabled();
    }
    await user.clear(name);
    await user.type(name, ' Kö ');
    expect(save).toBeEnabled();
  });

  test('I-32, B-29: «+ Yeni vahid» shows the two inputs; the save needs both', async () => {
    const { user, dialog, name, unit, save } = await openCreate();
    await user.type(name, 'Tor qurma');
    await user.selectOptions(unit()!, '+ Yeni vahid əlavə et');
    const newName = within(dialog).getByRole('textbox', { name: 'Yeni vahid adı' });
    const newShort = within(dialog).getByRole('textbox', { name: 'Qısaltma' });
    expect(newName).toHaveAttribute('placeholder', 'yeni vahid adı — məs. bağlama');
    expect(newShort).toHaveAttribute('placeholder', 'qısaltma * — məs. bğl');
    expect(save).toBeDisabled();
    await user.type(newName, 'b');
    expect(save).toBeDisabled();
    await user.type(newShort, ' ');
    expect(save).toBeDisabled();
    await user.type(newShort, 'b');
    expect(save).toBeEnabled();
  });

  test.each([
    ['budama', 'Budama'],
    ['Budama', 'Budama'],
    ['İplə Bağlama', 'İplə bağlama'],
    ['IPLƏ BAĞLAMA', 'İplə bağlama'],
    ['OT BİÇİNİ', 'Ot biçini'],
    ['MƏHSUL YIĞIMI', 'Məhsul yığımı'],
  ])(
    'I-36, I-37 (Q246 a, Q248 a): «%s» is refused as the field error naming «%s»; the modal stays',
    async (typed, existing) => {
      const posts = recordRequests('POST', POST_PATH);
      const { user, dialog, name, save } = await openCreate();
      await user.type(name, typed);
      await user.click(save);
      expect(
        await within(dialog).findByText(
          `«${existing}» adlı əməliyyat növü artıq var — yenisi yaradılmadı.`,
        ),
      ).toBeInTheDocument();
      expect(name).toHaveAttribute('aria-invalid', 'true');
      expect(posts).toHaveLength(1);
      expect(screen.getByRole('dialog', { name: 'Yeni əməliyyat növü' })).toBeInTheDocument();
    },
  );

  test('I-38 (Q247 a): a refused task writes no «+ Yeni vahid» unit', async () => {
    const { user, dialog, name, unit, save } = await openCreate();
    await user.type(name, 'budama');
    await user.selectOptions(unit()!, '+ Yeni vahid əlavə et');
    await user.type(within(dialog).getByRole('textbox', { name: 'Yeni vahid adı' }), 'kisə');
    await user.type(within(dialog).getByRole('textbox', { name: 'Qısaltma' }), 'ks');
    await user.click(save);
    expect(await within(dialog).findByText(/adlı əməliyyat növü artıq var/)).toBeInTheDocument();
    expect(db.units.some((item) => item.name === 'kisə')).toBe(false);
  });

  test('I-34, I-35, I-39, B-37: a valid task: one request on a double click, «Yadda saxlanıldı», the row with its norm', async () => {
    const posts = recordRequests('POST', POST_PATH);
    const { user, table, name, group, unit, norm, save } = await openCreate();
    await user.type(name, 'Kölgə toru 2');
    await user.selectOptions(unit()!, 'metr');
    await user.selectOptions(group, 'Dərman-gübrə');
    await user.type(norm, '400');
    await slowDoubleClick(save);
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    expect(posts).toHaveLength(1);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(rowOf(table, 'Kölgə toru 2')).toBeTruthy());
    expect(
      within(rowOf(table, 'Kölgə toru 2'))
        .getAllByRole('cell')
        .slice(1, 4)
        .map((cell) => cell.textContent),
    ).toEqual(['Dərman-gübrə', 'metr', 'həmişə (dərman-gübrə)']);
    expect(within(rowOf(table, 'Kölgə toru 2')).getByRole('textbox')).toHaveValue('400');
    expect(task('f1', 'Kölgə toru 2')).toMatchObject({
      group: 'SPRAY_FERT',
      norm: 400,
      unit: 'metr',
    });
    expect(await screen.findByText(t('registry.subtitle', { count: 13 }))).toBeInTheDocument();
  });

  test('I-38: a new unit with a valid task: «Vahid əlavə olundu: bağlam (bğm)», the unit in the catalogue', async () => {
    const { user, dialog, name, unit, save } = await openCreate();
    await user.type(name, 'Tor qurma');
    await user.selectOptions(unit()!, '+ Yeni vahid əlavə et');
    await user.type(within(dialog).getByRole('textbox', { name: 'Yeni vahid adı' }), 'bağlam');
    await user.type(within(dialog).getByRole('textbox', { name: 'Qısaltma' }), 'bğm');
    await user.click(save);
    expect(await screen.findByText('Vahid əlavə olundu: bağlam (bğm)')).toBeInTheDocument();
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    expect(db.units.find((item) => item.name === 'bağlam')).toMatchObject({
      shortName: 'bğm',
      active: true,
    });
    expect(task('f1', 'Tor qurma')?.unit).toBe('bağlam');
  });

  test('B-34: unit «müşahidə» with a norm: an observation task, no norm stored', async () => {
    const { user, table, name, unit, norm, save } = await openCreate();
    await user.type(name, 'Müşahidə turu');
    await user.selectOptions(unit()!, 'müşahidə');
    await user.type(norm, '5');
    await user.click(save);
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    expect(task('f1', 'Müşahidə turu')).toMatchObject({ unit: null, norm: null });
    await waitFor(() =>
      expect(
        within(rowOf(table, 'Müşahidə turu')).getByText('— müşahidə işi (kəmiyyətsiz)'),
      ).toBeInTheDocument(),
    );
  });

  test.each(['0', 'abc'])(
    'B-33 (Q236 a): norm «%s» is the field error, nothing written',
    async (typed) => {
      const { user, dialog, name, norm, save } = await openCreate();
      await user.type(name, 'Norma sınaq');
      await user.type(norm, typed);
      await user.click(save);
      expect(
        await within(dialog).findByText('Norma 0-dan böyük rəqəm olmalıdır (məs. 400 və ya 1,5).'),
      ).toBeInTheDocument();
      expect(task('f1', 'Norma sınaq')).toBeUndefined();
    },
  );
});

describe('step 7: edit, switch, delete', () => {
  test('I-41, I-42, B-39 (Q244 b): a task with completed lines: the unit lock box, the prefill, «Sil» in the modal', async () => {
    const { dialog, name, group, material, norm, unit } = await openEdit('Tor çəkmə', 'f2');
    expect(unit()).toBeNull();
    expect(
      within(dialog).getByText(
        'metr — dəyişmir: bu növdə 2 tamamlanmış iş var (köhnə faktlar, norma və haqq bu vahiddədir). Başqa ' +
          'vahid lazımdırsa, yeni iş növü yaradın.',
      ),
    ).toBeInTheDocument();
    expect(name).toHaveValue('Tor çəkmə');
    expect(group).toHaveDisplayValue('Adi iş');
    expect(material).toHaveDisplayValue('Tələb olunur');
    expect(norm).toHaveValue('400');
    expect(
      within(dialog).getByRole('button', { name: t('common.actions.delete') }),
    ).toBeInTheDocument();
  });

  test.each(['Budama', 'budama', 'Torpaq yumşaltma'])(
    'I-44, B-40 (Q248 a): a rename onto «%s» is the field error, the modal stays',
    async (typed) => {
      const { user, dialog, name, save } = await openEdit('Tor çəkmə', 'f2');
      await user.clear(name);
      await user.type(name, typed);
      await user.click(save);
      expect(
        await within(dialog).findByText('Bu adda əməliyyat növü artıq var — ad dəyişilmədi.'),
      ).toBeInTheDocument();
      expect(task('f2', 'Tor çəkmə')).toBeTruthy();
    },
  );

  test('B-41: a save without a change toasts «Tor çəkmə yeniləndi» and closes', async () => {
    const { user, save } = await openEdit('Tor çəkmə', 'f2');
    await user.click(save);
    expect(await screen.findByText('Tor çəkmə yeniləndi')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  test('B-42 (Q249 a): rename + norm: the row and its norm follow; the lock stays (by id)', async () => {
    const { user, table, name, norm, save } = await openEdit('Tor çəkmə', 'f2');
    await user.clear(name);
    await user.type(name, 'Tor çəkmə 2');
    await user.clear(norm);
    await user.type(norm, '450');
    await user.click(save);
    expect(await screen.findByText('Tor çəkmə 2 yeniləndi')).toBeInTheDocument();
    await waitFor(() => expect(rowOf(table, 'Tor çəkmə 2')).toBeTruthy());
    expect(within(rowOf(table, 'Tor çəkmə 2')).getByRole('textbox')).toHaveValue('450');
    await user.click(
      within(rowOf(table, 'Tor çəkmə 2')).getByRole('button', { name: 'Redaktə et: Tor çəkmə 2' }),
    );
    const again = await screen.findByRole('dialog', { name: 'Redaktə — əməliyyat növü' });
    expect(within(again).queryByLabelText(/^Vahid/)).toBeNull();
    expect(
      within(again).getByText(/^metr — dəyişmir: bu növdə 2 tamamlanmış iş var/),
    ).toBeInTheDocument();
  });

  test('B-43 (Q240 a): the form’s material need after a row toggle: the last write wins', async () => {
    const { user, table } = await openTasks();
    await user.click(
      within(rowOf(table, 'Baxış işi')).getByRole('button', { name: 'Tələb olunmur' }),
    );
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    await user.click(
      within(rowOf(table, 'Baxış işi')).getByRole('button', { name: 'Redaktə et: Baxış işi' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Redaktə — əməliyyat növü' });
    const form = formOf(dialog);
    expect(form.material).toHaveDisplayValue('Tələb olunur');
    await user.selectOptions(form.material, 'Tələb olunmur');
    await user.click(form.save);
    expect(await screen.findByText('Baxış işi yeniləndi')).toBeInTheDocument();
    await waitFor(() =>
      expect(
        within(rowOf(table, 'Baxış işi')).getByRole('button', { name: 'Tələb olunmur' }),
      ).toBeInTheDocument(),
    );
  });

  test('B-44: a group change to «Dərman-gübrə» makes the material cell «həmişə (dərman-gübrə)»', async () => {
    const { user, table, group, unit, save } = await openEdit('Baxış işi');
    expect(unit()).toHaveDisplayValue('müşahidə');
    await user.selectOptions(unit()!, 'əd');
    await user.selectOptions(group, 'Dərman-gübrə');
    await user.click(save);
    expect(await screen.findByText('Baxış işi yeniləndi')).toBeInTheDocument();
    await waitFor(() =>
      expect(within(rowOf(table, 'Baxış işi')).getAllByRole('cell')[3]).toHaveTextContent(
        'həmişə (dərman-gübrə)',
      ),
    );
    // AU-fix: the picker shows the short, the task stores the language-independent text.
    expect(task('f1', 'Baxış işi')).toMatchObject({ unit: 'ədəd', group: 'SPRAY_FERT' });
  });

  test('I-21: switching «Budama» off is confirmed, toasts, dims the row; base rows have no pencil', async () => {
    const { user, table } = await openTasks();
    expect(
      within(rowOf(table, 'Budama')).queryByRole('button', { name: 'Redaktə et: Budama' }),
    ).toBeNull();
    await user.click(within(rowOf(table, 'Budama')).getByRole('switch'));
    const confirm = await screen.findByRole('dialog', {
      name: t('registry.deactivate.title', { name: 'Budama' }),
    });
    await user.click(
      within(confirm).getByRole('button', { name: t('registry.deactivate.confirm') }),
    );
    expect(await screen.findByText('Budama — deaktiv edildi')).toBeInTheDocument();
    await waitFor(() => expect(rowOf(table, 'Budama')).toHaveClass('opacity-50'));
    expect(task('f1', 'Budama')?.active).toBe(false);
    expect(task('f2', 'Budama')?.active).toBe(true);
  });

  test('I-23, I-24, B-47: an unused task: «sərbəst silinir», «Kölgələmə toru silindi», the row is gone', async () => {
    const { user, table, dialog } = await openEdit('Kölgələmə toru');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.delete') }));
    const confirm = await screen.findByRole('dialog', { name: 'Silinsin?' });
    expect(
      within(confirm)
        .getByText(/Kölgələmə toru/)
        .closest('p')!.textContent,
    ).toBe('Kölgələmə toru — Əməliyyatlar siyahısından silinəcək.');
    expect(await within(confirm).findByText(t('registry.delete.free'))).toBeInTheDocument();
    await user.click(within(confirm).getByRole('button', { name: t('common.actions.delete') }));
    expect(await screen.findByText('Kölgələmə toru silindi')).toBeInTheDocument();
    await waitFor(() => expect(rowOf(table, 'Kölgələmə toru')).toBeUndefined());
    expect(task('f1', 'Kölgələmə toru')).toBeUndefined();
  });

  test('B-46 (Q276 b, B3): a task with work entries warns with the count and is deleted', async () => {
    const { user, dialog } = await openEdit('Tor çəkmə', 'f2');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.delete') }));
    const confirm = await screen.findByRole('dialog', { name: 'Silinsin?' });
    expect(
      await within(confirm).findByText(
        'Bu qeydlə bağlı 2 iş qeydi var — silinsə tarixçə köhnə adla qalır (kağız-dəftər prinsipi).',
      ),
    ).toBeInTheDocument();
    await user.click(within(confirm).getByRole('button', { name: t('common.actions.delete') }));
    expect(await screen.findByText('Tor çəkmə silindi')).toBeInTheDocument();
  });

  test('B-47: the detail «Sil» of an unused observation task deletes it', async () => {
    const { user, dialog } = await openDetail('Baxış işi');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.delete') }));
    const confirm = await screen.findByRole('dialog', { name: 'Silinsin?' });
    await within(confirm).findByText(t('registry.delete.free'));
    await user.click(within(confirm).getByRole('button', { name: t('common.actions.delete') }));
    expect(await screen.findByText('Baxış işi silindi')).toBeInTheDocument();
  });
});
