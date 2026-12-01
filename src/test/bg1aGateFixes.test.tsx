// Gate BG1a round 1 fixes (docs/inventory/gates/bg1a-registry-catalogues.md). Each block names its finding and the
// behaviour-table line it was added to (docs/inventory/drafts/...).
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { VARIETIES } from '@/mocks/plantings';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);

async function openUnitCreate() {
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(ROUTES.registryTab('units'));
  const table = await screen.findByRole('table');
  await within(table).findByRole('button', { name: 'test' });
  await rendered.user.click(screen.getByRole('button', { name: 'Yeni vahid' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni vahid' });
  return {
    ...rendered,
    table,
    dialog,
    name: within(dialog).getByLabelText(/Vahid adı/),
    short: within(dialog).getByLabelText(/Qısaltma/),
    add: within(dialog).getByRole('button', { name: t('common.actions.add') }),
  };
}

describe('G-2: the Ziyan write-off unit picker follows unit writes (P:8172)', () => {
  const ziyanUnitSelect = async (user: ReturnType<typeof renderApp>['user']) => {
    await screen.findByText(t('finance.writeOffs.note'));
    await user.click(screen.getByRole('button', { name: t('finance.tabs.write-offs.action') }));
    const dialog = await screen.findByRole('dialog', { name: 'Ziyan qeydi' });
    const select = within(dialog).getByLabelText<HTMLSelectElement>(
      new RegExp(`^${t('finance.writeOffForm.unit')}`),
    );
    await waitFor(() => expect(select.options.length).toBeGreaterThan(1));
    return select;
  };
  const texts = (select: HTMLSelectElement) => [...select.options].map((option) => option.text);

  test('U-G2: a unit switched off in Vahidlər leaves the Ziyan picker at once (no 30 s stale list)', async () => {
    signInAs('sahib@shoomla.az');
    const { user, router } = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
    expect(texts(await ziyanUnitSelect(user))).toContain('QA-Qutu');
    await router.navigate(ROUTES.registryTab('units'));
    const table = await screen.findByRole('table');
    const row = (await within(table).findByRole('button', { name: 'QA-Qutu' })).closest('tr')!;
    await user.click(within(row as HTMLElement).getByRole('switch'));
    const confirm = await screen.findByRole('dialog', {
      name: t('registry.deactivate.title', { name: 'QA-Qutu' }),
    });
    await user.click(
      within(confirm).getByRole('button', { name: t('registry.deactivate.confirm') }),
    );
    expect(
      await screen.findByText(t('registry.toast.deactivated', { name: 'QA-Qutu' })),
    ).toBeInTheDocument();
    await router.navigate(`${MODULE_PATHS.finance}?tab=write-offs`);
    const select = await ziyanUnitSelect(user);
    await waitFor(() => expect(texts(select)).not.toContain('QA-Qutu'));
  });
});

describe('G-3 (Q495 a, D20): unit write controls only for a caller who covers every orchard', () => {
  test.each(['yeni@shoomla.az', 'sezon@shoomla.az'])(
    'U-G3 %s (Owner of part of the orchards): Vahidlər without «Yeni vahid», switches and pencils',
    async (email) => {
      signInAs(email);
      renderApp(ROUTES.registryTab('units'));
      const table = await screen.findByRole('table');
      await within(table).findByRole('button', { name: 'Kiloqram' });
      expect(screen.queryByRole('button', { name: 'Yeni vahid' })).toBeNull();
      expect(within(table).queryAllByRole('switch')).toHaveLength(0);
      expect(within(table).queryAllByRole('button', { name: /Redaktə et/ })).toHaveLength(0);
    },
  );

  test('U-G3 control: sahib@ (every orchard) keeps «Yeni vahid» and the switches', async () => {
    signInAs('sahib@shoomla.az');
    renderApp(ROUTES.registryTab('units'));
    const table = await screen.findByRole('table');
    await within(table).findByRole('button', { name: 'Kiloqram' });
    expect(screen.getByRole('button', { name: 'Yeni vahid' })).toBeInTheDocument();
    expect(within(table).getAllByRole('switch').length).toBeGreaterThan(0);
  });
});

describe('G-9: a base category no product uses, typed in «Yeni kateqoriya»', () => {
  test('P-G9 «Üzüm»: the prototype toast, the modal closes, the list is not filtered (no chip to press)', async () => {
    const posts = recordRequests('POST', '/v1/product-categories');
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(ROUTES.registryTab('products'));
    const table = await screen.findByRole('table');
    await within(table).findByText('Alma');
    const strip = screen.getByRole('group', { name: 'Kateqoriyalar' });
    const rows = within(table).getAllByRole('row').length;
    await user.click(within(strip).getByRole('button', { name: 'Yeni kateqoriya' }));
    const dialog = await screen.findByRole('dialog', {
      name: t('registry.catalog.newTitle.prodcat'),
    });
    await user.type(within(dialog).getByLabelText(/Ad/), 'Üzüm');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    expect(await screen.findByText('«Üzüm» kateqoriyası artıq var.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(within(table).getAllByRole('row')).toHaveLength(rows);
    expect(
      within(strip)
        .getAllByRole('button', { pressed: true })
        .map((button) => button.textContent),
    ).toEqual([expect.stringMatching(/^Hamısı · /)]);
    expect(posts).toHaveLength(0);
  });
});

describe('G-11: «Bütün bağlar» merges sorts per product, not by name alone', () => {
  test('V-G11 a user «Fuji» under Armud stays next to the base «Fuji» of Alma', async () => {
    VARIETIES.push({
      ...VARIETIES.find((item) => item.id === 'var-f1-fuji')!,
      id: 'var-f1-u-fuji-armud',
      productId: 'prd-f1-armud',
      systemKey: null,
      name: 'Fuji',
    });
    useFarmScopeStore.setState({ selection: 'all' });
    signInAs('sahib@shoomla.az');
    renderApp(ROUTES.registryTab('varieties'));
    const table = await screen.findByRole('table');
    await within(table).findAllByText('Golden Delicious');
    const fujiRows = () =>
      within(table)
        .getAllByRole('row')
        .filter((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === 'Fuji');
    await waitFor(() => expect(fujiRows()).toHaveLength(2));
    expect(fujiRows().map((tr) => within(tr).getAllByRole('cell')[1]?.textContent)).toEqual([
      'Alma',
      'Armud',
    ]);
    // Golden of Quba and of Şamaxı (both Alma) is still one merged row.
    expect(within(table).getAllByText('Golden Delicious')).toHaveLength(1);
  });
});

describe('G-15, G-16: the hand norm from another orchard and per orchard (P:9885, P:9950-9952; BR-29 AN-225)', () => {
  const rowOf = (table: HTMLElement, name: string) =>
    within(table)
      .getAllByRole('row')
      .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name) as HTMLElement;
  const normCell = (table: HTMLElement, name: string) =>
    within(rowOf(table, name)).getAllByRole('cell')[4]!;
  const openTasks = async (selection: string) => {
    useFarmScopeStore.setState({ selection });
    signInAs('sahib@shoomla.az');
    const rendered = renderApp(ROUTES.registryTab('tasks'));
    const table = await screen.findByRole('table');
    await waitFor(() => expect(rowOf(table, 'Budama')).toBeTruthy());
    return { ...rendered, table };
  };
  const detailNorm = async (user: ReturnType<typeof renderApp>['user'], table: HTMLElement) => {
    await user.click(within(table).getByRole('button', { name: 'Budama' }));
    const dialog = await screen.findByRole('dialog', { name: 'Budama' });
    const label = within(dialog).getByText(t('registry.catalog.tasks.detail.norm'));
    return label.nextElementSibling?.textContent;
  };

  test("T-G15a Quba: an empty norm reads Şamaxı's as the placeholder «digər bağdan: …»; none there: «yoxdur — median işləyir»", async () => {
    await openTasks('f1');
    const input = (name: string) =>
      screen.getByRole<HTMLInputElement>('textbox', {
        name: t('registry.catalog.tasks.norm.label', { name }),
      });
    await waitFor(() => expect(input('Dərmanlama')).toHaveValue(''));
    expect(input('Dərmanlama')).toHaveAttribute('placeholder', 'digər bağdan: 25 cərgə');
    expect(input('Parsinka basdırma')).toHaveAttribute(
      'placeholder',
      // The task unit as the app shows it everywhere (`taskUnitText`, the system short; prototype «ədəd», G-22).
      'digər bağdan: 150 əd',
    );
    expect(input('Budama')).toHaveAttribute('placeholder', 'yoxdur — median işləyir');
  });

  test("T-G15b «Bütün bağlar» (writer): each orchard's norm «{bağ}: {v} {vahid}», none: «— (bağ seçin — redaktə bağ-bağdır)»", async () => {
    const { table } = await openTasks('all');
    await waitFor(() =>
      expect(normCell(table, 'Dərmanlama').textContent).toBe('Şamaxı Bağı: 25 cərgə'),
    );
    expect(normCell(table, 'Kölgələmə toru').textContent).toBe('Quba Bağı: 400 metr');
    expect(normCell(table, 'Budama').textContent).toBe('— (bağ seçin — redaktə bağ-bağdır)');
  });

  test('T-G16 the detail: an orchard without a hand norm «yazılmayıb — son 10 qeydin medianı işləyir»; «Bütün bağlar» «bağ seçin — norma bağ-bağdır»', async () => {
    const quba = await openTasks('f1');
    expect(await detailNorm(quba.user, quba.table)).toBe(
      'yazılmayıb — son 10 qeydin medianı işləyir',
    );
    cleanup();
    const all = await openTasks('all');
    expect(await detailNorm(all.user, all.table)).toBe('bağ seçin — norma bağ-bağdır');
  });
});

describe('G-18 (DoD 5): the base materials and finance categories exist on every seeded orchard', () => {
  test.each([
    ['yeni@shoomla.az', 'f3'],
    ['sezon@shoomla.az', 'f4'],
    ['sezon@shoomla.az', 'f5'],
  ])(
    'M-G18 %s on %s: the 7 base materials and the base finance categories',
    async (email, farm) => {
      useFarmScopeStore.setState({ selection: farm });
      signInAs(email);
      renderApp(ROUTES.registryTab('materials'));
      const materials = await screen.findByRole('table');
      expect(await within(materials).findByRole('button', { name: 'Anker' })).toBeInTheDocument();
      expect(within(materials).getByRole('button', { name: 'Gripler' })).toBeInTheDocument();
      cleanup();
      renderApp(ROUTES.registryTab('categories'));
      const categories = await screen.findByRole('table');
      expect(await within(categories).findByText('Yanacaq')).toBeInTheDocument();
      expect(within(categories).getByText('Kommunal')).toBeInTheDocument();
    },
  );
});

describe('G-23 (Q265 a): the Məsrəf quick add of a look-alike name offers the choice', () => {
  const openExpense = async () => {
    signInAs('sahib@shoomla.az');
    const view = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
    await view.user.click(
      await screen.findByRole('button', { name: t('finance.tabs.opex.action') }),
    );
    const drawer = within(
      await screen.findByRole('dialog', { name: t('finance.expenseForm.title') }),
    );
    const input = drawer.getByRole('combobox', { name: /^Kateqoriya/ });
    await view.user.type(input, 'Kommunal.');
    await view.user.click(
      await drawer.findByRole('button', { name: '+ «Kommunal.» — yeni kateqoriya kimi əlavə et' }),
    );
    return { ...view, drawer, input };
  };

  test('F-G23 «Kommunal.»: «Oxşar ad var: «Kommunal»», nothing written; «Mövcudu seç» picks Kommunal', async () => {
    const posts = recordRequests('POST', '/v1/fin-categories');
    const { user, drawer, input } = await openExpense();
    expect(await drawer.findByText('Oxşar ad var: «Kommunal»')).toBeInTheDocument();
    expect(posts).toHaveLength(0);
    await user.click(drawer.getByRole('button', { name: 'Mövcudu seç' }));
    await waitFor(() => expect(input).toHaveValue('Kommunal'));
    expect(drawer.queryByText('Oxşar ad var: «Kommunal»')).toBeNull();
    expect(posts).toHaveLength(0);
  });

  test('F-G23 «Kommunal.» → «Yenisini yaz» writes the typed name once and picks it', async () => {
    const posts = recordRequests('POST', '/v1/fin-categories');
    const { user, drawer, input } = await openExpense();
    await user.click(await drawer.findByRole('button', { name: 'Yenisini yaz' }));
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    await waitFor(() => expect(input).toHaveValue('Kommunal.'));
    expect(posts).toHaveLength(1);
  });

  // Round 2 G-39: the note and its pending name must not outlive a hand pick (else «Yenisini yaz» writes the old name
  // over the picked row). Məsrəf and Sərmayə share `useQuickFinCategory`.
  test.each([
    ['opex', 'expenseForm', 'Kommunal.', 'Kommunal', 'Yanacaq'],
    [
      'capex',
      'capexForm',
      'Quyu / su infrastrukturu.',
      'Quyu / su infrastrukturu',
      'Texnika (traktor, çiləyici…)',
    ],
  ] as const)(
    'F-G23 %s: a hand pick after the note clears it and its buttons, nothing written',
    async (tab, form, typed, shown, picked) => {
      const posts = recordRequests('POST', '/v1/fin-categories');
      signInAs('sahib@shoomla.az');
      const { user } = renderApp(`${MODULE_PATHS.finance}?tab=${tab}`);
      await user.click(
        await screen.findByRole('button', { name: t(`finance.tabs.${tab}.action`) }),
      );
      const drawer = within(
        await screen.findByRole('dialog', { name: t(`finance.${form}.title`) }),
      );
      const input = drawer.getByRole('combobox', { name: /^Kateqoriya/ });
      await user.type(input, typed);
      await user.click(
        await drawer.findByRole('button', { name: `+ «${typed}» — yeni kateqoriya kimi əlavə et` }),
      );
      expect(await drawer.findByText(`Oxşar ad var: «${shown}»`)).toBeInTheDocument();
      await user.clear(input);
      await user.type(input, picked.slice(0, 6));
      await user.click(await drawer.findByRole('option', { name: picked }));
      await waitFor(() => expect(input).toHaveValue(picked));
      expect(drawer.queryByText(`Oxşar ad var: «${shown}»`)).toBeNull();
      expect(drawer.queryByRole('button', { name: 'Yenisini yaz' })).toBeNull();
      expect(drawer.queryByRole('button', { name: 'Mövcudu seç' })).toBeNull();
      expect(posts).toHaveLength(0);
    },
  );
});

describe('G-27 (Z-18 / Q451 b): «oxşar ad var» also for a system row’s shown label', () => {
  test.each([
    ['units', 'Ədəd.', 'Ədəd'],
    ['varieties', 'Gülöyşə.', 'Gülöyşə'],
    ['tasks', 'Ot-biçini', 'Ot biçini'],
    ['materials', 'Anker.', 'Anker'],
    ['categories', 'Məhsul satışı.', 'Məhsul satışı'],
  ] as const)(
    'N-G27 %s «%s»: the note names «%s»; the save stays on',
    async (segment, typed, shown) => {
      useFarmScopeStore.setState({ selection: 'f1' });
      signInAs('sahib@shoomla.az');
      const { user } = renderApp(ROUTES.registryTab(segment));
      await screen.findByRole('table');
      await user.click(
        await screen.findByRole('button', { name: t(`registry.catalog.primary.${segment}`) }),
      );
      const dialog = await screen.findByRole('dialog', {
        name: t(`registry.catalog.newTitle.${segment}`),
      });
      await user.type(within(dialog).getAllByRole('textbox')[0]!, typed);
      expect(
        await within(dialog).findByText(new RegExp(`^Oxşar ad var: .*«${shown}»`)),
      ).toBeInTheDocument();
    },
  );
});

describe('G-1 (Q498 a, Q207 a): a user unit named like a system unit is refused by the app', () => {
  test.each([
    ['Kiloqram', 'kq2', '«Kiloqram» adlı vahid artıq var.'],
    ['kq', 'kq', '«Kiloqram» adlı vahid artıq var.'],
    ['KİLOQRAM', 'x', '«Kiloqram» adlı vahid artıq var.'],
    ['ədəd', 'x', '«Ədəd» adlı vahid artıq var.'],
  ])(
    'U-G1 «%s» / «%s»: the field error names the system unit, no POST',
    async (typed, short, text) => {
      const posts = recordRequests('POST', /\/v1\/units$/);
      const before = db.units.length;
      const form = await openUnitCreate();
      await form.user.type(form.name, typed);
      await form.user.type(form.short, short);
      await form.user.click(form.add);
      expect(await within(form.dialog).findByText(text)).toBeInTheDocument();
      expect(posts).toHaveLength(0);
      expect(db.units).toHaveLength(before);
    },
  );

  test('U-G1: a look-alike with a dot («Ədəd.») is no clash (narrow key, Q207 a): it saves', async () => {
    const posts = recordRequests('POST', /\/v1\/units$/);
    const form = await openUnitCreate();
    await form.user.type(form.name, 'Ədəd.');
    await form.user.type(form.short, 'əd.');
    await form.user.click(form.add);
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    expect(posts).toHaveLength(1);
  });

  test('U-G1: the material form «+ Yeni vahid» «Kiloqram» is the unit error, no unit POST', async () => {
    const posts = recordRequests('POST', /\/v1\/units$/);
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(ROUTES.registryTab('materials'));
    await screen.findByRole('table');
    await user.click(
      await screen.findByRole('button', { name: t('registry.catalog.primary.materials') }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: t('registry.catalog.newTitle.materials'),
    });
    await user.type(
      within(dialog).getByLabelText(new RegExp(`^${t('registry.catalog.materials.form.name')}`)),
      'Lent G1',
    );
    const unit = within(dialog).getByLabelText<HTMLSelectElement>(
      new RegExp(`^${t('registry.catalog.materials.form.unit')}`),
    );
    await waitFor(() => expect(unit).toBeEnabled());
    await user.selectOptions(unit, t('registry.catalog.tasks.form.unitNew'));
    await user.type(within(dialog).getByRole('textbox', { name: 'Yeni vahid adı' }), 'Kiloqram');
    await user.type(within(dialog).getByRole('textbox', { name: 'Qısaltma' }), 'k2');
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
    expect(await within(dialog).findByText('«Kiloqram» adlı vahid artıq var.')).toBeInTheDocument();
    expect(posts).toHaveLength(0);
  });
});
