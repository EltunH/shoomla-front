// IR1 «Suvarma & Göllər»: the module page and the «Jurnal» tab (docs/inventory/drafts/irrigation-ir.md, behaviour table
// B-1 .. B-35; map wiki/prototype/Irrigation Logic.md §3, §5, §9; owner Q590 defaults, decision 7a). The mock answers the
// backend's DTOs (`/v1/irrigation/journal`, `…/summary`, `…/logs`, `…/logs/{id}/cancel`, backend main cdf4568).
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { accessOf, canSee } from '@/features/auth';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db, softDelete } from '@/mocks/db';
import { EMPLOYEES, TASK_TYPES } from '@/mocks/fieldWork';
import { seedIrrigationLogs } from '@/mocks/irrigation';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const TODAY = todayIso();
const YEAR = TODAY.slice(0, 4);

function open(email = SAHIB, farm: string | null = 'f1', path: string = MODULE_PATHS.irrigation) {
  useFarmScopeStore.setState({ selection: farm ?? 'all' });
  signInAs(email);
  return renderApp(path);
}

/** The JSON bodies of the requests of this method and path from now to the end of the test. */
function bodiesOf(method: string, path: RegExp) {
  const seen: unknown[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === method && path.test(new URL(request.url).pathname)) {
      void request
        .clone()
        .json()
        .then((body: unknown) => seen.push(body));
    }
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}

async function openJournal(email = SAHIB, farm: string | null = 'f1') {
  const app = open(email, farm);
  await app.user.click(await screen.findByRole('tab', { name: 'Jurnal' }));
  return app;
}

/** A journal row by its kvartal and sub line. */
async function rowOf(sub: string) {
  const line = await screen.findByText(sub);
  return line.closest('li')!;
}

async function openLog(app: ReturnType<typeof open>) {
  await app.user.click(await screen.findByRole('button', { name: 'Suvarma yaz' }));
  return screen.findByRole('dialog', { name: 'Suvarma yaz' });
}

const kvartal = (dialog: HTMLElement) => within(dialog).getByRole('combobox', { name: /Kvartal/ });
const hours = (dialog: HTMLElement) => within(dialog).getByRole('textbox', { name: /Neçə saat/ });
const date = (dialog: HTMLElement) => within(dialog).getByLabelText(/Tarix/);
const lake = (dialog: HTMLElement) => within(dialog).getByRole('combobox', { name: /Göl/ });
const person = (dialog: HTMLElement) =>
  within(dialog).getByRole('combobox', { name: /Məsul şəxs/ });
const save = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: 'Yadda saxla' });

describe('IR1 page head and tabs (B-1, B-2)', () => {
  test('B-1: title, sub and the three tabs; «Suvarma qrafiki» is the default tab', async () => {
    open();
    expect(await screen.findByRole('heading', { name: 'Suvarma & Göllər' })).toBeInTheDocument();
    expect(
      screen.getByText('Suvarma qrafiki, suvarma jurnalı və göllər — ölçü saatla'),
    ).toBeInTheDocument();
    const tabs = screen.getAllByRole('tab').map((tab) => tab.textContent);
    expect(tabs).toEqual(['Suvarma qrafiki', 'Jurnal', 'Göllər']);
    expect(screen.getByRole('tab', { name: 'Suvarma qrafiki' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.queryByRole('button', { name: 'Suvarma yaz' })).toBeNull();
  });

  test('B-2: «Jurnal» shows «Suvarma yaz» for a writer; the address ?tab=journal opens it (X2)', async () => {
    open(SAHIB, 'f1', `${MODULE_PATHS.irrigation}?tab=journal`);
    expect(await screen.findByRole('tab', { name: 'Jurnal' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(await screen.findByRole('button', { name: 'Suvarma yaz' })).toBeInTheDocument();
  });
});

describe('IR1 journal rows and lines (B-3 .. B-6, B-11, B-12, B-35)', () => {
  test('B-3: the year line is the unfiltered summary’s year, hours to one decimal with a comma', async () => {
    const asked: string[] = [];
    server.use(
      http.get(`${v1}/irrigation/journal/summary`, ({ request }) => {
        asked.push(request.url);
        return HttpResponse.json({
          data: {
            filtered: { count: 6, hoursMilli: 6_540 },
            year: { year: 2026, count: 6, hoursMilli: 6_540 },
          },
        });
      }),
    );
    await openJournal();
    expect(await screen.findByText('2026 il: 6 suvarma işi · 6,5 saat')).toBeInTheDocument();
    const params = new URL(asked[0]!).searchParams;
    expect([...params.keys()]).toEqual(['farmId']);
  });

  test('B-4: a live log row: kvartal, «Suvarma» with no note, responsible, lake, hours, «Ləğv»', async () => {
    await openJournal();
    const row = await rowOf('20.11.2026 · Suvarma · qeyd yoxdur · məsul: Elçin Şəfa');
    expect(within(row).getByText('Alma bağı · 3-cü kvartal')).toBeInTheDocument();
    expect(within(row).getByText('Göl №2')).toBeInTheDocument();
    expect(within(row).getByText('2,5 saat')).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'Ləğv' })).toHaveAttribute('title', 'Ləğv et');
    const noted = await rowOf('19.10.2026 · Suvarma · Test · məsul: Elşən Quliyev');
    expect(within(noted).getByText('göl yoxdur')).toBeInTheDocument();
    expect(within(noted).getByText('2 saat')).toBeInTheDocument();
  });

  test('B-5: a cancelled log is struck through, «LƏĞV — {reason}», without «Ləğv»', async () => {
    await openJournal();
    const row = await rowOf('29.09.2026 · Suvarma · LƏĞV — Test · məsul: Elçin Şəfa');
    expect(within(row).getByText('2 saat')).toHaveClass('line-through');
    expect(within(row).queryByRole('button', { name: 'Ləğv' })).toBeNull();
  });

  test('B-36 (Q450 a, Q463 b; gate BG3 G-12): a deleted responsible and task type keep the names the rows carry', async () => {
    const work = db.workEntries.find((entry) => entry.docNo === 'Sİ-017')!;
    softDelete(EMPLOYEES.find((item) => item.id === 'emp-f1-1')!);
    softDelete(TASK_TYPES.find((item) => item.id === work.taskTypeId)!);
    await openJournal();
    expect(await rowOf('19.10.2026 · Suvarma · Test · məsul: Elşən Quliyev')).toBeTruthy();
    expect(await rowOf('18.10.2026 · Sİ-017 · Suvarma · məsul: Elşən Quliyev')).toBeTruthy();
  });

  test('B-6: a field-work water fact: date · Sİ · task type · responsible, no «Ləğv»', async () => {
    await openJournal();
    const row = await rowOf('18.10.2026 · Sİ-017 · Suvarma · məsul: Elşən Quliyev');
    expect(within(row).getByText('Alma bağı · 2-ci kvartal')).toBeInTheDocument();
    expect(within(row).getByText('Göl №1')).toBeInTheDocument();
    expect(within(row).getByText('4 saat')).toBeInTheDocument();
    expect(within(row).queryByRole('button', { name: 'Ləğv' })).toBeNull();
  });

  test('B-11: a farm without irrigation: zero year line and the empty text', async () => {
    await openJournal('yeni@shoomla.az', 'f3');
    expect(await screen.findByText(`${YEAR} il: 0 suvarma işi · 0 saat`)).toBeInTheDocument();
    expect(
      await screen.findByText(
        'Hələ suvarma yazılmayıb. «Suvarma yaz» və ya qrafikdə «Suvarıldı» ilə yazın.',
      ),
    ).toBeInTheDocument();
  });

  test('B-12: pages of 30, «Daha 30 göstər ({rest} qalıb)» adds the next page', async () => {
    for (let index = 0; index < 30; index += 1) {
      db.irrigationLogs.push({
        ...seedIrrigationLogs()[0]!,
        id: `il-page-${String(index).padStart(2, '0')}`,
        irrigatedOn: '2026-01-15',
      });
    }
    const total = db.irrigationLogs.filter((log) => log.farmId === 'f1').length + 1; // + we-12
    const app = await openJournal();
    const more = await screen.findByRole('button', {
      name: `Daha 30 göstər (${String(total - 30)} qalıb)`,
    });
    const list = screen.getByRole('list', { name: 'Suvarma jurnalı' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(30);
    await app.user.click(more);
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(total));
    expect(screen.queryByRole('button', { name: /Daha 30 göstər/ })).toBeNull();
  });

  test('B-35: a failed journal read shows the error state with a retry', async () => {
    server.use(
      http.get(`${v1}/irrigation/journal`, () =>
        HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 }),
      ),
    );
    await openJournal();
    expect(await screen.findByRole('button', { name: 'Yenidən cəhd et' })).toBeInTheDocument();
  });
});

describe('IR1 filters (B-7 .. B-10)', () => {
  test('B-7: a search goes as `q`; no match: the filter line and «Süzgəcə uyğun suvarma qeydi yoxdur.»', async () => {
    const journal = recordRequests('GET', /\/irrigation\/journal$/);
    const summary = recordRequests('GET', /\/irrigation\/journal\/summary$/);
    const app = await openJournal();
    await within(await screen.findByRole('list', { name: 'Suvarma jurnalı' })).findByText(
      'Alma bağı · 3-cü kvartal',
    );
    await app.user.type(screen.getByPlaceholderText('Axtar: kvartal, məsul, qeyd, göl…'), 'zzzz');
    expect(await screen.findByText('Süzgəcə uyğun suvarma qeydi yoxdur.')).toBeInTheDocument();
    expect(await screen.findByText('Süzgəc: 0 suvarma · 0 saat')).toBeInTheDocument();
    expect(journal.some((url) => new URL(url).searchParams.get('q') === 'zzzz')).toBe(true);
    expect(summary.some((url) => new URL(url).searchParams.get('q') === 'zzzz')).toBe(true);
    await app.user.click(screen.getByRole('button', { name: 'Təmizlə' }));
    expect(
      await within(await screen.findByRole('list', { name: 'Suvarma jurnalı' })).findByText(
        'Alma bağı · 3-cü kvartal',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Təmizlə' })).toBeNull();
    expect(screen.queryByText(/^Süzgəc:/)).toBeNull();
    expect(screen.getByPlaceholderText('Axtar: kvartal, məsul, qeyd, göl…')).toHaveValue('');
  });

  test('B-8: product select «Bütün bağlar» + «{product} bağı»; a pick sends `productId`', async () => {
    const journal = recordRequests('GET', /\/irrigation\/journal$/);
    const app = await openJournal();
    const product = await screen.findByRole('combobox', { name: 'Bağ' });
    await waitFor(() =>
      expect(
        within(product)
          .getAllByRole('option')
          .map((item) => item.textContent),
      ).toEqual(['Bütün bağlar', 'Alma bağı', 'Şaftalı bağı']),
    );
    await app.user.selectOptions(product, 'Alma bağı');
    await waitFor(() =>
      expect(
        journal.some((url) => new URL(url).searchParams.get('productId') === 'prd-f1-alma'),
      ).toBe(true),
    );
    await waitFor(() =>
      expect(
        within(screen.getByRole('list', { name: 'Suvarma jurnalı' })).queryByText(
          'Şaftalı bağı · 1-ci kvartal',
        ),
      ).toBeNull(),
    );
    expect(screen.getByRole('button', { name: 'Təmizlə' })).toBeInTheDocument();
  });

  test('B-9: the dates go as `from` / `to`; the kvartal and lake filters as `parcelId` / `lakeId`', async () => {
    const journal = recordRequests('GET', /\/irrigation\/journal$/);
    const app = await openJournal();
    await within(await screen.findByRole('list', { name: 'Suvarma jurnalı' })).findByText(
      'Alma bağı · 3-cü kvartal',
    );
    fireEvent.change(screen.getByTitle('Başlanğıc tarix'), { target: { value: '2026-11-01' } });
    fireEvent.change(screen.getByTitle('Son tarix'), { target: { value: '2026-11-30' } });
    await waitFor(() =>
      expect(
        journal.some((url) => {
          const params = new URL(url).searchParams;
          return params.get('from') === '2026-11-01' && params.get('to') === '2026-11-30';
        }),
      ).toBe(true),
    );
    await app.user.selectOptions(
      screen.getByRole('combobox', { name: 'Kvartal' }),
      'Alma bağı · 3-cü kvartal',
    );
    await app.user.selectOptions(screen.getByRole('combobox', { name: 'Göl' }), 'Göl №2');
    await waitFor(() =>
      expect(
        journal.some((url) => {
          const params = new URL(url).searchParams;
          return params.get('parcelId') === 'f1k3' && params.get('lakeId') === 'lake-f1-2';
        }),
      ).toBe(true),
    );
    await app.user.click(screen.getByRole('button', { name: 'Təmizlə' }));
    expect(screen.getByTitle('Başlanğıc tarix')).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Kvartal' })).toHaveValue('');
  });
});

describe('IR1 «Suvarma yaz» dialog (B-13 .. B-27)', () => {
  test('B-13: the fields, their defaults and options; «Yadda saxla» grey', async () => {
    const app = await openJournal();
    const dialog = await openLog(app);
    expect(within(kvartal(dialog)).getAllByRole('option')[0]).toHaveTextContent('— kvartal seçin');
    expect(date(dialog)).toHaveValue(TODAY);
    expect(hours(dialog)).toHaveValue('');
    await waitFor(() =>
      expect(
        within(lake(dialog))
          .getAllByRole('option')
          .map((item) => item.textContent),
      ).toEqual(['— göl yoxdur / bilinmir', 'Göl №1', 'Göl №2']),
    );
    await waitFor(() =>
      expect(within(person(dialog)).getAllByRole('option').length).toBeGreaterThan(1),
    );
    expect(within(person(dialog)).getAllByRole('option')[0]).toHaveTextContent('Elçin Şəfa');
    expect(person(dialog)).toHaveValue('u-owner');
    expect(within(dialog).getByText(/Qeyd/)).toBeInTheDocument();
    expect(save(dialog)).toHaveAttribute('data-ready', 'false');
  });

  test('B-14, B-20: no error before a try; «Yadda saxla» empty → «Kvartal seçin.», no request', async () => {
    const posts = recordRequests('POST', /\/irrigation\/logs$/);
    const app = await openJournal();
    const dialog = await openLog(app);
    expect(within(dialog).queryByText('Kvartal seçin.')).toBeNull();
    await app.user.click(save(dialog));
    expect(await within(dialog).findByText('Kvartal seçin.')).toBeInTheDocument();
    expect(posts).toHaveLength(0);
  });

  test('B-15, B-16: a future date and an empty date', async () => {
    const app = await openJournal();
    const dialog = await openLog(app);
    await app.user.selectOptions(kvartal(dialog), 'f1k3');
    fireEvent.change(date(dialog), { target: { value: addDaysIso(TODAY, 1) } });
    await app.user.click(save(dialog));
    expect(await within(dialog).findByText('Gələcək tarixə suvarma yazılmır.')).toBeInTheDocument();
    fireEvent.change(date(dialog), { target: { value: '' } });
    expect(await within(dialog).findByText('Tarix yazılmalıdır.')).toBeInTheDocument();
  });

  test('B-17, B-18: hours empty, 0, text → «Neçə saat suvarıldığını yazın.»; 25 → the 24 h limit', async () => {
    const posts = recordRequests('POST', /\/irrigation\/logs$/);
    const app = await openJournal();
    const dialog = await openLog(app);
    await app.user.selectOptions(kvartal(dialog), 'f1k3');
    await app.user.click(save(dialog));
    expect(await within(dialog).findByText('Neçə saat suvarıldığını yazın.')).toBeInTheDocument();
    for (const value of ['0', 'abc']) {
      await app.user.clear(hours(dialog));
      await app.user.type(hours(dialog), value);
      expect(within(dialog).getByText('Neçə saat suvarıldığını yazın.')).toBeInTheDocument();
    }
    await app.user.clear(hours(dialog));
    await app.user.type(hours(dialog), '25');
    await app.user.click(save(dialog));
    expect(
      await within(dialog).findByText('Suvarma müddəti 24 saatdan çox ola bilməz.'),
    ).toBeInTheDocument();
    expect(posts).toHaveLength(0);
  });

  test('B-21: another kvartal clears the lake', async () => {
    const app = await openJournal();
    const dialog = await openLog(app);
    await app.user.selectOptions(kvartal(dialog), 'f1k3');
    await waitFor(() => expect(within(lake(dialog)).getAllByRole('option')).toHaveLength(3));
    await app.user.selectOptions(lake(dialog), 'lake-f1-2');
    await app.user.selectOptions(kvartal(dialog), 'f1k1');
    expect(lake(dialog)).toHaveValue('');
  });

  test('B-19, B-22: a valid save with lake, staff and a note: the body, the toast, the row', async () => {
    const bodies = bodiesOf('POST', /\/irrigation\/logs$/);
    const app = await openJournal();
    const dialog = await openLog(app);
    await app.user.selectOptions(kvartal(dialog), 'f1k3');
    await app.user.type(hours(dialog), '2,5');
    await waitFor(() => expect(within(lake(dialog)).getAllByRole('option')).toHaveLength(3));
    await app.user.selectOptions(lake(dialog), 'lake-f1-1');
    await app.user.selectOptions(person(dialog), 'emp-f1-1');
    await app.user.type(within(dialog).getByRole('textbox', { name: /Qeyd/ }), '  damcı  ');
    expect(save(dialog)).toHaveAttribute('data-ready', 'true');
    await app.user.click(save(dialog));
    expect(await screen.findByText('Suvarma yazıldı')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Suvarma yaz' })).toBeNull());
    expect(bodies).toEqual([
      {
        clientUuid: expect.any(String) as unknown,
        farmId: 'f1',
        parcelId: 'f1k3',
        irrigatedOn: TODAY,
        hoursMilli: 2_500,
        lakeId: 'lake-f1-1',
        responsibleId: 'emp-f1-1',
        note: 'damcı',
      },
    ]);
    expect(
      await screen.findByText(
        `${TODAY.split('-').reverse().join('.')} · Suvarma · damcı · məsul: Elşən Quliyev`,
      ),
    ).toBeInTheDocument();
  });

  test('B-22: me as responsible, no lake, no note: those keys are left out', async () => {
    const bodies = bodiesOf('POST', /\/irrigation\/logs$/);
    const app = await openJournal();
    const dialog = await openLog(app);
    await app.user.selectOptions(kvartal(dialog), 'f1k4');
    await app.user.type(hours(dialog), '1');
    await app.user.click(save(dialog));
    await screen.findByText('Suvarma yazıldı');
    expect(bodies).toEqual([
      {
        clientUuid: expect.any(String) as unknown,
        farmId: 'f1',
        parcelId: 'f1k4',
        irrigatedOn: TODAY,
        hoursMilli: 1_000,
      },
    ]);
  });

  test('B-23: the same kvartal and day already watered: the amber warning, save still allowed', async () => {
    const app = await openJournal();
    const dialog = await openLog(app);
    await app.user.selectOptions(kvartal(dialog), 'f1k3');
    fireEvent.change(date(dialog), { target: { value: '2026-11-20' } });
    expect(
      await within(dialog).findByText(
        'Bu gün bu kvartal üçün artıq yazılıb: suvarma, 2,5 saat (Elçin Şəfa) — yenə yazırsınız? Saat iki dəfə sayılacaq.',
      ),
    ).toBeInTheDocument();
    await app.user.selectOptions(kvartal(dialog), 'f1k2');
    fireEvent.change(date(dialog), { target: { value: '2026-10-18' } });
    expect(
      await within(dialog).findByText(
        'Bu gün bu kvartal üçün artıq yazılıb: Sİ-017 Suvarma, 4 saat — yenə yazırsınız? Saat iki dəfə sayılacaq.',
      ),
    ).toBeInTheDocument();
    await app.user.type(hours(dialog), '1');
    expect(save(dialog)).toHaveAttribute('data-ready', 'true');
  });

  test('B-24: a double click on «Yadda saxla» sends one request', async () => {
    const posts = recordRequests('POST', /\/irrigation\/logs$/);
    const app = await openJournal();
    const dialog = await openLog(app);
    await app.user.selectOptions(kvartal(dialog), 'f1k4');
    await app.user.type(hours(dialog), '1');
    await slowDoubleClick(save(dialog));
    await screen.findByText('Suvarma yazıldı');
    expect(posts).toHaveLength(1);
  });

  test('B-25, B-26: Escape closes the clean dialog (owner Q717 a); «Bağla» closes it without a request', async () => {
    const posts = recordRequests('POST', /\/irrigation\/logs$/);
    const app = await openJournal();
    await openLog(app);
    await app.user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Suvarma yaz' })).toBeNull());
    const dialog = await openLog(app);
    await app.user.click(within(dialog).getByRole('button', { name: 'Bağla' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Suvarma yaz' })).toBeNull());
    expect(posts).toHaveLength(0);
  });

  test('B-27: a refused save keeps the dialog open', async () => {
    server.use(
      http.post(`${v1}/irrigation/logs`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION',
              message: 'x',
              rule: '3.6.5-responsible',
              details: { field: 'responsibleId' },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const app = await openJournal();
    const dialog = await openLog(app);
    await app.user.selectOptions(kvartal(dialog), 'f1k4');
    await app.user.type(hours(dialog), '1');
    await app.user.click(save(dialog));
    await waitFor(() => expect(save(dialog)).not.toBeDisabled());
    expect(screen.getByRole('dialog', { name: 'Suvarma yaz' })).toBeInTheDocument();
    expect(screen.queryByText('Suvarma yazıldı')).toBeNull();
  });
});

describe('IR1 «Suvarma qeydini ləğv et» (B-28 .. B-30)', () => {
  test('B-28, B-29: the dialog, the reason gate, the request and the struck row', async () => {
    const bodies = bodiesOf('POST', /\/irrigation\/logs\/il-f1-1\/cancel$/);
    const app = await openJournal();
    const row = await rowOf('20.11.2026 · Suvarma · qeyd yoxdur · məsul: Elçin Şəfa');
    await app.user.click(within(row).getByRole('button', { name: 'Ləğv' }));
    const dialog = await screen.findByRole('dialog', { name: 'Suvarma qeydini ləğv et' });
    expect(
      within(dialog).getByText('Alma bağı · 3-cü kvartal · 20.11.2026 · 2,5 saat'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('Qeyd silinmir — jurnalda xətli qalır, cəmlərə və qrafikə düşmür.'),
    ).toBeInTheDocument();
    const reason = within(dialog).getByPlaceholderText('məs. səhv kvartal seçilmişdi');
    const confirm = within(dialog).getByRole('button', { name: 'Ləğv et' });
    expect(confirm).toBeDisabled();
    await app.user.type(reason, 'ab');
    expect(confirm).toBeDisabled();
    // A typed reason asks before closing (owner Q717 a); «Formaya qayıt» keeps it.
    await app.user.keyboard('{Escape}');
    await app.user.click(await screen.findByRole('button', { name: 'Formaya qayıt' }));
    expect(
      await screen.findByRole('dialog', { name: 'Suvarma qeydini ləğv et' }),
    ).toBeInTheDocument();
    await app.user.clear(reason);
    await app.user.type(reason, '  sınaq  ');
    expect(confirm).toBeEnabled();
    await app.user.click(confirm);
    expect(await screen.findByText('Suvarma qeydi ləğv edildi')).toBeInTheDocument();
    expect(bodies).toEqual([{ farmId: 'f1', reason: 'sınaq' }]);
    expect(
      await screen.findByText('20.11.2026 · Suvarma · LƏĞV — sınaq · məsul: Elçin Şəfa'),
    ).toBeInTheDocument();
  });

  test('B-30: already cancelled (409): the dialog closes and the list is read again', async () => {
    server.use(
      http.post(`${v1}/irrigation/logs/:id/cancel`, () =>
        HttpResponse.json(
          { error: { code: 'STALE_UPDATE', message: 'x', rule: 'STATUS_TRANSITION' } },
          { status: 409 },
        ),
      ),
    );
    const app = await openJournal();
    const row = await rowOf('20.11.2026 · Suvarma · qeyd yoxdur · məsul: Elçin Şəfa');
    const reads = recordRequests('GET', /\/irrigation\/journal$/);
    await app.user.click(within(row).getByRole('button', { name: 'Ləğv' }));
    const dialog = await screen.findByRole('dialog', { name: 'Suvarma qeydini ləğv et' });
    await app.user.type(
      within(dialog).getByPlaceholderText('məs. səhv kvartal seçilmişdi'),
      'sınaq',
    );
    await app.user.click(within(dialog).getByRole('button', { name: 'Ləğv et' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Suvarma qeydini ləğv et' })).toBeNull(),
    );
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
  });
});

describe('IR1 roles and scope (B-31 .. B-33)', () => {
  test('B-31: Operator and Menecer write', async () => {
    for (const email of ['operator@shoomla.az', 'menecer@shoomla.az']) {
      await openJournal(email);
      expect(await screen.findByRole('button', { name: 'Suvarma yaz' })).toBeInTheDocument();
      // Another user's name as the row keeps it (AN-325 mock extra, AN-299; gate BG3 G-12).
      const row = await rowOf('20.11.2026 · Suvarma · qeyd yoxdur · məsul: Elçin Şəfa');
      expect(within(row).getByRole('button', { name: 'Ləğv' })).toBeInTheDocument();
      expect(screen.queryByText(/Bu modulda rolunuz yalnız baxışdır/)).toBeNull();
      cleanup();
    }
  });

  test('B-31: Aqronom and Baxış read: the banner, no write button', async () => {
    for (const email of ['aqronom@shoomla.az', 'baxis@shoomla.az']) {
      await openJournal(email);
      expect(await screen.findByText(/Bu modulda rolunuz yalnız baxışdır/)).toBeInTheDocument();
      await rowOf('20.11.2026 · Suvarma · qeyd yoxdur · məsul: Elçin Şəfa');
      expect(screen.queryByRole('button', { name: 'Suvarma yaz' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Ləğv' })).toBeNull();
      cleanup();
    }
  });

  test('B-31: Mühasib has no irrigation: the address goes to the landing module', async () => {
    const { router } = open('muhasib@shoomla.az');
    await waitFor(() => expect(router.state.location.pathname).not.toBe(MODULE_PATHS.irrigation));
  });

  test('B-32: decision 7a: irrigation without field-work read is not seen', () => {
    const user = {
      role: 'OPERATOR',
      farms: [{ id: 'f1', name: 'Quba Bağı', status: 'ACTIVE' as const }],
      permissions: [
        {
          farmId: 'f1',
          role: 'OPERATOR',
          modules: {
            dashboard: 'none',
            orchards: 'none',
            plantings: 'none',
            fieldWork: 'none',
            materials: 'view',
            finance: 'none',
            agronomy: 'none',
            irrigation: 'full',
            machinery: 'none',
            registry: 'none',
            alerts: 'none',
            audit: 'none',
          } as const,
          toggles: [],
        },
      ],
    };
    expect(canSee(accessOf(user, 'f1'), 'irrigation')).toBe(false);
    expect(canSee(accessOf(user, 'f1'), 'materials')).toBe(true);
  });

  test('B-33: «Bütün bağlar»: farmId=all, every farm’s rows, no write, the notice', async () => {
    const journal = recordRequests('GET', /\/irrigation\/journal$/);
    await openJournal(SAHIB, null);
    expect(await screen.findByText('Üzüm bağı · 1-ci parsel')).toBeInTheDocument();
    expect(screen.getByText('Alma bağı · 3-cü kvartal')).toBeInTheDocument();
    expect(journal.every((url) => new URL(url).searchParams.get('farmId') === 'all')).toBe(true);
    expect(screen.queryByRole('button', { name: 'Suvarma yaz' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Ləğv' })).toBeNull();
    expect(screen.getByText(/Bütün bağlar seçilib/)).toBeInTheDocument();
  });
});
