// Slice AU-fix (docs/inventory/drafts/au-pregate-readers.md AU-R1, AU-R2; docs/inventory/drafts/bw8b-registry-catalogues.md
// BW8b1 unit text). AU-R1: a switched-off party's name in a full party form answers «‹X› söndürülüb — Reyestrdə aktiv
// edin», picks nothing, writes nothing (owner Q505 a, «Tövsiyəm»). AU-R2: the inline quick add «+ «X» — yeni … kimi
// əlavə et» (`useQuickParty`, Gəlir / Məsrəf / Sərmayə / Saxlama lotu) reads the same 422: the same type picks the
// existing party with the prototype's «artıq var — mövcud tərəf seçildi.» (P:15493), a switched-off one gets the AU-R1
// text, another type's name the full form's clash text (P:16525; the prototype's inline add has no clash check and would
// write a second same-named party, P:15491-15492, which the backend refuses, Z-17). BW8b1: the task-type and material
// forms show a system unit by its label but store the language-independent text (until BW8b4 / BW8b5 send `unitId`).
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { TASK_TYPES } from '@/mocks/fieldWork';
import { MATERIALS } from '@/mocks/materials';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
type Drawer = 'income' | 'opex' | 'capex' | 'lot';

const TITLE: Record<Drawer, () => string> = {
  income: () => t('finance.incomeForm.title'),
  opex: () => t('finance.expenseForm.title'),
  capex: () => t('finance.capexForm.title'),
  lot: () => t('finance.lotForm.title'),
};
const ACTION: Record<Drawer, () => string> = {
  income: () => t('finance.tabs.income.action'),
  opex: () => t('finance.tabs.opex.action'),
  capex: () => t('finance.tabs.capex.action'),
  lot: () => t('finance.tabs.storage-lots.action'),
};
const TAB: Record<Drawer, string> = {
  income: 'income',
  opex: 'opex',
  capex: 'capex',
  lot: 'storage-lots',
};

async function openDrawer(kind: Drawer) {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=${TAB[kind]}`);
  await view.user.click(await screen.findByRole('button', { name: ACTION[kind]() }));
  const drawer = within(await screen.findByRole('dialog', { name: TITLE[kind]() }));
  if (kind === 'lot') {
    await view.user.click(
      drawer.getByRole('button', { name: t('finance.lotForm.sourcePurchase') }),
    );
  }
  const label =
    kind === 'income'
      ? /^Müştəri/
      : kind === 'lot'
        ? new RegExp(`^${t('finance.lotForm.seller')}`)
        : /^Tərəf/;
  const picker = await drawer.findByRole('combobox', { name: label });
  return { ...view, drawer, picker };
}

const partiesNamed = (name: string) => db.parties.filter((party) => party.name === name);
const switchOff = (name: string) => {
  const party = db.parties.find((item) => item.farmId === 'f1' && item.name === name);
  if (!party) throw new Error(`No seed party ${name}`);
  party.active = false;
};
const switchedOff = (name: string) => t('registry.form.switchedOff', { name });

/** Types `name` into a party picker and clicks its inline quick add row. */
async function quickAdd(
  user: ReturnType<typeof renderApp>['user'],
  picker: HTMLElement,
  row: string,
  name: string,
) {
  await user.click(picker);
  await user.type(picker, name);
  await user.click(await screen.findByRole('button', { name: row }));
}
const quickCustomer = (name: string) => t('finance.incomeForm.quickCustomer', { name });
const quickSupplier = (name: string) => t('finance.expenseForm.quickParty', { name });

/** Opens the drawer's full party form and saves `name` in it. */
async function fullForm(
  user: ReturnType<typeof renderApp>['user'],
  picker: HTMLElement,
  fullLabel: string,
  type: 'CUSTOMER' | 'SUPPLIER',
  name: string,
) {
  await user.click(picker);
  await user.click(await screen.findByRole('button', { name: fullLabel }));
  const form = within(
    await screen.findByRole('dialog', { name: t(`registry.form.newTitle.${type}`) }),
  );
  await user.type(form.getByLabelText(t('registry.form.name'), { exact: false }), name);
  await user.click(form.getByRole('button', { name: t('common.actions.add') }));
  return form;
}

describe('AU-R1: a switched-off party typed in the full party form (owner Q505 a)', () => {
  test('X-1: Gəlir «fermer kooperativi» → the switched-off text, the form stays, nothing picked or written', async () => {
    const posts = recordRequests('POST', /\/v1\/parties$/);
    const { user, picker } = await openDrawer('income');
    await fullForm(
      user,
      picker,
      t('finance.incomeForm.addCustomer'),
      'CUSTOMER',
      'fermer kooperativi',
    );
    expect(await screen.findByText(switchedOff('Fermer Kooperativi'))).toBeInTheDocument();
    expect(screen.queryByText(/mövcud müştəri seçildi/)).toBeNull();
    expect(
      screen.getByRole('dialog', { name: t('registry.form.newTitle.CUSTOMER') }),
    ).toBeInTheDocument();
    expect(picker).toHaveValue('');
    expect(posts).toHaveLength(1);
    expect(partiesNamed('Fermer Kooperativi')).toMatchObject([{ id: 'pty-c-05', active: false }]);
  });

  test('X-2: Məsrəf, a switched-off supplier «box pak mmc» → the same text with the stored name', async () => {
    switchOff('Box Pak MMC');
    const { user, picker } = await openDrawer('opex');
    await fullForm(user, picker, t('finance.expenseForm.addParty'), 'SUPPLIER', 'box pak mmc');
    expect(await screen.findByText(switchedOff('Box Pak MMC'))).toBeInTheDocument();
    expect(
      screen.getByRole('dialog', { name: t('registry.form.newTitle.SUPPLIER') }),
    ).toBeInTheDocument();
    expect(picker).toHaveValue('');
  });

  test('X-3: Reyestr › Müştərilər «Yeni müştəri» «FERMER KOOPERATIVI» → the same text, the form stays', async () => {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(ROUTES.registryTab('customers'));
    await screen.findByRole('table');
    await user.click(screen.getByRole('button', { name: t('registry.form.newTitle.CUSTOMER') }));
    const form = within(
      await screen.findByRole('dialog', { name: t('registry.form.newTitle.CUSTOMER') }),
    );
    await user.type(
      form.getByLabelText(t('registry.form.name'), { exact: false }),
      'FERMER KOOPERATIVI',
    );
    await user.click(form.getByRole('button', { name: t('common.actions.add') }));
    expect(await screen.findByText(switchedOff('Fermer Kooperativi'))).toBeInTheDocument();
    expect(
      screen.getByRole('dialog', { name: t('registry.form.newTitle.CUSTOMER') }),
    ).toBeInTheDocument();
  });

  test('X-4 (reader re-check): an active same-type name still picks the existing customer (AU2 B-10)', async () => {
    const { user, picker } = await openDrawer('income');
    await fullForm(user, picker, t('finance.incomeForm.addCustomer'), 'CUSTOMER', 'aaf meyvə mmc');
    expect(
      await screen.findByText(
        t('registry.form.duplicateSelected', { name: 'Aaf Meyvə MMC', type: 'müştəri' }),
      ),
    ).toBeInTheDocument();
    await waitFor(() => expect(picker).toHaveValue('Aaf Meyvə MMC'));
  });
});

describe('AU-R2: the inline quick add on a used name (useQuickParty)', () => {
  test('Q-1: Gəlir «Fermer Kooperativi» (switched off) → the AU-R1 text, nothing picked or written', async () => {
    const { user, picker } = await openDrawer('income');
    await quickAdd(user, picker, quickCustomer('Fermer Kooperativi'), 'Fermer Kooperativi');
    expect(await screen.findByText(switchedOff('Fermer Kooperativi'))).toBeInTheDocument();
    expect(screen.queryByText(t('common.errors.generic'))).toBeNull();
    expect(picker).toHaveValue('');
    expect(partiesNamed('Fermer Kooperativi')).toHaveLength(1);
  });

  test('Q-2: Gəlir «AgroKimya MMC» (a supplier) → the clash text, nothing picked', async () => {
    const { user, picker } = await openDrawer('income');
    await quickAdd(user, picker, quickCustomer('AgroKimya MMC'), 'AgroKimya MMC');
    expect(
      await screen.findByText(
        t('registry.form.clash', {
          name: 'AgroKimya MMC',
          type: 'təchizatçı',
          typed: 'AgroKimya MMC',
          own: 'müştəri',
        }),
      ),
    ).toBeInTheDocument();
    expect(picker).toHaveValue('');
    expect(partiesNamed('AgroKimya MMC')).toHaveLength(1);
  });

  test('Q-3: Gəlir, a customer another writer added after the picker loaded → picked with «mövcud tərəf seçildi»', async () => {
    const { user, picker } = await openDrawer('income');
    const base = db.parties.find((party) => party.id === 'pty-c-06');
    db.parties = [
      ...db.parties,
      { ...base!, id: 'pty-qa-late-c', name: 'QA Gec Alıcı', active: true },
    ];
    await quickAdd(user, picker, quickCustomer('QA Gec Alıcı'), 'QA Gec Alıcı');
    expect(
      await screen.findByText(t('registry.form.quickDuplicateSelected', { name: 'QA Gec Alıcı' })),
    ).toBeInTheDocument();
    await waitFor(() => expect(picker).toHaveValue('QA Gec Alıcı'));
    expect(partiesNamed('QA Gec Alıcı')).toHaveLength(1);
  });

  test('Q-4: Məsrəf, a switched-off supplier «Yara Azerbaijan» → the AU-R1 text', async () => {
    switchOff('Yara Azerbaijan');
    const { user, picker } = await openDrawer('opex');
    await quickAdd(user, picker, quickSupplier('Yara Azerbaijan'), 'Yara Azerbaijan');
    expect(await screen.findByText(switchedOff('Yara Azerbaijan'))).toBeInTheDocument();
    expect(picker).toHaveValue('');
  });

  test('Q-5: Sərmayə «Aaf Meyvə MMC» (a customer) → the clash text naming «təchizatçı» as the own type', async () => {
    const { user, picker } = await openDrawer('capex');
    await quickAdd(user, picker, quickSupplier('Aaf Meyvə MMC'), 'Aaf Meyvə MMC');
    expect(
      await screen.findByText(
        t('registry.form.clash', {
          name: 'Aaf Meyvə MMC',
          type: 'müştəri',
          typed: 'Aaf Meyvə MMC',
          own: 'təchizatçı',
        }),
      ),
    ).toBeInTheDocument();
    expect(picker).toHaveValue('');
  });

  test('Q-6: Saxlama lotu seller, a switched-off supplier «AgroKimya MMC» → the AU-R1 text', async () => {
    switchOff('AgroKimya MMC');
    const { user, picker } = await openDrawer('lot');
    await quickAdd(user, picker, quickSupplier('AgroKimya MMC'), 'AgroKimya MMC');
    expect(await screen.findByText(switchedOff('AgroKimya MMC'))).toBeInTheDocument();
    expect(picker).toHaveValue('');
  });

  test('Q-7 (reader re-check): a new name still adds and picks (RB-62 flow)', async () => {
    const { user, picker } = await openDrawer('capex');
    await quickAdd(user, picker, quickSupplier('QA Yeni Satıcı'), 'QA Yeni Satıcı');
    await waitFor(() => expect(picker).toHaveValue('QA Yeni Satıcı'));
    expect(partiesNamed('QA Yeni Satıcı')).toHaveLength(1);
  });
});

describe('BW8b1 unit text: the stored unit does not follow the UI language', () => {
  async function openCreate(tab: 'tasks' | 'materials') {
    // A test makes several rows: each one from a fresh render.
    cleanup();
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const view = renderApp(ROUTES.registryTab(tab));
    await screen.findByRole('table');
    await view.user.click(
      screen.getByRole('button', { name: t(`registry.catalog.primary.${tab}`) }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    const label =
      tab === 'tasks' ? 'registry.catalog.tasks.form.unit' : 'registry.catalog.materials.form.unit';
    const unit = dialog.getByRole<HTMLSelectElement>('combobox', { name: new RegExp(t(label)) });
    await waitFor(() => expect(unit).toBeEnabled());
    return { ...view, dialog, unit };
  }
  const texts = (select: HTMLSelectElement) => [...select.options].map((option) => option.text);
  const selectedText = (select: HTMLSelectElement) => select.selectedOptions[0]?.text;

  async function createTask(name: string, unitLabel: string | null) {
    const { user, dialog, unit } = await openCreate('tasks');
    await user.type(
      dialog.getByRole('textbox', {
        name: new RegExp(`^${t('registry.catalog.tasks.form.name')}`),
      }),
      name,
    );
    if (unitLabel) await user.selectOptions(unit, unitLabel);
    await user.click(dialog.getByRole('button', { name: t('common.actions.add') }));
    await waitFor(() => expect(TASK_TYPES.find((row) => row.name === name)).toBeDefined());
    return TASK_TYPES.find((row) => row.name === name)?.unit;
  }
  async function createMaterial(name: string, unitLabel: string | null) {
    const { user, dialog, unit } = await openCreate('materials');
    await user.type(
      dialog.getByRole('textbox', {
        name: new RegExp(`^${t('registry.catalog.materials.form.name')}`),
      }),
      name,
    );
    if (unitLabel) await user.selectOptions(unit, unitLabel);
    await user.click(dialog.getByRole('button', { name: t('common.actions.add') }));
    await waitFor(() => expect(MATERIALS.find((row) => row.name === name)).toBeDefined());
    return MATERIALS.find((row) => row.name === name)?.unit;
  }
  const inEnglish = async <T,>(run: () => Promise<T>) => {
    await i18n.changeLanguage('en');
    try {
      return await run();
    } finally {
      await i18n.changeLanguage('az');
    }
  };

  test('U-1: a task type with the default unit (cərgə / row) and with «əd» / «pcs» stores the same text in az and en', async () => {
    const azDefault = await createTask('QA-AU Tapşırıq az', null);
    const azPiece = await createTask('QA-AU Tapşırıq az 2', 'əd');
    const enDefault = await inEnglish(() => createTask('QA-AU Task en', null));
    const enPiece = await inEnglish(() => createTask('QA-AU Task en 2', 'pcs'));
    expect([azDefault, azPiece]).toEqual(['cərgə', 'ədəd']);
    expect([enDefault, enPiece]).toEqual([azDefault, azPiece]);
  });

  test('U-2: a material with the default unit (əd / pcs) and with «kq» / «kg» stores the same text in az and en', async () => {
    const azDefault = await createMaterial('QA-AU Material az', null);
    const azKilo = await createMaterial('QA-AU Material az 2', 'kq');
    const enDefault = await inEnglish(() => createMaterial('QA-AU Material en', null));
    const enKilo = await inEnglish(() => createMaterial('QA-AU Material en 2', 'kg'));
    expect([azDefault, azKilo]).toEqual(['ədəd', 'kq']);
    expect([enDefault, enKilo]).toEqual([azDefault, azKilo]);
  });

  test('U-3: the pickers show the label, one row per unit (no stored text twice)', async () => {
    const { unit } = await openCreate('materials');
    expect(selectedText(unit)).toBe('əd');
    expect(texts(unit)).not.toContain('ədəd');
    expect(texts(unit).filter((text) => text === 'əd')).toHaveLength(1);
  });

  test('U-4 (reader re-check): editing «Əlcək» (stored «ədəd») shows «əd» selected, no extra «ədəd» row', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(ROUTES.registryTab('materials'));
    const table = await screen.findByRole('table');
    const row = within(table).getByRole('row', { name: /Əlcək/ });
    await user.click(within(row).getByTitle(t('common.actions.edit')));
    const dialog = within(await screen.findByRole('dialog'));
    const unit = dialog.getByRole<HTMLSelectElement>('combobox', {
      name: new RegExp(t('registry.catalog.materials.form.unit')),
    });
    await waitFor(() => expect(unit).toBeEnabled());
    // BW8b5: the material names its unit by id (the same in az and en).
    expect(unit.value).toBe('unit-piece');
    expect(selectedText(unit)).toBe('əd');
    expect(texts(unit)).not.toContain('ədəd');
  });

  test('U-6 (reader re-check): editing «Topaz 100 EC» (stored «L», the LITRE short) lists «L» once, keeps «L»', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(ROUTES.registryTab('materials'));
    const table = await screen.findByRole('table');
    const row = within(table).getByRole('row', { name: /Topaz 100 EC/ });
    await user.click(within(row).getByTitle(t('common.actions.edit')));
    const dialog = within(await screen.findByRole('dialog'));
    const unit = dialog.getByRole<HTMLSelectElement>('combobox', {
      name: new RegExp(t('registry.catalog.materials.form.unit')),
    });
    await waitFor(() => expect(unit).toBeEnabled());
    // BW8b5: the LITRE row by id.
    expect(unit.value).toBe('unit-litre');
    expect(texts(unit).filter((text) => text === 'L')).toHaveLength(1);
  });

  test('U-5 (reader re-check): editing «Kölgələmə toru» (stored «metr») in English shows «m», no extra «metr» row', async () => {
    await inEnglish(async () => {
      useFarmScopeStore.setState({ selection: 'f1' });
      signInAs('sahib@shoomla.az');
      const { user } = renderApp(ROUTES.registryTab('tasks'));
      const table = await screen.findByRole('table');
      const row = within(table).getByRole('row', { name: /Kölgələmə toru/ });
      await user.click(within(row).getByTitle(t('common.actions.edit')));
      const dialog = within(await screen.findByRole('dialog'));
      const unit = dialog.getByRole<HTMLSelectElement>('combobox', {
        name: new RegExp(t('registry.catalog.tasks.form.unit')),
      });
      await waitFor(() => expect(unit).toBeEnabled());
      // BW8b4: the task names its unit by id (the same in az and en).
      expect(unit.value).toBe('unit-metre');
      expect(selectedText(unit)).toBe('m');
      expect(texts(unit)).not.toContain('metr');
    });
  });
});
