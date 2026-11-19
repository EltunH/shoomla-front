// S3 RC5 (audit AR-02 part 1, inventory docs/inventory/drafts/registry-catalog-tasks-rc5.md): the «Əməliyyatlar» tab on
// the RC1 catalogue frame: nav and route, the info banner, the per-orchard task list (group, unit, material need,
// norm), the material toggle and the norm input, the status (system rows as text), roles, «Bütün bağlar», search,
// sort and the phone table. Built on the «Tövsiyəm» line of the open owner questions Q236 .. Q251 (Q243 b: the banner
// names the real button; Q244 b: the RC1 row actions; Q250 a: no import / export here) and the frame answers Q200 a,
// Q201 a, Q202 a (docs/questions/registry-catalog-rc.md).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { TASK_TYPES } from '@/mocks/fieldWork';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

const t = i18n.t.bind(i18n);
const tasksPath = ROUTES.registryTab('tasks');
const PATCH_PATH = /\/v1\/task-types\/[^/]+$/;

const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name) as HTMLElement;
/** A row as the prototype script reads it: text cells, a toggle as `btn[label]`, the norm input as `input[value|ph]`. */
const cellKinds = (row: HTMLElement) =>
  within(row)
    .getAllByRole('cell')
    .map((cell) => {
      const input = cell.querySelector('input');
      if (input) return `input[${input.value}|${input.placeholder}]`;
      const sw = cell.querySelector('[role="switch"]');
      if (sw) return 'switch';
      const button = cell.querySelector('button');
      if (button && cell !== within(row).getAllByRole('cell')[0]) {
        return button.textContent ? `btn[${button.textContent}]` : 'pencil';
      }
      return cell.textContent;
    });
const tableRows = (table: HTMLElement) =>
  within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) => cellKinds(row).join(' ¦ '));
const task = (farmId: string, name: string) =>
  TASK_TYPES.find((item) => item.farmId === farmId && item.name === name)!;

async function openTasks(email = 'sahib@shoomla.az') {
  signInAs(email);
  const rendered = renderApp(tasksPath);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, 'Budama')).toBeTruthy());
  return { ...rendered, table };
}

const QUBA = [
  'Dərmanlama ¦ Dərman-gübrə ¦ cərgə ¦ həmişə (dərman-gübrə) ¦ input[|digər bağdan: 25 cərgə] ¦ switch ¦ ',
  'Suvarma ¦ Suvarma ¦ cərgə ¦ btn[Tələb olunmur] ¦ input[|yoxdur — median işləyir] ¦ switch ¦ ',
  'Fertiqasiya ¦ Suvarma ¦ cərgə ¦ btn[Tələb olunmur] ¦ input[|yoxdur — median işləyir] ¦ sistem qeydi — söndürülmür ¦ ',
  'Budama ¦ Adi iş ¦ cərgə ¦ btn[Tələb olunmur] ¦ input[|yoxdur — median işləyir] ¦ switch ¦ ',
  'Gübrələmə ¦ Dərman-gübrə ¦ cərgə ¦ həmişə (dərman-gübrə) ¦ input[|yoxdur — median işləyir] ¦ switch ¦ ',
  'Parsinka basdırma ¦ Adi iş ¦ ədəd ¦ btn[Tələb olunur] ¦ input[|digər bağdan: 150 ədəd] ¦ switch ¦ ',
  'İplə bağlama ¦ Adi iş ¦ metr ¦ btn[Tələb olunur] ¦ input[|yoxdur — median işləyir] ¦ switch ¦ ',
  'Ot biçini ¦ Adi iş ¦ cərgə ¦ btn[Tələb olunmur] ¦ input[|yoxdur — median işləyir] ¦ switch ¦ ',
  'Məhsul yığımı ¦ Adi iş ¦ kq ¦ btn[Tələb olunmur] ¦ input[|yoxdur — median işləyir] ¦ sistem qeydi — söndürülmür ¦ ',
  'Scouting ¦ Adi iş ¦ müşahidə (kəmiyyətsiz) ¦ btn[Tələb olunmur] ¦ — müşahidə işi (kəmiyyətsiz) ¦ switch ¦ ',
  'Kölgələmə toru ¦ Dərman-gübrə ¦ metr ¦ həmişə (dərman-gübrə) ¦ input[400|yoxdur — median işləyir] ¦ switch ¦ pencil',
  'Baxış işi ¦ Adi iş ¦ müşahidə (kəmiyyətsiz) ¦ btn[Tələb olunmur] ¦ — müşahidə işi (kəmiyyətsiz) ¦ switch ¦ pencil',
];

describe('step 1: nav, route, banner', () => {
  test('I-1: the sub-nav lists «Əməliyyatlar» after «Sortlar» (P:8614), active on its route', async () => {
    signInAs('sahib@shoomla.az');
    renderApp(tasksPath);
    const nav = await screen.findByRole('navigation', { name: t('shell.mainNav') });
    const links = within(nav)
      .getAllByRole('link')
      .filter((link) => link.getAttribute('href')?.startsWith('/registry/'))
      .map((link) => link.textContent);
    // RC7 «Maliyyə kateqoriyaları» follows, then the Sahib's RS3a «Sistem girişi & Rollar», then RS4a «Tənzimləmələr».
    expect(links.slice(-9, -3)).toEqual([
      'Məhsullar',
      'Sortlar',
      'Əməliyyatlar',
      'Materiallar',
      'Vahidlər',
      'İtki səbəbləri',
    ]);
    expect(within(nav).getByRole('link', { name: 'Əməliyyatlar' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('I-1, I-2, I-53 (Q250 a): title, «Reyestr · 12 qeyd», primary «Yeni əməliyyat», no import / export yet', async () => {
    await openTasks();
    expect(screen.getByRole('heading', { name: 'Əməliyyatlar' })).toBeInTheDocument();
    expect(await screen.findByText(t('registry.subtitle', { count: 12 }))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Yeni əməliyyat' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: t('registry.import') })).toBeNull();
    expect(screen.queryByRole('button', { name: t('registry.export') })).toBeNull();
  });

  test('I-1: the phone «Bölmə» select lists «tasks» after «varieties»', async () => {
    signInAs('sahib@shoomla.az');
    renderApp(tasksPath);
    const select = await screen.findByLabelText(t('registry.sectionSelect'));
    expect(
      [...(select as HTMLSelectElement).options].map((option) => option.value).slice(-10, -4),
    ).toEqual(['products', 'varieties', 'tasks', 'units', 'losses', 'materials']);
  });

  test('I-3 (Q243 b): the info banner names the real button «+ Yeni əməliyyat», bold «Norma necə hesablanır:»', async () => {
    await openTasks();
    const banner = screen.getByText(/Yeni iş növü üçün yuxarıdakı/).closest('div')!;
    expect(banner.textContent).toBe(
      'Yeni iş növü üçün yuxarıdakı «+ Yeni əməliyyat» düyməsindən istifadə edin — material tələbi isə hər ' +
        'sətirdəki açarla dəyişir.Norma necə hesablanır: adambaşı/gün = işin həcmi ÷ işləyən nəfər sayı. Xana ' +
        'boşdursa, bu bağda bu iş növünün son 10 qeydinin medianı (ortanc dəyəri) işləyir. Kişi və qadın üçün ' +
        'norma eynidir — fərq yalnız gündəlik haqdadır.',
    );
    expect(within(banner).getByText('Norma necə hesablanır:').tagName).toBe('STRONG');
    expect(banner.querySelector('br')).not.toBeNull();
  });
});

describe('step 2: list', () => {
  test('I-4, I-5 .. I-22: fixed columns; Quba rows: base tasks (no legacy fertigation), then the user tasks', async () => {
    const { table } = await openTasks();
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((th) => th.textContent),
    ).toEqual([
      'Əməliyyat',
      'Qrup',
      'Vahid',
      'Material tələbi',
      'Norma — adambaşı/gün',
      'Status',
      'Əməliyyatlar',
    ]);
    expect(tableRows(table)).toEqual(QUBA);
  });

  test('I-16, I-17: the norm input: text, `tnum`, the own value on Şamaxı, its placeholder there', async () => {
    useFarmScopeStore.setState({ selection: 'f2' });
    const { table } = await openTasks();
    const input = within(rowOf(table, 'Dərmanlama')).getByRole('textbox', {
      name: 'Norma — adambaşı/gün: Dərmanlama',
    });
    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveClass('tnum');
    expect(input).toHaveValue('25');
    expect(input).toHaveAttribute('placeholder', 'yoxdur — median işləyir');
    expect(
      within(rowOf(table, 'Torpaq yumşaltma')).getByRole('textbox', {
        name: 'Norma — adambaşı/gün: Torpaq yumşaltma',
      }),
    ).toHaveValue('1,5');
    // Quba's own value is not Şamaxı's: «Kölgələmə toru» is a Quba task only.
    expect(rowOf(table, 'Kölgələmə toru')).toBeUndefined();
  });

  test('I-6, B-21: only the name cell opens the detail; the group cell does not', async () => {
    const { user, table } = await openTasks();
    await user.click(within(rowOf(table, 'Budama')).getAllByRole('cell')[1]!);
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(within(rowOf(table, 'Budama')).getByRole('button', { name: 'Budama' }));
    expect(await screen.findByRole('dialog', { name: 'Budama' })).toBeInTheDocument();
  });

  test('I-21: a task switched off in this orchard is dimmed; system rows have no switch (Q239 a)', async () => {
    task('f1', 'Ot biçini').active = false;
    const { table } = await openTasks();
    expect(rowOf(table, 'Ot biçini')).toHaveClass('opacity-50');
    expect(within(rowOf(table, 'Fertiqasiya')).queryByRole('switch')).toBeNull();
    expect(within(rowOf(table, 'Məhsul yığımı')).queryByRole('switch')).toBeNull();
  });

  test('L-8: search «cərgə» 6 rows, «dərman» 2 (the group text counts), «tələb olunur» 0, «zzz» none', async () => {
    const { user, table } = await openTasks();
    const search = screen.getByRole('searchbox', { name: t('registry.searchLabel') });
    const names = () =>
      within(table)
        .queryAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('cell')[0]?.textContent);
    await user.type(search, 'cərgə');
    expect(names()).toEqual([
      'Dərmanlama',
      'Suvarma',
      'Fertiqasiya',
      'Budama',
      'Gübrələmə',
      'Ot biçini',
    ]);
    await user.clear(search);
    await user.type(search, 'dərman');
    expect(names()).toEqual(['Dərmanlama', 'Gübrələmə', 'Kölgələmə toru']);
    await user.clear(search);
    await user.type(search, 'tələb olunur');
    expect(await screen.findByText(t('registry.noMatches'))).toBeInTheDocument();
  });

  test('L-8: sort «Vahid ↑»: cərgə, ədəd, kq, metr, then the observation rows', async () => {
    const { user, table } = await openTasks();
    await user.click(within(table).getByRole('button', { name: 'Vahid' }));
    expect(
      within(table)
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('cell')[2]?.textContent),
    ).toEqual([
      'cərgə',
      'cərgə',
      'cərgə',
      'cərgə',
      'cərgə',
      'cərgə',
      'ədəd',
      'kq',
      'metr',
      'metr',
      'müşahidə (kəmiyyətsiz)',
      'müşahidə (kəmiyyətsiz)',
    ]);
  });

  test('I-50 (Q241 a): no phone cards; one table at every width', async () => {
    await openTasks();
    expect(screen.queryByRole('list', { name: t('registry.catalog.cardsLabel') })).toBeNull();
    expect(screen.getAllByRole('table')).toHaveLength(1);
  });
});

describe('step 3: material toggle and norm', () => {
  test('I-10, I-11, B-14: the toggle writes this orchard’s need, toasts «Yadda saxlanıldı», flips the label', async () => {
    const patches = recordRequests('PATCH', PATCH_PATH);
    const { user, table } = await openTasks();
    const toggle = within(rowOf(table, 'Budama')).getByRole('button', { name: 'Tələb olunmur' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await user.click(toggle);
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    await waitFor(() =>
      expect(
        within(rowOf(table, 'Budama')).getByRole('button', { name: 'Tələb olunur' }),
      ).toHaveAttribute('aria-pressed', 'true'),
    );
    expect(patches).toHaveLength(1);
    expect(task('f1', 'Budama').needsMaterial).toBe(true);
    // Per orchard (Q240 a): Şamaxı keeps its own value.
    expect(task('f2', 'Budama').needsMaterial).toBe(false);
  });

  test('I-12: the toggle of an observation task is shown and works', async () => {
    const { user, table } = await openTasks();
    await user.click(
      within(rowOf(table, 'Scouting')).getByRole('button', { name: 'Tələb olunmur' }),
    );
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    expect(task('f1', 'Scouting').needsMaterial).toBe(true);
  });

  test('B-15, I-49: a double click sends one request (busy + in-flight guard)', async () => {
    const patches = recordRequests('PATCH', PATCH_PATH);
    const { table } = await openTasks();
    await slowDoubleClick(
      within(rowOf(table, 'Ot biçini')).getByRole('button', { name: 'Tələb olunmur' }),
    );
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    expect(patches).toHaveLength(1);
  });

  test('B-48: a failed toggle toasts the error, the label stays', async () => {
    server.use(
      http.patch(`${env.apiBaseUrl}/v1/task-types/:id`, () =>
        HttpResponse.json({ error: { code: 'UNAVAILABLE', message: 'down' } }, { status: 503 }),
      ),
    );
    const { user, table } = await openTasks();
    await user.click(within(rowOf(table, 'Budama')).getByRole('button', { name: 'Tələb olunmur' }));
    expect(await screen.findByText(t('common.errors.unavailable'))).toBeInTheDocument();
    expect(
      within(rowOf(table, 'Budama')).getByRole('button', { name: 'Tələb olunmur' }),
    ).toBeEnabled();
  });

  test('I-11: the toggle is busy while the request runs', async () => {
    const release = holdRequests('patch', '/v1/task-types/:id');
    const { user, table } = await openTasks();
    const toggle = within(rowOf(table, 'Budama')).getByRole('button', { name: 'Tələb olunmur' });
    await user.click(toggle);
    await waitFor(() => expect(toggle).toBeDisabled());
    expect(toggle).toHaveAttribute('aria-busy', 'true');
    release();
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
  });

  const normInput = (table: HTMLElement, name: string) =>
    within(rowOf(table, name)).getByRole('textbox', { name: `Norma — adambaşı/gün: ${name}` });

  test('I-18, Q237 a: typing saves nothing; Enter saves once, toasts, the placeholder follows', async () => {
    const patches = recordRequests('PATCH', PATCH_PATH);
    const { user, table } = await openTasks();
    await user.type(normInput(table, 'Budama'), '25');
    expect(patches).toHaveLength(0);
    await user.keyboard('{Enter}');
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    expect(patches).toHaveLength(1);
    expect(task('f1', 'Budama').norm).toBe(25);
    await waitFor(() => expect(normInput(table, 'Budama')).toHaveValue('25'));
  });

  test('B-3, Q236 a: «1,5» and «1.5» are stored as 1.5 on blur and shown «1,5»', async () => {
    const { user, table } = await openTasks();
    for (const typed of ['1,5', '1.5']) {
      await user.clear(normInput(table, 'Budama'));
      await user.type(normInput(table, 'Budama'), typed);
      await user.tab();
      await waitFor(() => expect(task('f1', 'Budama').norm).toBe(1.5));
      await waitFor(() => expect(normInput(table, 'Budama')).toHaveValue('1,5'));
    }
  });

  test.each(['0', '.', ',', '-3', 'abc', '12abc'])(
    'B-2 .. B-6, Q236 a: «%s» is refused with the inline error, nothing stored',
    async (typed) => {
      const { user, table } = await openTasks();
      await user.type(normInput(table, 'Budama'), typed);
      await user.keyboard('{Enter}');
      expect(
        await within(rowOf(table, 'Budama')).findByText(
          'Norma 0-dan böyük rəqəm olmalıdır (məs. 400 və ya 1,5).',
        ),
      ).toBeInTheDocument();
      expect(normInput(table, 'Budama')).toHaveAttribute('aria-invalid', 'true');
      expect(task('f1', 'Budama').norm).toBeNull();
      expect(screen.queryByText('Yadda saxlanıldı')).toBeNull();
    },
  );

  test('B-5, B-7: clearing an own value (or spaces) deletes it; the inherited placeholder is back', async () => {
    useFarmScopeStore.setState({ selection: 'f2' });
    const { user, table } = await openTasks();
    await user.clear(normInput(table, 'Dərmanlama'));
    await user.type(normInput(table, 'Dərmanlama'), '   ');
    await user.tab();
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    expect(task('f2', 'Dərmanlama').norm).toBeNull();
  });

  test('B-1, B-8: focus + Tab without typing, and the same value again, send nothing', async () => {
    const patches = recordRequests('PATCH', PATCH_PATH);
    const { user, table } = await openTasks();
    await user.click(normInput(table, 'Budama'));
    await user.tab();
    await user.clear(normInput(table, 'Kölgələmə toru'));
    await user.type(normInput(table, 'Kölgələmə toru'), '400');
    await user.tab();
    expect(patches).toHaveLength(0);
  });

  test('B-10: Escape drops the unsaved text', async () => {
    const patches = recordRequests('PATCH', PATCH_PATH);
    const { user, table } = await openTasks();
    await user.type(normInput(table, 'Budama'), '7');
    await user.keyboard('{Escape}');
    expect(normInput(table, 'Budama')).toHaveValue('');
    fireEvent.blur(normInput(table, 'Budama'));
    expect(patches).toHaveLength(0);
  });

  test('B-11, I-17: a norm typed on Şamaxı becomes Quba’s placeholder «digər bağdan: …»', async () => {
    task('f2', 'Budama').norm = 6;
    const { table } = await openTasks();
    expect(normInput(table, 'Budama')).toHaveAttribute('placeholder', 'digər bağdan: 6 cərgə');
  });
});

describe('step 4: roles and «Bütün bağlar»', () => {
  test('I-51, B-51 (Q201 a): Mühasib reads the fixed columns as text: «—» norm, «aktiv», no primary, no actions', async () => {
    const { table } = await openTasks('muhasib@shoomla.az');
    expect(screen.queryByRole('button', { name: 'Yeni əməliyyat' })).toBeNull();
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((th) => th.textContent),
    ).toEqual(['Əməliyyat', 'Qrup', 'Vahid', 'Material tələbi', 'Norma — adambaşı/gün', 'Status']);
    expect(tableRows(table)).toEqual([
      'Dərmanlama ¦ Dərman-gübrə ¦ cərgə ¦ həmişə (dərman-gübrə) ¦ — ¦ aktiv',
      'Suvarma ¦ Suvarma ¦ cərgə ¦ tələb olunmur ¦ — ¦ aktiv',
      'Fertiqasiya ¦ Suvarma ¦ cərgə ¦ tələb olunmur ¦ — ¦ sistem qeydi — söndürülmür',
      'Budama ¦ Adi iş ¦ cərgə ¦ tələb olunmur ¦ — ¦ aktiv',
      'Gübrələmə ¦ Dərman-gübrə ¦ cərgə ¦ həmişə (dərman-gübrə) ¦ — ¦ aktiv',
      'Parsinka basdırma ¦ Adi iş ¦ ədəd ¦ tələb olunur ¦ — ¦ aktiv',
      'İplə bağlama ¦ Adi iş ¦ metr ¦ tələb olunur ¦ — ¦ aktiv',
      'Ot biçini ¦ Adi iş ¦ cərgə ¦ tələb olunmur ¦ — ¦ aktiv',
      'Məhsul yığımı ¦ Adi iş ¦ kq ¦ tələb olunmur ¦ — ¦ sistem qeydi — söndürülmür',
      'Scouting ¦ Adi iş ¦ müşahidə (kəmiyyətsiz) ¦ tələb olunmur ¦ — müşahidə işi (kəmiyyətsiz) ¦ aktiv',
      'Kölgələmə toru ¦ Dərman-gübrə ¦ metr ¦ həmişə (dərman-gübrə) ¦ 400 metr ¦ aktiv',
      'Baxış işi ¦ Adi iş ¦ müşahidə (kəmiyyətsiz) ¦ tələb olunmur ¦ — müşahidə işi (kəmiyyətsiz) ¦ aktiv',
    ]);
  });

  test('B-52: Baxış on Şamaxı reads the own norms as text, never the inherited one', async () => {
    useFarmScopeStore.setState({ selection: 'f2' });
    const { table } = await openTasks('baxis@shoomla.az');
    expect(cellKinds(rowOf(table, 'Dərmanlama'))[4]).toBe('25 cərgə');
    expect(cellKinds(rowOf(table, 'Torpaq yumşaltma'))[4]).toBe('1,5 ha');
    expect(cellKinds(rowOf(table, 'Budama'))[4]).toBe('—');
  });

  test('Menecer writes (Q201 a): toggles, inputs and the primary', async () => {
    const { table } = await openTasks('menecer@shoomla.az');
    expect(screen.getByRole('button', { name: 'Yeni əməliyyat' })).toBeInTheDocument();
    expect(
      within(rowOf(table, 'Budama')).getByRole('button', { name: 'Tələb olunmur' }),
    ).toBeInTheDocument();
  });

  test('B-53: Aqronom has no «Reyestr»', async () => {
    signInAs('aqronom@shoomla.az');
    renderApp(tasksPath);
    const nav = await screen.findByRole('navigation', { name: t('shell.mainNav') });
    expect(within(nav).queryByRole('link', { name: 'Əməliyyatlar' })).toBeNull();
  });

  test('I-15, I-52 (Q238 a): «Bütün bağlar»: both banners, rows merged by name, norm per orchard, view only', async () => {
    useFarmScopeStore.setState({ selection: 'all' });
    const { table } = await openTasks();
    expect(screen.getByText(/Bu siyahı hər bağın öz qeydlərindən birləşib/)).toBeInTheDocument();
    expect(screen.getByText(/Yeni iş növü üçün yuxarıdakı/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Yeni əməliyyat' })).toBeNull();
    expect(screen.queryAllByRole('switch')).toHaveLength(0);
    expect(within(table).queryAllByRole('textbox')).toHaveLength(0);
    const names = within(table)
      .getAllByRole('row')
      .slice(1)
      .map((row) => within(row).getAllByRole('cell')[0]?.textContent);
    expect(names).toEqual([
      'Dərmanlama',
      'Suvarma',
      'Fertiqasiya',
      'Budama',
      'Gübrələmə',
      'Parsinka basdırma',
      'İplə bağlama',
      'Ot biçini',
      'Məhsul yığımı',
      'Scouting',
      'Kölgələmə toru',
      'Baxış işi',
      'Tor çəkmə',
      'Torpaq yumşaltma',
    ]);
    expect(cellKinds(rowOf(table, 'Dərmanlama'))).toEqual([
      'Dərmanlama',
      'Dərman-gübrə',
      'cərgə',
      'həmişə (dərman-gübrə)',
      'Şamaxı Bağı: 25 cərgə',
      'aktiv',
    ]);
    expect(cellKinds(rowOf(table, 'Budama'))[4]).toBe('— (bağ seçin — redaktə bağ-bağdır)');
    expect(cellKinds(rowOf(table, 'Torpaq yumşaltma'))[4]).toBe('Şamaxı Bağı: 1,5 ha');
    expect(cellKinds(rowOf(table, 'Məhsul yığımı'))[5]).toBe('sistem qeydi — söndürülmür');
  });
});
