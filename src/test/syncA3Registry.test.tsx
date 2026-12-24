// Backend sync slice A3 (docs/backend/sync-2026-12/a3.md, fixes F1 .. F8): the registry catalogues, imports and exports on
// the backend's contract. The mock (MSW) answers as the backend does; a refusal it cannot reach is given by hand.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { FARMS, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { ACCOUNTS } from '@/mocks/users';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { readImportTable } from '@/shared/lib/importTable';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const OWNER = 'sahib@shoomla.az';
type Row = Record<string, unknown>;
type Tab = Parameters<typeof ROUTES.registryTab>[0];

const refusal = (rule: string, details: Row = {}) =>
  HttpResponse.json(
    { error: { code: 'VALIDATION', message: 'refused', rule, details } },
    { status: 422 },
  );

/** Every request of this method to a path under /v1 that matches. */
function requests(method: string, path: RegExp) {
  const seen: { url: string; body: Promise<Row> }[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== method || !path.test(new URL(request.url).pathname)) return;
    seen.push({
      url: request.url,
      body: request
        .clone()
        .text()
        .then((text) => (text ? (JSON.parse(text) as Row) : {})),
    });
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}

async function send(email: string, method: string, path: string, body?: Row) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = (await response.json()) as { data?: Row; error?: Row & { details?: Row } };
  return { status: response.status, ...json };
}

async function openTab(tab: Tab, email = OWNER) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  const view = renderApp(ROUTES.registryTab(tab));
  await screen.findByRole('table');
  return view;
}
async function openEdit(tab: 'tasks' | 'units', name: string) {
  const view = await openTab(tab);
  await view.user.click(
    await screen.findByRole('button', { name: `${t('common.actions.edit')}: ${name}` }),
  );
  const dialog = await screen.findByRole('dialog', {
    name: t(`registry.catalog.editTitle.${tab}`),
  });
  const save = () =>
    view.user.click(within(dialog).getByRole('button', { name: t('common.actions.save') }));
  return { ...view, dialog, save };
}
async function openNew(tab: 'tasks' | 'units' | 'materials') {
  const view = await openTab(tab);
  await view.user.click(screen.getByRole('button', { name: t(`registry.catalog.primary.${tab}`) }));
  const dialog = await screen.findByRole('dialog', { name: t(`registry.catalog.newTitle.${tab}`) });
  return { ...view, dialog };
}

/** A Manager of Quba Bağı only. */
function oneFarmManager() {
  const email = 'menecer-a3@shoomla.az';
  USERS.push({
    ...USERS.find((user) => user.email === 'menecer@shoomla.az')!,
    id: 'u-man-a3',
    email,
    farmIds: ['f1'],
    farms: FARMS.filter((farm) => farm.id === 'f1'),
  });
  ACCOUNTS['u-man-a3'] = { ...ACCOUNTS['u-man']! };
  return email;
}

describe('F1: two rules in the app words', () => {
  test('a task moved into water with a waged pending row: the text on the group field', async () => {
    server.use(
      http.patch(`${v1}/task-types/:id`, () => refusal('3.6.5-irrigation', { field: 'workGroup' })),
    );
    const { user, dialog, save } = await openEdit('tasks', 'Kölgələmə toru');
    const group = within(dialog).getByLabelText(
      new RegExp(`^${t('registry.catalog.tasks.form.group')}`),
    );
    await user.selectOptions(group, 'WATER');
    await save();
    const text = await within(dialog).findByText(t('registry.catalog.tasks.form.waterWage'));
    expect(group.getAttribute('aria-describedby')).toContain(text.id);
    expect(group).toHaveAttribute('aria-invalid', 'true');
  });

  test('a unit rename the pending piece work holds: the text on the name field', async () => {
    server.use(http.patch(`${v1}/units/:id`, () => refusal('3.10.5-unit', { field: 'name' })));
    const { user, dialog, save } = await openEdit('units', 'test');
    const name = within(dialog).getByLabelText(/^Vahid adı/);
    await user.type(name, ' 2');
    await save();
    expect(
      await within(dialog).findByText(t('registry.catalog.units.nameLocked')),
    ).toBeInTheDocument();
    expect(name).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('F3: the variety palette', () => {
  const palette = () => screen.queryByRole('group', { name: 'Rəng: Fuji' });

  test('a Manager of every orchard has the palette', async () => {
    await openTab('varieties', 'menecer@shoomla.az');
    await waitFor(() => expect(palette()).toBeInTheDocument());
  });

  test('a Manager of one orchard sees the dot only and still writes the sort; the mock refuses the colour', async () => {
    const email = oneFarmManager();
    await openTab('varieties', email);
    expect(await screen.findByRole('button', { name: 'Yeni sort' })).toBeInTheDocument();
    await screen.findAllByRole('switch');
    expect(palette()).toBeNull();
    const rows = (await send(email, 'GET', '/varieties?farmId=f1')).data as unknown as Row[];
    const answer = await send(email, 'PUT', `/varieties/${String(rows[0]!.id)}/color`, {
      color: '#475569',
    });
    expect([answer.status, answer.error?.code]).toEqual([403, 'FORBIDDEN_SCOPE']);
  });
});

describe('F4: files', () => {
  test.each([
    ['customers', 'parties'],
    ['materials', 'materials/catalog'],
  ] as const)('%s: a file over the cap names the cap', async (tab, path) => {
    server.use(http.get(`${v1}/${path}/export`, () => refusal('EX-cap', { cap: 50_000 })));
    const { user } = await openTab(tab);
    await user.click(screen.getByRole('button', { name: 'İxrac' }));
    const text = await screen.findByText(/^Fayl 50.000 sətirdən çox olardı/);
    expect(text).toHaveTextContent(/bir bağ seçib ixrac edin\.$/);
  });
});

const HEAD = 'Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd';
async function openImport(email = OWNER) {
  const view = await openTab('customers', email);
  await view.user.click(await screen.findByRole('button', { name: 'İmport' }));
  const dialog = await screen.findByRole('dialog');
  const paste = (text: string) =>
    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: text } });
  const rows = () =>
    within(within(dialog).getByRole('list', { name: 'Önizləmə' }))
      .getAllByRole('listitem')
      .map((item) => [...item.children].map((cell) => cell.textContent).join(' '));
  const counts = (text: string) => within(dialog).findByText(text, {}, { timeout: 6000 });
  return { ...view, dialog, paste, rows, counts };
}

describe('F4 / F7: the party import', () => {
  test('a «Bağ» column is sent; another orchard is passed over, an unknown one is XƏTA', async () => {
    const sent = requests('POST', /\/imports\/parties$/);
    const { paste, rows, counts } = await openImport();
    paste(
      [
        `${HEAD};Bağ`,
        'A3 Bir;;;;;;Quba Bağı',
        'A3 İki;;;;;;',
        'X;;;;;;Şamaxı Bağı',
        'A3 Üç;;1;;;;Yox Bağ',
      ].join('\n'),
    );
    await counts('2 yeni · 0 dəyişiksiz (ötürülür) · 1 xəta · başqa bağ — 1');
    expect(rows()).toEqual([
      '2 YENİ A3 Bir · Quba Bağı',
      '3 YENİ A3 İki',
      '4 DƏYİŞİKSİZ X · Şamaxı Bağı — başqa bağ',
      '5 XƏTA A3 Üç · 1 · Yox Bağ — bu bağ tapılmadı',
    ]);
    const { csv } = (await sent.at(-1)!.body) as { csv: string };
    expect(csv.split('\n').slice(0, 2)).toEqual([`${HEAD};Bağ`, 'A3 Bir;;;;;;Quba Bağı']);
  });

  test('a caller of one orchard: the other orchard of the organisation is passed over too', async () => {
    const { paste, counts } = await openImport(oneFarmManager());
    paste(`${HEAD};Bağ\nA3 Dörd;;;;;;Quba Bağı\nA3 Beş;;;;;;Şamaxı Bağı`);
    await counts('1 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta · başqa bağ — 1');
  });

  test('a file without «Bağ» goes to the chosen orchard, named before the save; no «Bağ» is sent', async () => {
    const sent = requests('POST', /\/imports\/parties$/);
    const { dialog, paste, counts, user } = await openImport();
    paste('Ad\nA3 Altı');
    await counts('1 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta');
    expect(within(dialog).getByText(/^Sətirlər «Quba Bağı» bağına yazılır/)).toBeInTheDocument();
    const save = within(dialog).getByRole('button', { name: /^Yaz — / });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    await screen.findByText(t('registry.importDone', { created: 1, skipped: 0 }));
    expect(((await sent.at(-1)!.body) as { csv: string }).csv).toBe(`${HEAD}\nA3 Altı;;;;;`);
    expect(db.parties.find((party) => party.name === 'A3 Altı')?.farmId).toBe('f1');
  });

  test('each broken cell once, in our words; the parties are not read for the check', async () => {
    const { paste, rows, counts } = await openImport();
    const reads = requests('GET', /\/v1\/parties$/);
    paste(
      [HEAD, `A3 Yeddi;Topdan;12;${'k'.repeat(201)};;`, ';;;;;x', 'AgroKimya MMC;;;;;'].join('\n'),
    );
    await counts('0 yeni · 0 dəyişiksiz (ötürülür) · 3 xəta');
    expect(rows()[0]).toMatch(
      /— «Növ» yalnız Fiziki və ya Hüquqi ola bilər: Topdan; telefon düzgün deyil: 12; «Ünvan» 200 simvoldan uzundur$/,
    );
    expect(rows().slice(1)).toEqual([
      '3 XƏTA x — ad boşdur',
      '4 XƏTA AgroKimya MMC — bu ad başqa tərəfdə var',
    ]);
    expect(reads.filter(({ url }) => !new URL(url).searchParams.has('type'))).toHaveLength(0);
  });

  test('a code the app does not know shows the backend message with its column', async () => {
    server.use(
      http.post(`${v1}/imports/parties`, () =>
        refusal('IM-rows', {
          errors: [{ line: 2, column: 'Ad', code: 'NEW_RULE', field: 'name', message: 'new rule' }],
          skipped: [],
        }),
      ),
    );
    const { paste, rows, counts } = await openImport();
    paste('Ad\nA3 Səkkiz');
    await counts('0 yeni · 0 dəyişiksiz (ötürülür) · 1 xəta');
    expect(rows()).toEqual(['2 XƏTA A3 Səkkiz — «Ad»: new rule']);
  });
});

describe('F7: a line break inside a quoted cell', () => {
  const cells = (text: string) => readImportTable(text, true).body.map((row) => row.cells);

  test('stays in its cell as a space, the rows after it keep their lines', () => {
    const table = readImportTable('Ad;Qeyd\r\nBir;"sətir 1\r\nsətir 2"\r\nİki;x', true);
    expect(table.body).toEqual([
      { line: 2, cells: ['Bir', 'sətir 1 sətir 2'] },
      { line: 3, cells: ['İki', 'x'] },
    ]);
  });

  test('a doubled quote does not close the cell; a comma file reads the same', () => {
    expect(cells('Ad,Qeyd\nBir,"a ""b""\nc"\nİki,')).toEqual([
      ['Bir', 'a "b" c'],
      ['İki', ''],
    ]);
  });

  test('a quote inside a cell, or one never closed, does not join lines', () => {
    expect(cells('Ad;Qeyd\nBoru 5";x\nİki;y')).toHaveLength(2);
    expect(cells('Ad;Qeyd\nBir;"açıq\nİki;y')).toHaveLength(2);
  });
});

describe('F5 / F6: the maximums', () => {
  test('waiting days over 3650 and wash hours over 87 600 are field errors; nothing is sent', async () => {
    const posts = requests('POST', /\/materials\/catalog$/);
    const { user, dialog } = await openNew('materials');
    const field = (key: 'name' | 'phi' | 'reEntryHand' | 'reEntryMachine' | 'wash' | 'category') =>
      within(dialog)
        .getAllByLabelText(
          new RegExp(`^${t(`registry.catalog.materials.form.${key}`).replace(/[()]/g, '\\$&')}`),
        )
        .at(0)!;
    await user.type(field('name'), 'A3 Hədd');
    await user.selectOptions(field('category'), 'AGROCHEMICAL');
    await user.type(field('phi'), '3651');
    await user.type(field('reEntryHand'), '3651');
    await user.type(field('reEntryMachine'), '9999');
    await user.type(field('wash'), '87601');
    const save = within(dialog).getByRole('button', { name: t('common.actions.add') });
    await user.click(save);
    expect(await within(dialog).findAllByText(/^Ən çox 3.650 yazın$/)).toHaveLength(3);
    expect(within(dialog).getByText(/^Ən çox 87.600 yazın$/)).toBeInTheDocument();
    expect(posts).toHaveLength(0);
    for (const [key, value] of [
      ['phi', '3650'],
      ['reEntryHand', '3650'],
      ['reEntryMachine', '3650'],
      ['wash', '87600'],
    ] as const) {
      await user.clear(field(key));
      await user.type(field(key), value);
    }
    await user.click(save);
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(await posts[0]!.body).toMatchObject({
      phiDays: 3650,
      reiHandDays: 3650,
      reiMachineDays: 3650,
      washHours: 87_600,
    });
  });

  test("a unit's short name takes 200 characters in the unit, task and material forms", async () => {
    const units = await openNew('units');
    expect(within(units.dialog).getByLabelText(/^Qısaltma/)).toHaveAttribute('maxlength', '200');
    cleanup();
    for (const tab of ['tasks', 'materials'] as const) {
      const { user, dialog } = await openNew(tab);
      const unit = within(dialog).getByLabelText<HTMLSelectElement>(/^Vahid/);
      await waitFor(() => expect(unit).toBeEnabled());
      await user.selectOptions(unit, '__new');
      expect(
        within(dialog).getByLabelText(t('registry.catalog.tasks.form.newUnitShort')),
      ).toHaveAttribute('maxlength', '200');
      cleanup();
    }
  });
});

describe('F8: the mock answers as the backend', () => {
  test('`blocked` only when true', async () => {
    for (const path of ['varieties', 'products', 'task-types', 'fin-categories', 'units']) {
      const list = (
        await send(OWNER, 'GET', `/${path}?${path === 'units' ? '' : 'farmId=f1&'}limit=100`)
      ).data as unknown as Row[];
      const impact = await send(OWNER, 'GET', `/${path}/${String(list[0]!.id)}/delete-impact`);
      expect([path, impact.status, impact.data?.blocked]).toEqual([path, 200, undefined]);
    }
  });

  test.each([
    [
      'worker-categories',
      'Kateqoriya adı;Kişi ₼/gün;Qadın ₼/gün',
      ';abc;',
      'NUMBER_INVALID',
      'rate',
    ],
    [
      'materials',
      'Ad;Vahid;Min qalıq;PHI (gün);Doza norması;Doza vahidi',
      ';qutu;;;;',
      'UNIT_INVALID',
      'unitId',
    ],
    ['varieties', 'Sort adı;Məhsul;Yetişmə;Saxlama', ';Banan;;', 'PRODUCT_INVALID', 'productId'],
    ['task-types', 'Ad;Vahid;Norma (adambaşı/gün)', ';;0', 'NUMBER_INVALID', 'normMilli'],
  ])('%s import: each error carries its code and field', async (path, head, row, code, field) => {
    const answer = await send(OWNER, 'POST', `/imports/${path}`, {
      farmId: 'f1',
      dryRun: true,
      csv: `${head}\n${row}`,
    });
    expect(answer.error?.details).toMatchObject({
      errors: [
        { line: 2, code: 'NAME_EMPTY', field: 'name' },
        { line: 2, code, field },
      ],
      skipped: [],
    });
  });

  test('the preview of every file says whether it is capped', async () => {
    const answer = await send(OWNER, 'GET', '/exports/preview?type=anbar&farmId=f1');
    expect(answer.data).toMatchObject({ rowCountCapped: false });
  });
});
