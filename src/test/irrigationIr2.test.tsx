// IR2 «Suvarma & Göllər»: the «Suvarma qrafiki» tab (docs/inventory/drafts/irrigation-ir.md, IR2 behaviour table
// C-1 .. C-24; map wiki/prototype/Irrigation Logic.md §4, §9, §10; owner Q590 defaults, decision 7a). The mock answers the
// backend's DTOs (`/v1/irrigation/plans`, `…/plans/summary`, `…/plans/{id}/end`, `DELETE …/plans/{id}`, backend main
// cdf4568); the seed (src/mocks/irrigation.ts) dates its schedules from today so each keeps its state.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useSessionStore } from '@/features/auth';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate, formatDateTime } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const TODAY = todayIso();
const day = (offset: number) => formatDate(addDaysIso(TODAY, offset));
const SEED_CREATED = formatDateTime('2026-10-19T15:36:00.000Z');

function open(email = SAHIB, farm: string | null = 'f1') {
  useFarmScopeStore.setState({ selection: farm ?? 'all' });
  signInAs(email);
  return renderApp(MODULE_PATHS.irrigation);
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

const list = () => screen.findByRole('list', { name: 'Suvarma qrafikləri' });
/** The row items' kvartal names, in screen order. */
const rowNames = async () =>
  within(await list())
    .getAllByRole('listitem')
    .map((item) => item.querySelector('span')?.textContent);
/** A schedule row by a text in it (its rule or period line). */
async function rowOf(text: string) {
  return (await within(await list()).findByText(text)).closest('li')!;
}
const segment = (name: RegExp) => screen.getByRole('button', { name });
const panel = () => screen.getByRole('region', { name: 'Yeni suvarma qrafiki' });
const create = () => within(panel()).getByRole('button', { name: 'Qrafiki yarat' });
const every = () => within(panel()).getByRole('spinbutton', { name: /Neçə gündən bir/ });
const hours = () => within(panel()).getByRole('textbox', { name: /Neçə saat/ });
const start = () => within(panel()).getByLabelText(/Başlama/);
const end = () => within(panel()).getByLabelText(/Bitmə/);
const note = () => within(panel()).getByRole('textbox', { name: /Qeyd/ });
const kvartal = () => within(panel()).getByRole('combobox', { name: /Kvartal/ });

async function openForm(app: ReturnType<typeof open>) {
  await app.user.click(await screen.findByRole('button', { name: 'Yeni qrafik' }));
  return panel();
}

describe('IR2 head, due line, segments, rows (C-1 .. C-5)', () => {
  test('C-1: the due line and the segment counts are the scope’s summary; «Yeni qrafik» for a writer', async () => {
    const summary = recordRequests('GET', /\/irrigation\/plans\/summary$/);
    open();
    expect(
      await screen.findByText('1 kvartal bu gün suvarılmalıdır · 1 gecikmə'),
    ).toBeInTheDocument();
    expect(segment(/^Aktiv \(3\)$/)).toHaveAttribute('aria-pressed', 'true');
    expect(segment(/^Bitmiş \(2\)$/)).toHaveAttribute('aria-pressed', 'false');
    expect(segment(/^Hamısı$/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Yeni qrafik' })).toBeInTheDocument();
    // The kvartal and lake filters are the journal's: the schedules read has none.
    expect(screen.queryByRole('combobox', { name: 'Kvartal' })).toBeNull();
    expect(screen.queryByRole('combobox', { name: 'Göl' })).toBeNull();
    expect([...new URL(summary[0]!).searchParams.keys()]).toEqual(['farmId']);
  });

  test('C-2: «Aktiv» rows in the backend order (start ↓): chips, rule, period, author, note, late line, buttons', async () => {
    const reads = recordRequests('GET', /\/irrigation\/plans$/);
    open();
    expect(await rowNames()).toEqual([
      'Alma bağı · 3-cü kvartal',
      'Alma bağı · 1-ci kvartal',
      'Alma bağı · 2-ci kvartal',
    ]);
    expect(new URL(reads[0]!).searchParams.get('status')).toBe('ACTIVE');
    const future = await rowOf('3 gündən bir · 4 saat');
    expect(within(future).getByText(`Başlayır: ${day(2)}`)).toBeInTheDocument();
    expect(
      within(future).getByText(
        `${day(2)}-dən · bitmə tarixi yoxdur · Yaradan: Elçin Şəfa · ${SEED_CREATED}`,
      ),
    ).toBeInTheDocument();
    expect(within(future).getByText('gələcək')).toBeInTheDocument();
    expect(within(future).queryByRole('button', { name: 'Suvarıldı' })).toBeNull();
    expect(within(future).getByRole('button', { name: 'Sonlandır' })).toBeInTheDocument();
    const due = await rowOf('hər gün · 2,5 saat');
    expect(within(due).getByText('Bu gün suvarma günü')).toBeInTheDocument();
    expect(within(due).getByRole('button', { name: 'Suvarıldı' })).toBeInTheDocument();
    expect(within(due).queryByText(/Gecikib/)).toBeNull();
    const late = await rowOf('7 gündən bir · 6 saat');
    expect(within(late).getByText(`Növbəti: ${day(2)}`)).toBeInTheDocument();
    // Another user's name waits for a user-name read (AN-299).
    expect(
      within(late).getByText(`${day(-5)}-dən ${day(30)}-dək · Yaradan: — · ${SEED_CREATED}`),
    ).toBeInTheDocument();
    expect(
      within(late).getByText(`Gecikib: ${day(-5)} suvarma günü idi, iş yazılmayıb`),
    ).toBeInTheDocument();
    expect(within(late).getByRole('button', { name: 'Suvarıldı' })).toBeInTheDocument();
    expect(within(late).queryByRole('button', { name: 'Təkrarla' })).toBeNull();
  });

  test('C-3: «Bitmiş» and «Hamısı»: expired and ended rows, «Təkrarla» / «Sil» with their titles', async () => {
    const reads = recordRequests('GET', /\/irrigation\/plans$/);
    const app = open();
    await list();
    await app.user.click(segment(/^Bitmiş/));
    await waitFor(() =>
      expect(reads.some((url) => new URL(url).searchParams.get('status') === 'FINISHED')).toBe(
        true,
      ),
    );
    const expired = await rowOf('hər gün · 2 saat');
    expect(within(expired).getByText('Müddəti bitib')).toBeInTheDocument();
    expect(within(expired).getByText('Test ucundur')).toBeInTheDocument();
    expect(within(expired).getByRole('button', { name: 'Təkrarla' })).toHaveAttribute(
      'title',
      'Eyni kvartal, qayda və saatla yeni qrafik — bu gündən',
    );
    expect(within(expired).getByRole('button', { name: 'Sil' })).toHaveAttribute(
      'title',
      'Qrafik siyahıdan çıxır — jurnal qeydləri qalır',
    );
    expect(within(expired).queryByRole('button', { name: 'Sonlandır' })).toBeNull();
    const ended = await rowOf('3 gündən bir · 4,5 saat');
    expect(within(ended).getByText('Şaftalı bağı · 1-ci kvartal')).toBeInTheDocument();
    expect(within(ended).getByText('Sonlandırılıb')).toBeInTheDocument();
    expect(
      within(ended).getByText(
        `Sonlandırdı: Elçin Şəfa · ${formatDateTime('2026-11-28T08:15:00.000Z')} · səbəb: yağış başladı`,
      ),
    ).toBeInTheDocument();
    await app.user.click(segment(/^Hamısı$/));
    await waitFor(async () => expect(await rowNames()).toHaveLength(5));
    expect(reads.some((url) => new URL(url).searchParams.get('status') === 'ALL')).toBe(true);
  });

  test('C-4: search (`q`), product, dates go to the schedules read; «Təmizlə»; the no-match text', async () => {
    const reads = recordRequests('GET', /\/irrigation\/plans$/);
    const summary = recordRequests('GET', /\/irrigation\/plans\/summary$/);
    const app = open();
    await list();
    await app.user.type(screen.getByPlaceholderText('Axtar: kvartal, məsul, qeyd, göl…'), 'zzzz');
    expect(
      await screen.findByText(
        'Bu süzgəcə uyğun qrafik yoxdur. Bitmiş qrafiklər üçün «Bitmiş» seçin.',
      ),
    ).toBeInTheDocument();
    expect(reads.some((url) => new URL(url).searchParams.get('q') === 'zzzz')).toBe(true);
    await app.user.click(screen.getByRole('button', { name: 'Təmizlə' }));
    expect(await rowNames()).toHaveLength(3);
    await app.user.type(
      screen.getByPlaceholderText('Axtar: kvartal, məsul, qeyd, göl…'),
      'gələcək',
    );
    await waitFor(async () => expect(await rowNames()).toEqual(['Alma bağı · 3-cü kvartal']));
    await app.user.click(screen.getByRole('button', { name: 'Təmizlə' }));
    await app.user.selectOptions(screen.getByRole('combobox', { name: 'Bağ' }), 'Alma bağı');
    fireEvent.change(screen.getByLabelText('Başlanğıc tarix'), { target: { value: TODAY } });
    fireEvent.change(screen.getByLabelText('Son tarix'), { target: { value: TODAY } });
    await waitFor(() => {
      const last = new URL(reads.at(-1)!).searchParams;
      expect([last.get('productId'), last.get('from'), last.get('to')]).toEqual([
        'prd-f1-alma',
        TODAY,
        TODAY,
      ]);
    });
    // The start ≤ today: the future one leaves.
    await waitFor(async () =>
      expect(await rowNames()).toEqual(['Alma bağı · 1-ci kvartal', 'Alma bağı · 2-ci kvartal']),
    );
    // The counts stay the scope’s (AN-316).
    expect(summary.every((url) => [...new URL(url).searchParams.keys()].join() === 'farmId')).toBe(
      true,
    );
    expect(segment(/^Aktiv \(3\)$/)).toBeInTheDocument();
  });

  test('C-5: a farm without schedules: no due day, zero counts, the empty text with the term', async () => {
    open('yeni@shoomla.az', 'f3');
    expect(await screen.findByText('Bu gün suvarma günü yoxdur')).toBeInTheDocument();
    expect(
      await screen.findByText(
        'Hələ suvarma qrafiki yoxdur. «Yeni qrafik» ilə kvartal seçin, neçə gündən bir və neçə saat suvarılacağını yazın — suvarma günü gələndə xəbərdarlıq çıxacaq.',
      ),
    ).toBeInTheDocument();
    expect(segment(/^Aktiv \(0\)$/)).toBeInTheDocument();
    expect(segment(/^Bitmiş \(0\)$/)).toBeInTheDocument();
  });

  test('C-6: a failed schedules read shows the error state with a retry', async () => {
    server.use(
      http.get(`${v1}/irrigation/plans`, () =>
        HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 }),
      ),
    );
    open();
    expect(await screen.findByRole('button', { name: 'Yenidən cəhd et' })).toBeInTheDocument();
  });
});

describe('IR2 «Yeni suvarma qrafiki» (C-7 .. C-13)', () => {
  test('C-7: the panel: labels, defaults, placeholders, kvartal options; no error before a try; grey', async () => {
    const app = open();
    const form = await openForm(app);
    expect(within(form).getByText('Yeni suvarma qrafiki')).toBeInTheDocument();
    expect(kvartal()).toHaveValue('');
    const options = within(kvartal())
      .getAllByRole('option')
      .map((option) => option.textContent);
    expect(options[0]).toBe('— kvartal seçin');
    expect(options).toContain('Alma bağı · 1-ci kvartal');
    expect(every()).toHaveValue(1);
    expect(every()).toHaveAttribute('placeholder', '1 = hər gün');
    expect(hours()).toHaveValue('');
    expect(hours()).toHaveAttribute('placeholder', 'məs. 2');
    expect(start()).toHaveValue(TODAY);
    expect(end()).toHaveValue('');
    expect(note()).toHaveAttribute('placeholder', 'məs. aqronom tövsiyəsi — isti havada');
    expect(within(form).getAllByText('(istəyə bağlı)')).toHaveLength(2);
    expect(within(form).queryByRole('alert')).toBeNull();
    expect(create()).toHaveAttribute('data-ready', 'false');
    expect(within(form).queryByText(/Suvarma günləri/)).toBeNull();
  });

  test('C-8: the error ladder in the prototype order, the IQ-10 limits, the preview «—» when valid', async () => {
    const posts = recordRequests('POST', /\/irrigation\/plans$/);
    const app = open();
    const form = await openForm(app);
    const errorText = () => within(form).getByRole('alert').textContent;
    await app.user.click(create());
    expect(errorText()).toBe('Kvartal seçin.');
    await app.user.selectOptions(kvartal(), 'f1k1');
    for (const value of ['0', '', '-1']) {
      fireEvent.change(every(), { target: { value } });
      expect(errorText()).toBe('«Neçə gündən bir» 1 və ya çox olmalıdır.');
    }
    fireEvent.change(every(), { target: { value: '366' } });
    expect(errorText()).toBe('«Neçə gündən bir» 365-dən çox ola bilməz.');
    // «2.5» is read as 2 (P:10365 parseInt): the next rule speaks.
    fireEvent.change(every(), { target: { value: '2.5' } });
    expect(errorText()).toBe('Suvarma müddəti (saat) yazılmalıdır.');
    for (const value of ['0', 'abc']) {
      fireEvent.change(hours(), { target: { value } });
      expect(errorText()).toBe('Suvarma müddəti (saat) yazılmalıdır.');
    }
    fireEvent.change(hours(), { target: { value: '25' } });
    expect(errorText()).toBe('Suvarma müddəti 24 saatdan çox ola bilməz.');
    fireEvent.change(hours(), { target: { value: '2,5' } });
    fireEvent.change(start(), { target: { value: '' } });
    expect(errorText()).toBe('Başlama tarixi yazılmalıdır.');
    fireEvent.change(start(), { target: { value: TODAY } });
    fireEvent.change(end(), { target: { value: addDaysIso(TODAY, -1) } });
    expect(errorText()).toBe('Bitmə tarixi başlamadan əvvəl ola bilməz.');
    expect(within(form).queryByText(/Suvarma günləri/)).toBeNull();
    fireEvent.change(end(), { target: { value: TODAY } });
    expect(within(form).queryByRole('alert')).toBeNull();
    // No preview route yet (AN-317, IQ-4 a): the line waits for the backend.
    expect(within(form).getByText('Suvarma günləri: —')).toBeInTheDocument();
    expect(create()).toHaveAttribute('data-ready', 'true');
    expect(posts).toHaveLength(0);
  });

  test('C-9: a valid save: the body, the toast, the panel closes, the new row shows', async () => {
    const bodies = bodiesOf('POST', /\/irrigation\/plans$/);
    const app = open();
    await openForm(app);
    await app.user.selectOptions(kvartal(), 'f1k4');
    fireEvent.change(every(), { target: { value: '2' } });
    await app.user.type(hours(), '1,5');
    fireEvent.change(end(), { target: { value: addDaysIso(TODAY, 10) } });
    await app.user.type(note(), '  isti hava  ');
    await app.user.click(create());
    expect(await screen.findByText('Suvarma qrafiki yaradıldı')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Yeni suvarma qrafiki' })).toBeNull(),
    );
    expect(bodies).toEqual([
      {
        clientUuid: expect.any(String) as unknown,
        farmId: 'f1',
        parcelId: 'f1k4',
        everyDays: 2,
        hoursMilli: 1_500,
        startOn: TODAY,
        endOn: addDaysIso(TODAY, 10),
        note: 'isti hava',
      },
    ]);
    const row = await rowOf('2 gündən bir · 1,5 saat');
    expect(within(row).getByText('Bu gün suvarma günü')).toBeInTheDocument();
    expect(within(row).getByText('isti hava')).toBeInTheDocument();
    expect(
      await screen.findByText('2 kvartal bu gün suvarılmalıdır · 1 gecikmə'),
    ).toBeInTheDocument();
  });

  test('C-9: no end and no note: those keys are left out', async () => {
    const bodies = bodiesOf('POST', /\/irrigation\/plans$/);
    const app = open();
    await openForm(app);
    await app.user.selectOptions(kvartal(), 'f1k3');
    await app.user.type(hours(), '3');
    await app.user.click(create());
    await screen.findByText('Suvarma qrafiki yaradıldı');
    expect(bodies).toEqual([
      {
        clientUuid: expect.any(String) as unknown,
        farmId: 'f1',
        parcelId: 'f1k3',
        everyDays: 1,
        hoursMilli: 3_000,
        startOn: TODAY,
      },
    ]);
  });

  test('C-10: «Ləğv et» closes without a request; the next open is fresh and untried (map §11.3)', async () => {
    const posts = recordRequests('POST', /\/irrigation\/plans$/);
    const app = open();
    await openForm(app);
    await app.user.click(create());
    expect(within(panel()).getByRole('alert')).toHaveTextContent('Kvartal seçin.');
    await app.user.type(hours(), '4');
    await app.user.click(within(panel()).getByRole('button', { name: 'Ləğv et' }));
    expect(screen.queryByRole('region', { name: 'Yeni suvarma qrafiki' })).toBeNull();
    await openForm(app);
    expect(hours()).toHaveValue('');
    expect(within(panel()).queryByRole('alert')).toBeNull();
    expect(posts).toHaveLength(0);
  });

  test('C-11: a double click on «Qrafiki yarat» sends one request', async () => {
    const posts = recordRequests('POST', /\/irrigation\/plans$/);
    const app = open();
    await openForm(app);
    await app.user.selectOptions(kvartal(), 'f1k3');
    await app.user.type(hours(), '3');
    await slowDoubleClick(create());
    await screen.findByText('Suvarma qrafiki yaradıldı');
    expect(posts).toHaveLength(1);
  });

  test('C-12: a refused save (422 3.18-plan-days) shows its text; the panel stays', async () => {
    server.use(
      http.post(`${v1}/irrigation/plans`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION',
              message: 'x',
              rule: '3.18-plan-days',
              details: { field: 'endOn' },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const app = open();
    await openForm(app);
    await app.user.selectOptions(kvartal(), 'f1k3');
    await app.user.type(hours(), '3');
    await app.user.click(create());
    expect(
      await screen.findByText('Bitmə tarixi başlamadan əvvəl ola bilməz.'),
    ).toBeInTheDocument();
    expect(panel()).toBeInTheDocument();
  });
});

describe('IR2 row actions (C-13 .. C-20)', () => {
  test('C-13: «Suvarıldı»: the log dialog with the kvartal fixed and the schedule’s hours; then «Bu gün suvarılıb»', async () => {
    const bodies = bodiesOf('POST', /\/irrigation\/logs$/);
    const app = open();
    const due = await rowOf('hər gün · 2,5 saat');
    await app.user.click(within(due).getByRole('button', { name: 'Suvarıldı' }));
    const dialog = await screen.findByRole('dialog', { name: 'Suvarma yaz' });
    expect(within(dialog).getByText('Alma bağı · 1-ci kvartal')).toBeInTheDocument();
    expect(within(dialog).queryByRole('combobox', { name: /Kvartal/ })).toBeNull();
    expect(within(dialog).getByRole('textbox', { name: /Neçə saat/ })).toHaveValue('2,5');
    await app.user.click(within(dialog).getByRole('button', { name: 'Yadda saxla' }));
    expect(await screen.findByText('Suvarma yazıldı')).toBeInTheDocument();
    expect(bodies).toEqual([
      {
        clientUuid: expect.any(String) as unknown,
        farmId: 'f1',
        parcelId: 'f1k1',
        irrigatedOn: TODAY,
        hoursMilli: 2_500,
      },
    ]);
    const done = await rowOf('hər gün · 2,5 saat');
    expect(await within(done).findByText('Bu gün suvarılıb')).toBeInTheDocument();
    expect(within(done).queryByRole('button', { name: 'Suvarıldı' })).toBeNull();
    expect(await screen.findByText('Bu gün suvarma günü yoxdur · 1 gecikmə')).toBeInTheDocument();
  });

  test('C-14: «Sonlandır»: line, reason gate, Escape keeps it; the end request; the row moves to «Bitmiş»', async () => {
    const bodies = bodiesOf('POST', /\/irrigation\/plans\/[^/]+\/end$/);
    const app = open();
    const due = await rowOf('hər gün · 2,5 saat');
    await app.user.click(within(due).getByRole('button', { name: 'Sonlandır' }));
    const dialog = await screen.findByRole('dialog', { name: 'Qrafiki sonlandır' });
    expect(
      within(dialog).getByText('Alma bağı · 1-ci kvartal · hər gün · 2,5 saat'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        'Sonlandırılandan sonra bu qrafik üzrə xəbərdarlıq çıxmır. Qrafiki başqası yaradıbsa, ona bildiriş gedir.',
      ),
    ).toBeInTheDocument();
    const reason = within(dialog).getByPlaceholderText('məs. havalar düzəldi, yağış başladı');
    const confirm = within(dialog).getByRole('button', { name: 'Sonlandır' });
    expect(confirm).toBeDisabled();
    await app.user.type(reason, '  ab  ');
    expect(confirm).toBeDisabled();
    // A typed reason asks before closing (owner Q717 a); «Formaya qayıt» keeps it.
    await app.user.keyboard('{Escape}');
    await app.user.click(await screen.findByRole('button', { name: 'Formaya qayıt' }));
    expect(await screen.findByRole('dialog', { name: 'Qrafiki sonlandır' })).toBeInTheDocument();
    await app.user.clear(reason);
    await app.user.type(reason, ' sınaq ');
    await app.user.click(confirm);
    expect(
      await screen.findByText('Qrafik sonlandırıldı — xəbərdarlıq çıxmayacaq'),
    ).toBeInTheDocument();
    expect(bodies).toEqual([{ farmId: 'f1', reason: 'sınaq' }]);
    await waitFor(async () =>
      expect(await rowNames()).toEqual(['Alma bağı · 3-cü kvartal', 'Alma bağı · 2-ci kvartal']),
    );
    expect(await screen.findByText('Bu gün suvarma günü yoxdur · 1 gecikmə')).toBeInTheDocument();
    await app.user.click(await screen.findByRole('button', { name: /^Bitmiş \(3\)$/ }));
    const ended = await rowOf('hər gün · 2,5 saat');
    expect(
      within(ended).getByText(/^Sonlandırdı: Elçin Şəfa · .+ · səbəb: sınaq$/),
    ).toBeInTheDocument();
  });

  test('C-15: an end refused 409 (ended meanwhile): the toast, the dialog closes, the list is read again', async () => {
    server.use(
      http.post(`${v1}/irrigation/plans/:id/end`, () =>
        HttpResponse.json(
          { error: { code: 'STALE_UPDATE', message: 'x', rule: 'STATUS_TRANSITION' } },
          { status: 409 },
        ),
      ),
    );
    const app = open();
    const due = await rowOf('hər gün · 2,5 saat');
    const reads = recordRequests('GET', /\/irrigation\/plans$/);
    await app.user.click(within(due).getByRole('button', { name: 'Sonlandır' }));
    const dialog = await screen.findByRole('dialog', { name: 'Qrafiki sonlandır' });
    await app.user.type(within(dialog).getByRole('textbox'), 'sınaq');
    await app.user.click(within(dialog).getByRole('button', { name: 'Sonlandır' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Qrafiki sonlandır' })).toBeNull(),
    );
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
  });

  test('C-16: «Təkrarla»: the panel prefilled — kvartal, rule, hours, note; from today, the same length', async () => {
    // A current Chrome answers scrollIntoView with a promise (live ir2-app run: «destroy is not a function»).
    const scroll = vi
      .spyOn(Element.prototype, 'scrollIntoView')
      .mockImplementation(() => Promise.resolve() as unknown as undefined);
    onTestFinished(() => scroll.mockRestore());
    const app = open();
    await list();
    await app.user.click(segment(/^Bitmiş/));
    const expired = await rowOf('hər gün · 2 saat');
    await app.user.click(within(expired).getByRole('button', { name: 'Təkrarla' }));
    expect(kvartal()).toHaveValue('f1k1');
    expect(every()).toHaveValue(1);
    expect(hours()).toHaveValue('2');
    expect(start()).toHaveValue(TODAY);
    expect(end()).toHaveValue(addDaysIso(TODAY, 3));
    expect(note()).toHaveValue('Test ucundur');
    expect(within(panel()).queryByRole('alert')).toBeNull();
    const ended = await rowOf('3 gündən bir · 4,5 saat');
    await app.user.click(within(ended).getByRole('button', { name: 'Təkrarla' }));
    expect(kvartal()).toHaveValue('f1k4');
    expect(every()).toHaveValue(3);
    expect(hours()).toHaveValue('4,5');
    expect(end()).toHaveValue('');
  });

  test('C-17: «Sil»: line and body; Escape closes it (CF1b Q710 a); «Bağla» closes; «Sil» deletes with the farm', async () => {
    const deletes = recordRequests('DELETE', /\/irrigation\/plans\/[^/]+$/);
    const app = open();
    await list();
    await app.user.click(segment(/^Bitmiş/));
    const expired = await rowOf('hər gün · 2 saat');
    await app.user.click(within(expired).getByRole('button', { name: 'Sil' }));
    let dialog = await screen.findByRole('dialog', { name: 'Qrafiki sil' });
    expect(
      within(dialog).getByText(
        `Alma bağı · 1-ci kvartal · hər gün · 2 saat · ${day(-45)} – ${day(-42)}`,
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        'Qrafik siyahıdan çıxır. Bu qrafik üzrə yazılmış suvarmalar Jurnalda qalır, saat cəmləri dəyişmir. Audit jurnalına yazılır.',
      ),
    ).toBeInTheDocument();
    await app.user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Qrafiki sil' })).toBeNull());
    await app.user.click(within(expired).getByRole('button', { name: 'Sil' }));
    dialog = await screen.findByRole('dialog', { name: 'Qrafiki sil' });
    await app.user.click(within(dialog).getByRole('button', { name: 'Bağla' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Qrafiki sil' })).toBeNull());
    expect(deletes).toHaveLength(0);
    await app.user.click(within(expired).getByRole('button', { name: 'Sil' }));
    dialog = await screen.findByRole('dialog', { name: 'Qrafiki sil' });
    await app.user.click(within(dialog).getByRole('button', { name: 'Sil' }));
    expect(await screen.findByText('Qrafik silindi — jurnal qeydləri qalır')).toBeInTheDocument();
    expect(new URL(deletes[0]!).searchParams.get('farmId')).toBe('f1');
    await waitFor(async () => expect(await rowNames()).toEqual(['Şaftalı bağı · 1-ci kvartal']));
    expect(await screen.findByRole('button', { name: /^Bitmiş \(1\)$/ })).toBeInTheDocument();
  });

  test('C-18: a delete refused 422 3.18-plan-finished: its text, the dialog closes, the list is read again', async () => {
    server.use(
      http.delete(`${v1}/irrigation/plans/:id`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION',
              message: 'x',
              rule: '3.18-plan-finished',
              details: { state: 'WAIT' },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const app = open();
    await list();
    await app.user.click(segment(/^Bitmiş/));
    const expired = await rowOf('hər gün · 2 saat');
    const reads = recordRequests('GET', /\/irrigation\/plans$/);
    await app.user.click(within(expired).getByRole('button', { name: 'Sil' }));
    const dialog = await screen.findByRole('dialog', { name: 'Qrafiki sil' });
    await app.user.click(within(dialog).getByRole('button', { name: 'Sil' }));
    expect(
      await screen.findByText('Qrafik hələ bitməyib — əvvəl onu sonlandırın.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Qrafiki sil' })).toBeNull());
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
  });
});

describe('IR2 roles and scope (C-19 .. C-21)', () => {
  test('C-19: Operator and Menecer write', async () => {
    for (const email of ['operator@shoomla.az', 'menecer@shoomla.az']) {
      open(email);
      expect(await screen.findByRole('button', { name: 'Yeni qrafik' })).toBeInTheDocument();
      const due = await rowOf('hər gün · 2,5 saat');
      expect(within(due).getByRole('button', { name: 'Suvarıldı' })).toBeInTheDocument();
      expect(within(due).getByRole('button', { name: 'Sonlandır' })).toBeInTheDocument();
      cleanup();
    }
  });

  test('C-20: Aqronom and Baxış read: the banner, the rows, no write button', async () => {
    for (const email of ['aqronom@shoomla.az', 'baxis@shoomla.az']) {
      const app = open(email);
      expect(await screen.findByText(/Bu modulda rolunuz yalnız baxışdır/)).toBeInTheDocument();
      await rowOf('hər gün · 2,5 saat');
      expect(screen.queryByRole('button', { name: 'Yeni qrafik' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Suvarıldı' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Sonlandır' })).toBeNull();
      await app.user.click(segment(/^Bitmiş/));
      await rowOf('hər gün · 2 saat');
      expect(screen.queryByRole('button', { name: 'Təkrarla' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Sil' })).toBeNull();
      cleanup();
      // The next user signs in after a sign-out: the kept view (gate BG4 G-4) is cleared with the session.
      useSessionStore.getState().endSession();
    }
  });

  test('C-21: «Bütün bağlar»: farmId=all, every farm’s schedules, no write, the notice', async () => {
    const reads = recordRequests('GET', /\/irrigation\/plans(\/summary)?$/);
    open(SAHIB, null);
    expect(await within(await list()).findByText('Üzüm bağı · 1-ci parsel')).toBeInTheDocument();
    expect(within(await list()).getByText('Alma bağı · 1-ci kvartal')).toBeInTheDocument();
    expect(reads.every((url) => new URL(url).searchParams.get('farmId') === 'all')).toBe(true);
    expect(screen.queryByRole('button', { name: 'Yeni qrafik' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Suvarıldı' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Sonlandır' })).toBeNull();
    expect(screen.getByText(/Bütün bağlar seçilib/)).toBeInTheDocument();
    expect(db.irrigationPlans.filter((plan) => plan.farmId === 'f2')).toHaveLength(1);
  });
});
