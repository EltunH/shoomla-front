// S3 RC7 step 2 (inventory docs/inventory/drafts/registry-catalog-fincats-rc7.md T / M / X rows): the tab «Maliyyə
// kateqoriyaları» on the RC1 frame: nav, rows, tip chips, system rows, the `fincat` add form, the per-tip edit, the
// detail «Qeydlər», delete, roles. Built on Q261 .. Q270 «Tövsiyəm» (a) and the backend vault (rights :59-60, one name
// per orchard across the tips :93).
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const path = '/registry/categories';
const TITLE = 'Maliyyə kateqoriyaları';

const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name) as HTMLElement;
const names = (table: HTMLElement) =>
  within(table)
    .getAllByRole('row')
    .slice(1)
    .map((tr) => within(tr).getAllByRole('cell')[0]?.textContent);

async function openTab(email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  const rendered = renderApp(path);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, 'dwawd')).toBeTruthy());
  return { ...rendered, table };
}

const chip = (label: string) => screen.getByRole('button', { name: label });

describe('step 2: nav and list', () => {
  test('T-1: the sidebar lists «Maliyyə kateqoriyaları» last under «Kataloq»; the phone select after Materiallar', async () => {
    signInAs('sahib@shoomla.az');
    const { user, router } = renderApp(ROUTES.registryTab('units'));
    const nav = await screen.findByRole('navigation', { name: t('shell.mainNav') });
    const link = within(nav).getByRole('link', { name: TITLE });
    expect(link).toHaveAttribute('href', path);
    const select = await screen.findByLabelText(t('registry.sectionSelect'));
    expect(
      // The Sahib's RS3a «Sistem girişi & Rollar» and RS4a «Tənzimləmələr» close the list.
      [...(select as HTMLSelectElement).options].map((option) => option.value).slice(-5, -2),
    ).toEqual(['materials', 'workers', 'categories']);
    await user.selectOptions(select, 'categories');
    await waitFor(() => expect(router.state.location.pathname).toBe(path));
  });

  // BW8b3: the backend lists its system rows «Aylıq maaş» (locked) and «Alınmış məhsul (ticarət malı)» as Xərc: 21 rows.
  test('T-2 .. T-5, T-8, T-10 (B-1): title, 21 rows, Kateqoriya · Tip · Status, system rows as text, user pencils', async () => {
    const { table } = await openTab();
    expect(screen.getByRole('heading', { name: TITLE })).toBeInTheDocument();
    expect(screen.getByText(t('registry.subtitle', { count: 21 }))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Yeni kateqoriya' })).toBeInTheDocument();
    expect(names(table)).toHaveLength(21);
    expect(names(table).slice(-5)).toEqual([
      'Yanacaq',
      'Aylıq maaş',
      'Alınmış məhsul (ticarət malı)',
      'QA-Sığorta',
      'dwawd',
    ]);
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((th) => th.textContent)
        .slice(0, 3),
    ).toEqual(['Kateqoriya', 'Tip', 'Status']);
    expect(within(rowOf(table, 'Xidmət')).getAllByRole('cell')[1]).toHaveTextContent('Gəlir');
    expect(within(rowOf(table, 'Kommunal')).getAllByRole('cell')[1]).toHaveTextContent('Xərc');
    expect(
      within(rowOf(table, 'Tikili (anbar, hasar…)')).getAllByRole('cell')[1],
    ).toHaveTextContent('Sərmayə');
    for (const name of ['Əmək', 'Bağ salınma işçiliyi — podratçı', 'Aylıq maaş']) {
      expect(within(rowOf(table, name)).queryByRole('switch')).toBeNull();
      expect(rowOf(table, name)).toHaveTextContent('sistem qeydi — söndürülmür');
    }
    expect(within(rowOf(table, 'Kommunal')).getByRole('switch')).toBeInTheDocument();
    expect(
      within(rowOf(table, 'Kommunal')).queryByRole('button', { name: /Redaktə et/ }),
    ).toBeNull();
    expect(
      within(rowOf(table, 'QA-Sığorta')).getByRole('button', { name: 'Redaktə et: QA-Sığorta' }),
    ).toBeInTheDocument();
  });

  test('T-6, T-7 (B-2, B-3): tip chips with counts; a chip filters, again clears, «Hamısı» clears', async () => {
    const { user, table } = await openTab();
    for (const [label, pressed] of [
      ['Hamısı · 21', 'true'],
      ['Gəlir · 3', 'false'],
      ['Xərc · 12', 'false'],
      ['Sərmayə · 6', 'false'],
    ] as const) {
      expect(chip(label)).toHaveAttribute('aria-pressed', pressed);
    }
    await user.click(chip('Gəlir · 3'));
    expect(names(table)).toEqual(['Məhsul satışı', 'Xidmət', 'dwawd']);
    expect(chip('Gəlir · 3')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(t('registry.subtitle', { count: 3 }))).toBeInTheDocument();
    await user.click(chip('Gəlir · 3'));
    expect(names(table)).toHaveLength(21);
    await user.click(chip('Sərmayə · 6'));
    expect(names(table)).toHaveLength(6);
    await user.click(chip('Hamısı · 21'));
    expect(names(table)).toHaveLength(21);
  });
});

test('T-11 (live 390): a system row card reads «{tip} · sistem qeydi — söndürülmür» and keeps the «Aktiv» pill', async () => {
  await openTab();
  const cards = screen.getByRole('list', { name: t('registry.catalog.cardsLabel') });
  const emek = within(cards)
    .getAllByRole('listitem')
    .find((li) => li.textContent.startsWith('Əmək'))!;
  expect(within(emek).getByText('Xərc · sistem qeydi — söndürülmür')).toBeInTheDocument();
  expect(within(emek).getByText(t('common.status.active'))).toBeInTheDocument();
});

describe('step 2: add and edit', () => {
  async function openAdd() {
    const rendered = await openTab();
    await rendered.user.click(screen.getByRole('button', { name: 'Yeni kateqoriya' }));
    const dialog = await screen.findByRole('dialog', { name: 'Yeni maliyyə kateqoriyası' });
    return {
      ...rendered,
      dialog,
      kind: within(dialog).getByLabelText<HTMLSelectElement>(/^Tip/),
      name: within(dialog).getByLabelText(/^Ad/),
      add: within(dialog).getByRole('button', { name: t('common.actions.add') }),
    };
  }

  test('M-1, M-2 (B-5, B-6): Tip Xərc / Gəlir / Sərmayə (Xərc first), Ad «məs. Sığorta», the ≥ 2 gate', async () => {
    const { user, kind, name, add } = await openAdd();
    expect([...kind.options].map((option) => option.text)).toEqual(['Xərc', 'Gəlir', 'Sərmayə']);
    expect(kind).toHaveValue('EXPENSE');
    expect(name).toHaveAttribute('placeholder', 'məs. Sığorta');
    expect(add).toBeDisabled();
    await user.type(name, ' S ');
    expect(add).toBeDisabled();
    await user.clear(name);
    await user.type(name, 'Sı');
    expect(add).toBeEnabled();
  });

  test('M-5 (B-6, B-36): save writes once to the orchard, toast «Yadda saxlanıldı», the row last under its tip', async () => {
    const posts = recordRequests('POST', '/v1/fin-categories');
    const { user, table, kind, name, add } = await openAdd();
    await user.selectOptions(kind, 'CAPEX');
    await user.type(name, ' QA-Hasar ');
    await user.dblClick(add);
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    await waitFor(() => expect(names(table).at(-1)).toBe('QA-Hasar'));
    expect(within(rowOf(table, 'QA-Hasar')).getAllByRole('cell')[1]).toHaveTextContent('Sərmayə');
    expect(posts).toHaveLength(1);
    expect(chip('Sərmayə · 7')).toBeInTheDocument();
  });

  test('M-3, M-4 (B-7, vault :93): a duplicate of any tip is the field error naming the existing tip; modal stays', async () => {
    const { user, dialog, kind, name, add } = await openAdd();
    await user.type(name, 'əmək');
    await user.click(add);
    expect(await within(dialog).findByText('«əmək» (Xərc) artıq var.')).toBeInTheDocument();
    await user.selectOptions(kind, 'INCOME');
    await user.clear(name);
    await user.type(name, 'Kommunal');
    await user.click(add);
    expect(await within(dialog).findByText('«Kommunal» (Xərc) artıq var.')).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
  });

  test('M-9, M-11: the Xərc pencil: «Redaktə — xərc kateqoriyası», Ad only, rename toasts; a duplicate stays', async () => {
    const { user, table } = await openTab();
    await user.click(
      within(rowOf(table, 'QA-Sığorta')).getByRole('button', { name: 'Redaktə et: QA-Sığorta' }),
    );
    const form = await screen.findByRole('dialog', { name: 'Redaktə — xərc kateqoriyası' });
    expect(within(form).queryByLabelText(/^Tip/)).toBeNull();
    const name = within(form).getByLabelText(/^Ad/);
    expect(name).toHaveValue('QA-Sığorta');
    await user.clear(name);
    await user.type(name, 'kommunal');
    await user.click(within(form).getByRole('button', { name: t('common.actions.save') }));
    // Q264 a: the materials' rename text with the existing row's name (P:16452).
    expect(
      await within(form).findByText(
        '«Kommunal» adlı qeyd artıq var — ad dəyişdirilmədi (hərf ölçüsü və i/ı fərqi eyni ad sayılır).',
      ),
    ).toBeInTheDocument();
    await user.clear(name);
    await user.type(name, 'QA-Sığorta 2');
    await user.click(within(form).getByRole('button', { name: t('common.actions.save') }));
    expect(await screen.findByText('QA-Sığorta 2 yeniləndi')).toBeInTheDocument();
    await waitFor(() => expect(rowOf(table, 'QA-Sığorta 2')).toBeTruthy());
  });

  test('M-10 (Q261 a): the Gəlir pencil: «Redaktə — maliyyə kateqoriyası», the rename is saved', async () => {
    const { user, table } = await openTab();
    await user.click(
      within(rowOf(table, 'dwawd')).getByRole('button', { name: 'Redaktə et: dwawd' }),
    );
    const form = await screen.findByRole('dialog', { name: 'Redaktə — maliyyə kateqoriyası' });
    const name = within(form).getByLabelText(/^Ad/);
    await user.clear(name);
    await user.type(name, 'dwawd2');
    await user.click(within(form).getByRole('button', { name: t('common.actions.save') }));
    expect(await screen.findByText('dwawd2 yeniləndi')).toBeInTheDocument();
    await waitFor(() => expect(rowOf(table, 'dwawd2')).toBeTruthy());
  });
});

describe('step 2: detail, delete, roles', () => {
  test('X-1, X-2, X-3: a base row: Tip, Mənbə «baza qeydi», Qeydlər «{n} qeyd · {sum}», the base hint', async () => {
    const { user, table } = await openTab();
    await user.click(within(table).getByRole('button', { name: 'Əmək' }));
    const detail = await screen.findByRole('dialog', { name: 'Əmək' });
    expect(within(detail).getByText('Xərc')).toBeInTheDocument();
    expect(within(detail).getByText('baza qeydi')).toBeInTheDocument();
    expect(await within(detail).findByText(/^\d+ qeyd · [\d  ]+(,\d\d)? ₼$/)).toBeInTheDocument();
    expect(within(detail).getByText(/^Baza qeydidir/)).toBeInTheDocument();
    expect(within(detail).queryByRole('button', { name: t('common.actions.delete') })).toBeNull();
  });

  test('X-4, X-5: an unused user row: «qeyd yoxdur», «Sil» → «sərbəst silinir» → toast, the row leaves', async () => {
    const { user, table } = await openTab();
    await user.click(within(table).getByRole('button', { name: 'QA-Sığorta' }));
    const detail = await screen.findByRole('dialog', { name: 'QA-Sığorta' });
    expect(await within(detail).findByText('qeyd yoxdur')).toBeInTheDocument();
    expect(within(detail).getByText('istifadəçi əlavəsi')).toBeInTheDocument();
    await user.click(within(detail).getByRole('button', { name: t('common.actions.delete') }));
    const dialog = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    expect(await within(dialog).findByText(t('registry.delete.free'))).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.delete') }));
    expect(await screen.findByText('QA-Sığorta silindi')).toBeInTheDocument();
    await waitFor(() => expect(rowOf(table, 'QA-Sığorta')).toBeUndefined());
  });

  test('roles (vault :60, Q268 a): the Accountant writes and deletes, the Manager writes without «Sil», the Viewer reads', async () => {
    let opened = await openTab('muhasib@shoomla.az');
    expect(screen.getByRole('button', { name: 'Yeni kateqoriya' })).toBeInTheDocument();
    expect(within(rowOf(opened.table, 'Kommunal')).getByRole('switch')).toBeInTheDocument();
    await opened.user.click(within(opened.table).getByRole('button', { name: 'QA-Sığorta' }));
    let detail = await screen.findByRole('dialog', { name: 'QA-Sığorta' });
    expect(
      within(detail).getByRole('button', { name: t('common.actions.delete') }),
    ).toBeInTheDocument();
    cleanup();

    opened = await openTab('menecer@shoomla.az');
    expect(screen.getByRole('button', { name: 'Yeni kateqoriya' })).toBeInTheDocument();
    await opened.user.click(within(opened.table).getByRole('button', { name: 'QA-Sığorta' }));
    detail = await screen.findByRole('dialog', { name: 'QA-Sığorta' });
    expect(
      within(detail).getByRole('button', { name: t('common.actions.edit') }),
    ).toBeInTheDocument();
    expect(within(detail).queryByRole('button', { name: t('common.actions.delete') })).toBeNull();
    cleanup();

    opened = await openTab('baxis@shoomla.az');
    expect(screen.queryByRole('button', { name: 'Yeni kateqoriya' })).toBeNull();
    expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
    expect(within(opened.table).queryByRole('switch')).toBeNull();
    expect(
      within(opened.table)
        .getAllByRole('columnheader')
        .map((th) => th.textContent),
    ).toEqual(['Kateqoriya', 'Tip']);
  });
});
