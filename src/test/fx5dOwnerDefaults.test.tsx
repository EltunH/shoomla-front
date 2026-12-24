// Group FX5, slice FX5d (docs/inventory/drafts/fx5d-owner-defaults.md, rows FX5d-1 .. FX5d-15, behaviour D-1 .. D-16):
// three owner defaults the app built differently. Q385 a: a negative season «Mənfəət» is red, as F-9 (owner OQ-4 a).
// Q646 a: the Kassa «Verəcək — kənar» row reads «son hərəkət {date}» (the date is the last movement). Q651 a + Q658 a: a
// «Bütün bağlar» catalogue export imports back into one orchard: the import reads the «Bağ» column, another orchard's
// rows are skipped and counted («başqa bağ — N»), an empty cell is the picked orchard's, an unknown orchard name is
// XƏTA. The mock (MSW) is the backend (BR-96, BR-99, BR-101, BR-103): every status and count comes from it.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { WORKER_CATEGORIES } from '@/mocks/fieldWork';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

describe('Q385 a: the season card «Mənfəət»', () => {
  const marginOf = (panel: HTMLElement, year: string) => {
    const card = within(panel).getByText(year).closest('div.rounded-\\[10px\\]') as HTMLElement;
    return within(card).getByText(t('plantings.history.margin')).nextElementSibling as HTMLElement;
  };

  test('D-1, FX5d-1, FX5d-4: a done season with a negative margin is red (the mock seed reaches it)', async () => {
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: 'f2' });
    renderApp(`${MODULE_PATHS.plantings}?parcel=f2k2&tab=history`);
    const panel = await screen.findByRole('region', { name: /2-ci parsel/ });
    expect(await within(panel).findByText('2024')).toBeInTheDocument();
    const margin = marginOf(panel, '2024');
    expect(margin.textContent.replace(/\s/g, ' ')).toBe('−1 500 ₼');
    expect(margin).toHaveClass('text-danger');
    expect(margin).not.toHaveClass('text-brand-700');
  });

  test('D-2, D-3, D-4, FX5d-2, FX5d-3: 0, a positive margin and the text states stay green', async () => {
    server.use(
      http.get(`${v1}/plantings/e1/seasons`, () =>
        HttpResponse.json({
          data: [
            // Years no other planting of the parcel holds (e2 has 2025).
            {
              year: 2019,
              status: 'DONE',
              harvestGram: 1_000_000,
              yieldPerHaE1: null,
              incomeQepik: 0,
              marginQepik: 0,
              marginState: 'VALUE',
            },
            {
              year: 2020,
              status: 'DONE',
              harvestGram: 6_000_000,
              yieldPerHaE1: null,
              incomeQepik: 700_000,
              marginQepik: 410_000,
              marginState: 'VALUE',
            },
            {
              year: 2021,
              status: 'DONE',
              harvestGram: 5_400_000,
              yieldPerHaE1: null,
              incomeQepik: 640_000,
              marginQepik: null,
              marginState: 'NO_COST',
            },
            {
              year: 2022,
              status: 'ONGOING',
              harvestGram: 3_500_000,
              yieldPerHaE1: null,
              incomeQepik: null,
              marginQepik: null,
              marginState: 'PENDING',
            },
          ],
        }),
      ),
    );
    signInAs('sahib@shoomla.az');
    renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1&tab=history`);
    const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
    expect(await within(panel).findByText('2019')).toBeInTheDocument();
    const texts = ['0 ₼', '4 100 ₼', t('plantings.history.noCost'), t('plantings.history.pending')];
    for (const [index, year] of ['2019', '2020', '2021', '2022'].entries()) {
      const margin = marginOf(panel, year);
      expect(margin.textContent.replace(/\s/g, ' ')).toBe(texts[index]);
      expect(margin).toHaveClass('text-brand-700');
      expect(margin).not.toHaveClass('text-danger');
    }
  });
});

describe('Q646 a: the Kassa «Verəcək — kənar» row', () => {
  const payable = (seed: Record<string, unknown>) => ({
    partyId: 'pty-s-01',
    name: 'AgroKimya MMC',
    type: 'SUPPLIER',
    balance: 50_000,
    aging: null,
    overdueDays: null,
    dueToday: false,
    farmId: 'f1',
    openCount: 1,
    ...seed,
  });
  const page = (rows: unknown[]) =>
    HttpResponse.json({
      data: rows,
      meta: { requestId: 'r', page: 1, limit: 100, total: rows.length, totalCapped: false },
    });
  const openPayables = async () => {
    signInAs('sahib@shoomla.az');
    const view = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
    const title = t('finance.balances.payableExternal');
    await view.user.click(
      await screen.findByRole('button', { name: (name) => name.startsWith(title) }),
    );
    const heading = await screen.findByRole('heading', {
      name: (name) => name.startsWith(t('finance.balances.payableTitle')),
    });
    return within(heading.closest('section')!);
  };

  test('D-5, D-7, FX5d-5, FX5d-7: «son hərəkət {date}», «—» without a date; never «son ödəniş»', async () => {
    server.use(
      http.get(`${v1}/balances`, ({ request }) =>
        page(
          new URL(request.url).searchParams.get('side') === 'PAYABLE'
            ? [
                payable({ lastMovementDate: '2026-07-16' }),
                payable({ partyId: 'pty-s-02', name: 'Tarixsiz MMC', lastMovementDate: null }),
              ]
            : [],
        ),
      ),
    );
    const section = await openPayables();
    expect(await section.findByText('son hərəkət 16.07.2026')).toBeVisible();
    expect(section.getAllByText('son hərəkət —').length).toBeGreaterThan(0);
    expect(section.queryByText(/son ödəniş/)).toBeNull();
    await i18n.changeLanguage('en');
    onTestFinished(async () => {
      await i18n.changeLanguage('az');
    });
    expect(await section.findByText('last movement 16.07.2026')).toBeVisible();
  });

  test('D-6, FX5d-6: under «Bütün bağlar» the orchard prefix stays', async () => {
    useFarmScopeStore.setState({ selection: 'all' });
    const section = await openPayables();
    const rows = await section.findAllByText(/· son hərəkət /);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row.textContent).toMatch(/^(Quba|Şamaxı) Bağı · son hərəkət /);
    expect(section.queryByText(/son ödəniş/)).toBeNull();
  });
});

describe('Q651 a + Q658 a: a «Bütün bağlar» catalogue export imports into one orchard', () => {
  const WORKER_HEAD = 'Kateqoriya adı;Kişi ₼/gün;Qadın ₼/gün';
  // The «Bütün bağlar» export of the Günəmuzd tab (Q645 a): «Mənbə», «Status», then «Bağ» last.
  const ALL_FARMS_FILE = [
    `${WORKER_HEAD};Mənbə;Status;Bağ`,
    'Həmyəlidən gələnlər;25;20;əlavə;aktiv;Quba Bağı',
    'Budama FX;35;30;əlavə;aktiv;Quba Bağı',
    'Həmyəlidən gələnlər;25;20;əlavə;aktiv;Şamaxı Bağı',
    'Şamaxı FX;30;;əlavə;aktiv;Şamaxı Bağı',
  ].join('\n');

  async function openImport(tab: 'workers' | 'materials' | 'varieties' | 'tasks' = 'workers') {
    signInAs('sahib@shoomla.az');
    const view = renderApp(ROUTES.registryTab(tab));
    await view.user.click(await screen.findByRole('button', { name: 'İmport' }));
    const dialog = await screen.findByRole('dialog');
    const box = within(dialog).getByRole<HTMLTextAreaElement>('textbox');
    const paste = (text: string) => fireEvent.change(box, { target: { value: text } });
    return { ...view, dialog, paste };
  }
  const rows = (dialog: HTMLElement) =>
    within(within(dialog).getByRole('list', { name: 'Önizləmə' }))
      .getAllByRole('listitem')
      .map((item) => [...item.children].map((cell) => cell.textContent).join(' '));
  const saveButton = (dialog: HTMLElement) =>
    within(dialog).getByRole('button', { name: /^Yaz — / });
  const counts = (dialog: HTMLElement, text: string) =>
    within(dialog).findByText(text, {}, { timeout: 6000 });
  const mapping = (dialog: HTMLElement) =>
    within(dialog)
      .getAllByRole('combobox')
      .map(
        (select) =>
          `${(select as HTMLSelectElement).labels[0]?.textContent ?? ''}=${(select as HTMLSelectElement).selectedOptions[0]?.textContent ?? ''}`,
      );
  /** The CSV of every import request of this route, from now to the end of the test. */
  function sentCsv(path: string) {
    const seen: Promise<{ csv: string; dryRun?: boolean }>[] = [];
    const on = ({ request }: { request: Request }) => {
      if (request.method === 'POST' && request.url === `${v1}${path}`) {
        seen.push(request.clone().json() as Promise<{ csv: string; dryRun?: boolean }>);
      }
    };
    server.events.on('request:start', on);
    onTestFinished(() => {
      server.events.removeListener('request:start', on);
    });
    return () => Promise.all(seen);
  }

  test('D-8, FX5d-9 .. FX5d-12: into Quba Bağı: Quba rows checked, Şamaxı rows «başqa bağ», counted; the write', async () => {
    const sent = sentCsv('/imports/worker-categories');
    const { dialog, paste, user } = await openImport();
    paste(ALL_FARMS_FILE);
    expect(mapping(dialog)).toEqual([
      'Kateqoriya adı *=Sütun 1 — Kateqoriya adı',
      'Kişi ₼/gün=Sütun 2 — Kişi ₼/gün',
      'Qadın ₼/gün=Sütun 3 — Qadın ₼/gün',
      'Bağ=Sütun 6 — Bağ',
    ]);
    await counts(dialog, '1 yeni · 1 dəyişiksiz (ötürülür) · 0 xəta · başqa bağ — 2');
    expect(rows(dialog)).toEqual([
      '2 DƏYİŞİKSİZ Həmyəlidən gələnlər · 25 · 20 · Quba Bağı',
      '3 YENİ Budama FX · 35 · 30 · Quba Bağı',
      '4 DƏYİŞİKSİZ Həmyəlidən gələnlər · 25 · 20 · Şamaxı Bağı — başqa bağ',
      '5 DƏYİŞİKSİZ Şamaxı FX · 30 · Şamaxı Bağı — başqa bağ',
    ]);
    await waitFor(() => expect(saveButton(dialog)).toHaveTextContent('Yaz — 1 qeyd'));
    await user.click(saveButton(dialog));
    expect(await screen.findByText('İmport: 1 yeni, 3 ötürüldü')).toBeInTheDocument();
    expect((await sent())[0]?.csv.split('\n')[0]).toBe(`${WORKER_HEAD};Bağ`);
    expect(
      WORKER_CATEGORIES.filter((row) => row.name === 'Budama FX').map((row) => row.farmId),
    ).toEqual(['f1']);
    expect(WORKER_CATEGORIES.some((row) => row.name === 'Şamaxı FX')).toBe(false);
  });

  test('D-9: the same file into Şamaxı Bağı is the mirror', async () => {
    useFarmScopeStore.setState({ selection: 'f2' });
    const { dialog, paste } = await openImport();
    paste(ALL_FARMS_FILE);
    await counts(dialog, '1 yeni · 1 dəyişiksiz (ötürülür) · 0 xəta · başqa bağ — 2');
    expect(rows(dialog)).toEqual([
      '2 DƏYİŞİKSİZ Həmyəlidən gələnlər · 25 · 20 · Quba Bağı — başqa bağ',
      '3 DƏYİŞİKSİZ Budama FX · 35 · 30 · Quba Bağı — başqa bağ',
      '4 DƏYİŞİKSİZ Həmyəlidən gələnlər · 25 · 20 · Şamaxı Bağı',
      '5 YENİ Şamaxı FX · 30 · Şamaxı Bağı',
    ]);
  });

  test('D-12 .. D-15, FX5d-13, FX5d-14 (Q658 a): empty cell = the picked orchard, case folded, unknown orchard XƏTA', async () => {
    const { dialog, paste } = await openImport();
    paste(
      [
        `${WORKER_HEAD};Bağ`,
        'Boş FX;30;;',
        'Kiçik FX;30;;QUBA BAĞI',
        'Qəbələ FX;30;;Qəbələ Bağı',
        'Boş FX;31;;Quba Bağı',
      ].join('\n'),
    );
    await counts(dialog, '2 yeni · 0 dəyişiksiz (ötürülür) · 2 xəta');
    expect(rows(dialog)).toEqual([
      '2 YENİ Boş FX · 30',
      '3 YENİ Kiçik FX · 30 · QUBA BAĞI',
      '4 XƏTA Qəbələ FX · 30 · Qəbələ Bağı — bu bağ tapılmadı',
      '5 XƏTA Boş FX · 31 · Quba Bağı — faylda təkrar ad',
    ]);
    expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
    expect(saveButton(dialog)).toBeDisabled();
  });

  test('D-11, D-16: no «Bağ» column, or «Bağ» mapped to «— yoxdur»: today’s template, duplicates XƏTA', async () => {
    const sent = sentCsv('/imports/worker-categories');
    const { dialog, paste, user } = await openImport();
    paste([WORKER_HEAD, 'Budama FX;35;30'].join('\n'));
    expect(mapping(dialog).at(-1)).toBe('Bağ=— yoxdur');
    await counts(dialog, '1 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta');
    paste(ALL_FARMS_FILE);
    await counts(dialog, '1 yeni · 1 dəyişiksiz (ötürülür) · 0 xəta · başqa bağ — 2');
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Bağ' }), '— yoxdur');
    await counts(dialog, '2 yeni · 1 dəyişiksiz (ötürülür) · 1 xəta');
    expect(rows(dialog)[2]).toBe('4 XƏTA Həmyəlidən gələnlər · 25 · 20 — faylda təkrar ad');
    const csvs = (await sent()).map((body) => body.csv.split('\n')[0]);
    expect(csvs[0]).toBe(WORKER_HEAD);
    expect(csvs.at(-1)).toBe(WORKER_HEAD);
    // Without a header the «Bağ» field never takes a column by its place.
    await user.click(within(dialog).getByRole('switch'));
    expect(mapping(dialog).at(-1)).toBe('Bağ=— yoxdur');
  });

  test('D-10, FX5d-15: Materiallar, Sortlar, Əməliyyatlar read «Bağ» the same way', async () => {
    const files = {
      materials: [
        'Ad;Vahid;Min qalıq;PHI (gün);Doza norması;Doza vahidi;Bağ',
        'Mat FX;litr;;;;;Quba Bağı',
        'Mat FX;litr;;;;;Şamaxı Bağı',
      ],
      varieties: [
        'Sort adı;Məhsul;Yetişmə;Saxlama;Bağ',
        'Sort FX;Alma;Sentyabr;5 ay;Quba Bağı',
        'Sort FX;Alma;Sentyabr;5 ay;Şamaxı Bağı',
      ],
      tasks: [
        'Ad;Vahid;Norma (adambaşı/gün);Bağ',
        'İş FX;cərgə;8;Quba Bağı',
        'İş FX;cərgə;8;Şamaxı Bağı',
      ],
    } as const;
    for (const [tab, lines] of Object.entries(files)) {
      const { dialog, paste } = await openImport(tab as keyof typeof files);
      paste(lines.join('\n'));
      await counts(dialog, '1 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta · başqa bağ — 1');
      expect(rows(dialog)[1]).toMatch(/^3 DƏYİŞİKSİZ .* — başqa bağ$/);
      cleanup();
    }
  });
});
