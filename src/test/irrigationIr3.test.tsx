// IR3 «Suvarma & Göllər»: the «Göllər» tab (docs/inventory/drafts/irrigation-ir.md, IR3 behaviour table D-1 .. D-30; map
// wiki/prototype/Irrigation Logic.md §6, §9, §11; owner Q590 defaults, IQ-8 interim of the session lead 2026-12-01). The
// mock answers the backend's DTOs (`GET/POST /v1/lakes`, `PATCH/DELETE /v1/lakes/{id}`, `GET /v1/irrigation/lakes`,
// backend main cdf4568) and the pending keys `sources` / `parcelIds` (AN-320, AN-321). Seed: «Göl №1» (f1, dims 50 × 80 ×
// 3 m, CANAL, bound to f1k1 / f1k2, a water work of 4 h), «Göl №2» (f1, «Tikilir», free source text, serves f1k1 / f1k3,
// one log of 2,5 h).
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { LAKES } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDateTime } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const SEED_STAMP = '2026-09-24T08:00:00.000Z';

function open(email = SAHIB, farm: string | null = 'f1') {
  useFarmScopeStore.setState({ selection: farm ?? 'all' });
  signInAs(email);
  return renderApp(MODULE_PATHS.irrigation);
}

async function openLakes(email = SAHIB, farm: string | null = 'f1') {
  const app = open(email, farm);
  await app.user.click(await screen.findByRole('tab', { name: 'Göllər' }));
  return app;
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

const list = () => screen.findByRole('list', { name: 'Göllər' });
/** The cards' lake names, in screen order. */
const cardNames = async () =>
  within(await list())
    .getAllByRole('listitem')
    .map((item) => item.querySelector('[data-lake-name]')?.textContent);
async function cardOf(name: string) {
  return (await within(await list()).findByText(name)).closest('li')!;
}
const pressed = (dialog: HTMLElement) =>
  within(dialog)
    .getAllByRole('button')
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.textContent);
const nameBox = (dialog: HTMLElement) => within(dialog).getByRole('textbox', { name: /^Ad/ });
const volumeBox = (dialog: HTMLElement) =>
  within(dialog).getByRole('textbox', { name: 'Həcm, m³' });
const save = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: 'Yadda saxla' });

async function openNew(app: ReturnType<typeof open>) {
  await app.user.click(await screen.findByRole('button', { name: 'Yeni göl' }));
  return screen.findByRole('dialog', { name: 'Yeni göl' });
}
async function openEdit(app: ReturnType<typeof open>, name: string) {
  await app.user.click(within(await cardOf(name)).getByRole('button', { name: 'Redaktə' }));
  return screen.findByRole('dialog', { name: 'Gölü redaktə et' });
}
/** A lake of the mock for this test only (the mock's lakes are reset after every test). */
function addLake(lake: (typeof LAKES)[number]) {
  LAKES.push(lake);
}
const refusal = (status: number, code: string, extra: Record<string, unknown> = {}) =>
  HttpResponse.json({ error: { code, message: 'x', ...extra } }, { status });

describe('IR3 cards (D-1 .. D-5, D-30)', () => {
  test('D-1 .. D-4: the cards in the backend order with volume, dims, sources, served kvartals, note, year hours', async () => {
    const water = recordRequests('GET', /\/irrigation\/lakes$/);
    await openLakes();
    expect(await screen.findByRole('button', { name: 'Yeni göl' })).toBeInTheDocument();
    expect(await cardNames()).toEqual(['Göl №1', 'Göl №2']);
    const first = await cardOf('Göl №1');
    expect(within(first).getByText('Aktiv')).toBeInTheDocument();
    expect(within(first).getByText('12 000 m³')).toBeInTheDocument();
    expect(within(first).getByText('50 × 80 × 3 m')).toBeInTheDocument();
    expect(within(first).getByText('Kanal / çay')).toBeInTheDocument();
    expect(
      await within(first).findByText('Alma bağı · 1-ci kvartal · Alma bağı · 2-ci kvartal'),
    ).toBeInTheDocument();
    expect(within(first).getByText('4 saat')).toBeInTheDocument();
    expect(within(first).getByRole('button', { name: 'Redaktə' })).toBeInTheDocument();
    const second = await cardOf('Göl №2');
    expect(within(second).getByText('Tikilir')).toBeInTheDocument();
    expect(within(second).getByText('yazılmayıb')).toBeInTheDocument();
    // No `sources` kinds: the free text is the one chip (P:10316).
    expect(within(second).getByText('Quyu / artezian')).toBeInTheDocument();
    expect(
      within(second).getByText('Alma bağı · 1-ci kvartal · Alma bağı · 3-cü kvartal'),
    ).toBeInTheDocument();
    expect(within(second).getByText('Yayda quyudan doldurulur')).toBeInTheDocument();
    expect(within(second).getByText('2,5 saat')).toBeInTheDocument();
    expect(new URL(water[0]!).searchParams.get('farmId')).toBe('f1');
    expect(screen.queryByText('Bu modul növbəti mərhələdə qurulacaq.')).toBeNull();
  });

  test('D-2: a lake with nothing set: «yazılmayıb», «kvartal seçilməyib», «bu il suvarma yazılmayıb»', async () => {
    addLake({ id: 'lake-f1-bare', farmId: 'f1', name: 'Boş göl', source: null });
    await openLakes();
    const card = await cardOf('Boş göl');
    expect(within(card).getAllByText('yazılmayıb')).toHaveLength(2);
    expect(await within(card).findByText('kvartal seçilməyib')).toBeInTheDocument();
    expect(within(card).getByText('bu il suvarma yazılmayıb')).toBeInTheDocument();
  });

  test('D-5: a farm without lakes: the empty box with the prototype text', async () => {
    await openLakes('yeni@shoomla.az', 'f3');
    expect(await screen.findByText('Hələ göl yoxdur')).toBeInTheDocument();
    expect(
      screen.getByText('Gölü əlavə edin: həcmi, necə dolduğu, nasosun sərfi və suvardığı kvartal.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Yeni göl' })).toBeInTheDocument();
  });

  test('D-30: the lakes read fails: the error state with a retry', async () => {
    server.use(http.get(`${v1}/lakes`, () => refusal(500, 'INTERNAL')));
    await openLakes();
    expect(await screen.findByRole('button', { name: 'Yenidən cəhd et' })).toBeInTheDocument();
  });
});

describe('IR3 lake dialog (D-6 .. D-17)', () => {
  test('D-6: «Yeni göl» opens empty: the defaults, grey save, no «Sil / Arxiv», no «Bağ»', async () => {
    const app = await openLakes();
    const dialog = await openNew(app);
    expect(nameBox(dialog)).toHaveValue('');
    expect(nameBox(dialog)).toHaveAttribute('placeholder', 'məs. Göl №1');
    expect(pressed(dialog)).toEqual(['Aktiv', 'Həcm yazıram (m³)']);
    expect(volumeBox(dialog)).toHaveAttribute('placeholder', 'məs. 12000');
    expect(within(dialog).getByText('Necə dolur')).toBeInTheDocument();
    expect(within(dialog).getByText('— bir neçəsini seçmək olar')).toBeInTheDocument();
    for (const source of ['Kanal / çay', 'Quyu / artezian', 'Yağış / qar', 'Başqa göldən (nasos)'])
      expect(within(dialog).getByRole('button', { name: source })).toBeInTheDocument();
    expect(within(dialog).getByText('Suvardığı kvartal')).toBeInTheDocument();
    expect(
      within(dialog)
        .getAllByRole('button', { name: / bağı · / })
        .map((chip) => chip.textContent),
    ).toEqual([
      'Alma bağı · 1-ci kvartal',
      'Alma bağı · 2-ci kvartal',
      'Alma bağı · 3-cü kvartal',
      'Şaftalı bağı · 1-ci kvartal',
    ]);
    expect(within(dialog).getByRole('textbox', { name: 'Qeyd' })).toHaveAttribute(
      'placeholder',
      'istəyə görə',
    );
    expect(save(dialog)).toHaveAttribute('data-ready', 'false');
    expect(within(dialog).queryByRole('button', { name: 'Sil / Arxiv' })).toBeNull();
    expect(within(dialog).queryByRole('combobox', { name: 'Bağ' })).toBeNull();
    expect(within(dialog).getByRole('button', { name: 'İmtina' })).toBeInTheDocument();
  });

  test('D-7, D-8: a short name stays grey and silent; a farm’s name in another case is a duplicate; a valid one warns', async () => {
    const posts = recordRequests('POST', /\/v1\/lakes$/);
    const app = await openLakes();
    const dialog = await openNew(app);
    await app.user.type(nameBox(dialog), 'A');
    await app.user.click(save(dialog));
    expect(save(dialog)).toHaveAttribute('data-ready', 'false');
    expect(within(dialog).queryByText('Həcm məlumat üçündür — istəyə bağlı.')).toBeNull();
    expect(posts).toHaveLength(0);
    await app.user.clear(nameBox(dialog));
    await app.user.type(nameBox(dialog), 'göl №1');
    expect(within(dialog).getByText('Bu bağda bu adla göl artıq var.')).toBeInTheDocument();
    expect(save(dialog)).toHaveAttribute('data-ready', 'false');
    await app.user.clear(nameBox(dialog));
    await app.user.type(nameBox(dialog), '  Sahil  ');
    expect(within(dialog).queryByText('Bu bağda bu adla göl artıq var.')).toBeNull();
    expect(within(dialog).getByText('Həcm məlumat üçündür — istəyə bağlı.')).toBeInTheDocument();
    expect(save(dialog)).toHaveAttribute('data-ready', 'true');
  });

  // Gate BG4 G-1: three dimensions > 0 print «= — m³» until the backend preview (AN-324); the app computes no volume.
  test('D-9, D-10: chips toggle; the dimensions mode shows the hint, never a computed volume', async () => {
    const app = await openLakes();
    const dialog = await openNew(app);
    await app.user.type(nameBox(dialog), 'Sahil');
    await app.user.click(within(dialog).getByRole('button', { name: 'Plan' }));
    await app.user.click(within(dialog).getByRole('button', { name: 'Yağış / qar' }));
    await app.user.click(within(dialog).getByRole('button', { name: 'Kanal / çay' }));
    await app.user.click(within(dialog).getByRole('button', { name: 'Alma bağı · 3-cü kvartal' }));
    await app.user.click(within(dialog).getByRole('button', { name: 'Kanal / çay' }));
    expect(pressed(dialog)).toEqual([
      'Plan',
      'Yağış / qar',
      'Həcm yazıram (m³)',
      'Alma bağı · 3-cü kvartal',
    ]);
    await app.user.click(within(dialog).getByRole('button', { name: 'Ölçülərdən hesabla' }));
    expect(within(dialog).queryByRole('textbox', { name: 'Həcm, m³' })).toBeNull();
    expect(within(dialog).getByText('en × uzunluq × dərinlik (m)')).toBeInTheDocument();
    await app.user.type(within(dialog).getByRole('textbox', { name: 'en, m' }), '10');
    await app.user.type(within(dialog).getByRole('textbox', { name: 'uzunluq, m' }), '20');
    expect(within(dialog).getByText('Həcm məlumat üçündür — istəyə bağlı.')).toBeInTheDocument();
    await app.user.type(within(dialog).getByRole('textbox', { name: 'dərinlik, m' }), '2,5');
    expect(within(dialog).queryByText('Həcm məlumat üçündür — istəyə bağlı.')).toBeNull();
    expect(within(dialog).queryByText('= 500 m³')).toBeNull();
    expect(within(dialog).getByText('= — m³')).toBeInTheDocument();
  });

  test('D-11: a number that does not parse or is negative: the prototype toast, nothing sent', async () => {
    const posts = recordRequests('POST', /\/v1\/lakes$/);
    const app = await openLakes();
    const dialog = await openNew(app);
    await app.user.type(nameBox(dialog), 'Sahil');
    await app.user.type(volumeBox(dialog), 'abc');
    await app.user.click(save(dialog));
    expect(
      await screen.findByText('«Həcm» sahəsində rəqəm anlaşılmadı və ya mənfidir: «abc».'),
    ).toBeInTheDocument();
    await app.user.clear(volumeBox(dialog));
    await app.user.type(volumeBox(dialog), '-5');
    await app.user.click(save(dialog));
    expect(
      await screen.findByText('«Həcm» sahəsində rəqəm anlaşılmadı və ya mənfidir: «-5».'),
    ).toBeInTheDocument();
    // The prototype checks every number field, the hidden m³ one too (P:10477): clear it first.
    await app.user.clear(volumeBox(dialog));
    await app.user.click(within(dialog).getByRole('button', { name: 'Ölçülərdən hesabla' }));
    await app.user.type(within(dialog).getByRole('textbox', { name: 'en, m' }), 'x');
    await app.user.click(save(dialog));
    expect(
      await screen.findByText('«En» sahəsində rəqəm anlaşılmadı və ya mənfidir: «x».'),
    ).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Yeni göl' })).toBeInTheDocument();
    expect(posts).toHaveLength(0);
  });

  test('D-12: a new lake by volume: the body with the pending keys, the toast, the card', async () => {
    const bodies = bodiesOf('POST', /\/v1\/lakes$/);
    const app = await openLakes();
    const dialog = await openNew(app);
    await app.user.type(nameBox(dialog), '  Sahil  ');
    await app.user.click(within(dialog).getByRole('button', { name: 'Tikilir' }));
    await app.user.click(within(dialog).getByRole('button', { name: 'Yağış / qar' }));
    await app.user.click(within(dialog).getByRole('button', { name: 'Quyu / artezian' }));
    await app.user.type(volumeBox(dialog), '12 000,5');
    await app.user.click(within(dialog).getByRole('button', { name: 'Alma bağı · 3-cü kvartal' }));
    await app.user.type(within(dialog).getByRole('textbox', { name: 'Qeyd' }), ' sınaq ');
    await app.user.click(save(dialog));
    expect(await screen.findByText('Göl əlavə edildi')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Yeni göl' })).toBeNull());
    expect(bodies[0]).toEqual({
      clientUuid: expect.any(String) as unknown,
      farmId: 'f1',
      name: 'Sahil',
      status: 'UNDER_CONSTRUCTION',
      volumeMilli: 12_000_500,
      note: 'sınaq',
      sources: ['RAIN', 'WELL'],
      parcelIds: ['f1k3'],
    });
    const card = await cardOf('Sahil');
    expect(within(card).getByText('Tikilir')).toBeInTheDocument();
    expect(within(card).getByText('12 001 m³')).toBeInTheDocument();
    expect(within(card).getByText('Yağış / qar')).toBeInTheDocument();
    expect(within(card).getByText('Quyu / artezian')).toBeInTheDocument();
    expect(await within(card).findByText('Alma bağı · 3-cü kvartal')).toBeInTheDocument();
    expect(within(card).getByText('sınaq')).toBeInTheDocument();
  });

  test('D-12: a new lake by dimensions: centimetres, no volume sent; the card shows the backend’s volume', async () => {
    const bodies = bodiesOf('POST', /\/v1\/lakes$/);
    const app = await openLakes();
    const dialog = await openNew(app);
    await app.user.type(nameBox(dialog), 'Ölçülü');
    await app.user.click(within(dialog).getByRole('button', { name: 'Ölçülərdən hesabla' }));
    await app.user.type(within(dialog).getByRole('textbox', { name: 'en, m' }), '10');
    await app.user.type(within(dialog).getByRole('textbox', { name: 'uzunluq, m' }), '20');
    await app.user.type(within(dialog).getByRole('textbox', { name: 'dərinlik, m' }), '2,5');
    await app.user.click(save(dialog));
    expect(await screen.findByText('Göl əlavə edildi')).toBeInTheDocument();
    expect(bodies[0]).toEqual({
      clientUuid: expect.any(String) as unknown,
      farmId: 'f1',
      name: 'Ölçülü',
      status: 'ACTIVE',
      dimensions: { widthCm: 1000, lengthCm: 2000, depthCm: 250 },
      sources: [],
      parcelIds: [],
    });
    const card = await cardOf('Ölçülü');
    expect(within(card).getByText('500 m³')).toBeInTheDocument();
    expect(within(card).getByText('10 × 20 × 2,5 m')).toBeInTheDocument();
  });

  test('D-13: a double click sends one request; a 422 3.10.5-unique: the duplicate text, the dialog stays', async () => {
    const posts = recordRequests('POST', /\/v1\/lakes$/);
    server.use(
      http.post(`${v1}/lakes`, () => refusal(422, 'VALIDATION', { rule: '3.10.5-unique' })),
    );
    const app = await openLakes();
    const dialog = await openNew(app);
    fireEvent.change(nameBox(dialog), { target: { value: 'Sahil' } });
    await slowDoubleClick(save(dialog));
    expect(await screen.findByText('Bu bağda bu adla göl artıq var.')).toBeInTheDocument();
    expect(posts).toHaveLength(1);
    expect(screen.getByRole('dialog', { name: 'Yeni göl' })).toBeInTheDocument();
  });

  test('D-14, D-15: «Redaktə» prefills the lake; a save sends the PATCH with the lock and the pending keys', async () => {
    const bodies = bodiesOf('PATCH', /\/v1\/lakes\/lake-f1-1$/);
    const app = await openLakes();
    const dialog = await openEdit(app, 'Göl №1');
    expect(nameBox(dialog)).toHaveValue('Göl №1');
    await waitFor(() =>
      expect(pressed(dialog)).toEqual([
        'Aktiv',
        'Kanal / çay',
        'Ölçülərdən hesabla',
        'Alma bağı · 1-ci kvartal',
        'Alma bağı · 2-ci kvartal',
      ]),
    );
    expect(within(dialog).getByRole('textbox', { name: 'en, m' })).toHaveValue('50');
    expect(within(dialog).getByRole('textbox', { name: 'uzunluq, m' })).toHaveValue('80');
    expect(within(dialog).getByRole('textbox', { name: 'dərinlik, m' })).toHaveValue('3');
    expect(within(dialog).getByRole('button', { name: 'Sil / Arxiv' })).toBeInTheDocument();
    await app.user.click(within(dialog).getByRole('button', { name: 'Həcm yazıram (m³)' }));
    expect(volumeBox(dialog)).toHaveValue('12000');
    await app.user.clear(volumeBox(dialog));
    await app.user.type(volumeBox(dialog), '15000');
    await app.user.clear(nameBox(dialog));
    await app.user.type(nameBox(dialog), 'Böyük göl');
    await app.user.click(within(dialog).getByRole('button', { name: 'Alma bağı · 2-ci kvartal' }));
    await app.user.click(save(dialog));
    expect(await screen.findByText('Göl yeniləndi')).toBeInTheDocument();
    expect(bodies[0]).toEqual({
      farmId: 'f1',
      updatedAt: SEED_STAMP,
      name: 'Böyük göl',
      status: 'ACTIVE',
      volumeMilli: 15_000_000,
      note: '',
      sources: ['CANAL'],
      parcelIds: ['f1k1'],
    });
    const card = await cardOf('Böyük göl');
    expect(within(card).getByText('15 000 m³')).toBeInTheDocument();
    expect(within(card).queryByText(/ × /)).toBeNull();
  });

  test('D-16: an edit refused 409: the toast, the dialog closes, the lakes are read again', async () => {
    server.use(http.patch(`${v1}/lakes/:id`, () => refusal(409, 'STALE_UPDATE')));
    const app = await openLakes();
    const dialog = await openEdit(app, 'Göl №1');
    const reads = recordRequests('GET', /\/v1\/lakes$/);
    await app.user.click(save(dialog));
    expect(
      await screen.findByText(
        'Qeyd başqa istifadəçi tərəfindən dəyişdirilib — siyahını yeniləyib yenidən cəhd edin.',
      ),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Gölü redaktə et' })).toBeNull(),
    );
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
  });

  test('D-17: Escape closes the clean lake dialog (owner Q717 a); «İmtina» closes it', async () => {
    const app = await openLakes();
    await openNew(app);
    await app.user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Yeni göl' })).toBeNull());
    await openNew(app);
    await app.user.click(
      within(screen.getByRole('dialog', { name: 'Yeni göl' })).getByRole('button', {
        name: 'İmtina',
      }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Yeni göl' })).toBeNull());
  });
});

describe('IR3 delete and archive (D-18 .. D-26)', () => {
  test('D-18, D-19, D-23: a lake without records: the confirm, «İmtina» closes it only, «Sil» deletes', async () => {
    addLake({ id: 'lake-f1-bare', farmId: 'f1', name: 'Boş göl', source: null });
    const deletes = recordRequests('DELETE', /\/v1\/lakes\/lake-f1-bare$/);
    const app = await openLakes();
    let edit = await openEdit(app, 'Boş göl');
    await app.user.click(within(edit).getByRole('button', { name: 'Sil / Arxiv' }));
    let confirm = await screen.findByRole('dialog', { name: 'Gölü sil: Boş göl' });
    expect(
      within(confirm).getByText(
        'Göl tam silinir. Gölün qeydi varsa və ya bir kvartal ondan su alırsa, göl silinmir — onda arxivə göndərmək təklif olunur.',
      ),
    ).toBeInTheDocument();
    // A plain delete closes on Escape (CF1b, owner Q710 a); the edit card stays.
    await app.user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Gölü sil: Boş göl' })).toBeNull(),
    );
    edit = screen.getByRole('dialog', { name: 'Gölü redaktə et' });
    await app.user.click(within(edit).getByRole('button', { name: 'Sil / Arxiv' }));
    confirm = await screen.findByRole('dialog', { name: 'Gölü sil: Boş göl' });
    await app.user.click(within(confirm).getByRole('button', { name: 'İmtina' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Gölü sil: Boş göl' })).toBeNull(),
    );
    edit = screen.getByRole('dialog', { name: 'Gölü redaktə et' });
    expect(deletes).toHaveLength(0);
    await app.user.click(within(edit).getByRole('button', { name: 'Sil / Arxiv' }));
    confirm = await screen.findByRole('dialog', { name: 'Gölü sil: Boş göl' });
    await app.user.click(within(confirm).getByRole('button', { name: 'Sil' }));
    expect(await screen.findByText('Göl silindi')).toBeInTheDocument();
    expect(new URL(deletes[0]!).searchParams.get('farmId')).toBe('f1');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(async () => expect(await cardNames()).toEqual(['Göl №1', 'Göl №2']));
  });

  test('D-20, D-22, D-24: a lake with records: the archive choice with the count, a reason, the archive list', async () => {
    const bodies = bodiesOf('PATCH', /\/v1\/lakes\/lake-f1-2$/);
    const app = await openLakes();
    const edit = await openEdit(app, 'Göl №2');
    await app.user.click(within(edit).getByRole('button', { name: 'Sil / Arxiv' }));
    let confirm = await screen.findByRole('dialog', { name: 'Gölü sil: Göl №2' });
    await app.user.click(within(confirm).getByRole('button', { name: 'Sil' }));
    confirm = await screen.findByRole('dialog', { name: 'Gölü arxivə göndər: Göl №2' });
    expect(
      within(confirm).getByText(
        'Bu gölün 1 qeydi var (suvarma, doldurma, ölçü). Göl silinmir — arxivə gedir: siyahıdan, kvartal seçimindən və xəbərdarlıqlardan çıxır, kvartal üzrə su tarixçəsi qalır. Arxivdən geri qaytarmaq olar.',
      ),
    ).toBeInTheDocument();
    const reason = within(confirm).getByRole('textbox', { name: /Səbəb/ });
    expect(reason).toHaveAttribute('placeholder', 'məs. test gölü');
    const archive = within(confirm).getByRole('button', { name: 'Arxivə göndər' });
    await app.user.type(reason, 'ab');
    expect(archive).toBeDisabled();
    await app.user.clear(reason);
    await app.user.type(reason, '  sınaq  ');
    await app.user.click(archive);
    expect(await screen.findByText('Göl arxivə göndərildi')).toBeInTheDocument();
    expect(bodies[0]).toEqual({
      farmId: 'f1',
      updatedAt: SEED_STAMP,
      active: false,
      archiveReason: 'sınaq',
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(async () => expect(await cardNames()).toEqual(['Göl №1']));
    const toggle = screen.getByRole('button', { name: '▸ Arxiv göllər (1)' });
    expect(screen.queryByText(/^arxiv: /)).toBeNull();
    await app.user.click(toggle);
    expect(screen.getByRole('button', { name: '▾ Arxiv göllər (1)' })).toBeInTheDocument();
    expect(
      screen.getByText(/^arxiv: \d\d\.\d\d\.\d{4} \d\d:\d\d · Elçin Şəfa · səbəb: sınaq$/),
    ).toBeInTheDocument();
  });

  test('D-21: a lake bound to kvartals: the archive choice says how many kvartals draw on it', async () => {
    const app = await openLakes();
    const edit = await openEdit(app, 'Göl №1');
    await app.user.click(within(edit).getByRole('button', { name: 'Sil / Arxiv' }));
    const confirm = await screen.findByRole('dialog', { name: 'Gölü sil: Göl №1' });
    await app.user.click(within(confirm).getByRole('button', { name: 'Sil' }));
    const archive = await screen.findByRole('dialog', { name: 'Gölü arxivə göndər: Göl №1' });
    expect(
      within(archive).getByText(
        '2 kvartal bu göldən su alır. Göl silinmir — arxivə gedir: siyahıdan, kvartal seçimindən və xəbərdarlıqlardan çıxır, kvartal üzrə su tarixçəsi qalır. Arxivdən geri qaytarmaq olar.',
      ),
    ).toBeInTheDocument();
  });

  test('D-24, D-25: «Geri qaytar» asks first, then restores; another user’s name is «—»', async () => {
    Object.assign(
      LAKES.find((lake) => lake.id === 'lake-f1-2')!,
      {
        archived: true,
        archiveReason: 'köhnə',
        archivedAt: '2026-11-25T08:00:00.000Z',
        archivedById: 'u-man',
      },
    );
    const bodies = bodiesOf('PATCH', /\/v1\/lakes\/lake-f1-2$/);
    const app = await openLakes();
    expect(await cardNames()).toEqual(['Göl №1']);
    await app.user.click(screen.getByRole('button', { name: '▸ Arxiv göllər (1)' }));
    expect(
      screen.getByText(`arxiv: ${formatDateTime('2026-11-25T08:00:00.000Z')} · — · səbəb: köhnə`),
    ).toBeInTheDocument();
    await app.user.click(screen.getByRole('button', { name: 'Geri qaytar' }));
    const confirm = await screen.findByRole('dialog', { name: 'Gölü arxivdən qaytar: Göl №2' });
    expect(bodies).toHaveLength(0);
    await app.user.click(within(confirm).getByRole('button', { name: 'Geri qaytar' }));
    expect(await screen.findByText('Göl arxivdən qaytarıldı')).toBeInTheDocument();
    expect(bodies[0]).toEqual({ farmId: 'f1', updatedAt: SEED_STAMP, active: true });
    await waitFor(async () => expect(await cardNames()).toEqual(['Göl №1', 'Göl №2']));
    expect(screen.queryByRole('button', { name: /Arxiv göllər/ })).toBeNull();
  });

  test('D-26: an archive refused 403: the toast, the dialog closes', async () => {
    server.use(http.patch(`${v1}/lakes/:id`, () => refusal(403, 'FORBIDDEN_SCOPE')));
    const app = await openLakes();
    const edit = await openEdit(app, 'Göl №2');
    await app.user.click(within(edit).getByRole('button', { name: 'Sil / Arxiv' }));
    let confirm = await screen.findByRole('dialog', { name: 'Gölü sil: Göl №2' });
    await app.user.click(within(confirm).getByRole('button', { name: 'Sil' }));
    confirm = await screen.findByRole('dialog', { name: 'Gölü arxivə göndər: Göl №2' });
    await app.user.type(within(confirm).getByRole('textbox', { name: /Səbəb/ }), 'sınaq');
    await app.user.click(within(confirm).getByRole('button', { name: 'Arxivə göndər' }));
    expect(await screen.findByText('Bu əməliyyat üçün icazəniz yoxdur.')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Gölü arxivə göndər: Göl №2' })).toBeNull(),
    );
  });
});

describe('IR3 roles and scope (D-27, D-28)', () => {
  const archiveSecond = () =>
    Object.assign(
      LAKES.find((lake) => lake.id === 'lake-f1-2')!,
      {
        archived: true,
        archiveReason: 'köhnə',
        archivedAt: '2026-11-25T08:00:00.000Z',
        archivedById: 'u-owner',
      },
    );

  // The backend's defaults give both `irrigation.VOID_LAKES` (D16-2, farm-permission.defaults.ts:146-162; Q590 IQ-13: by
  // the right, not the role). Without the toggle: bg4GateFixes G-2.
  test('D-27: Operator and Menecer add, edit, delete / archive and restore', async () => {
    archiveSecond();
    for (const email of ['operator@shoomla.az', 'menecer@shoomla.az']) {
      const app = await openLakes(email);
      expect(await screen.findByRole('button', { name: 'Yeni göl' })).toBeInTheDocument();
      const edit = await openEdit(app, 'Göl №1');
      expect(within(edit).getByRole('button', { name: 'Sil / Arxiv' })).toBeInTheDocument();
      await app.user.click(within(edit).getByRole('button', { name: 'İmtina' }));
      await app.user.click(screen.getByRole('button', { name: '▸ Arxiv göllər (1)' }));
      expect(screen.getByText(/^arxiv: /)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Geri qaytar' })).toBeInTheDocument();
      cleanup();
    }
  });

  test('D-27: Aqronom and Baxış read: the banner, the cards, the archive list, no button', async () => {
    archiveSecond();
    for (const email of ['aqronom@shoomla.az', 'baxis@shoomla.az']) {
      const app = await openLakes(email);
      expect(await screen.findByText(/Bu modulda rolunuz yalnız baxışdır/)).toBeInTheDocument();
      expect(await cardNames()).toEqual(['Göl №1']);
      expect(screen.queryByRole('button', { name: 'Yeni göl' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Redaktə' })).toBeNull();
      await app.user.click(screen.getByRole('button', { name: '▸ Arxiv göllər (1)' }));
      expect(screen.queryByRole('button', { name: 'Geri qaytar' })).toBeNull();
      cleanup();
    }
  });

  test('D-28: «Bütün bağlar»: one lake read per farm, the farm label, view only, the notice', async () => {
    addLake({ id: 'lake-f2-1', farmId: 'f2', name: 'Çay gölü', source: null });
    const reads = recordRequests('GET', /\/v1\/lakes$/);
    const water = recordRequests('GET', /\/irrigation\/lakes$/);
    await openLakes(SAHIB, null);
    await waitFor(async () => expect(await cardNames()).toEqual(['Göl №1', 'Göl №2', 'Çay gölü']));
    expect(within(await cardOf('Göl №1')).getByText('Quba Bağı')).toBeInTheDocument();
    expect(within(await cardOf('Çay gölü')).getByText('Şamaxı Bağı')).toBeInTheDocument();
    expect(new Set(reads.map((url) => new URL(url).searchParams.get('farmId')))).toEqual(
      new Set(['f1', 'f2']),
    );
    expect(water.every((url) => new URL(url).searchParams.get('farmId') === 'all')).toBe(true);
    expect(screen.queryByRole('button', { name: 'Yeni göl' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Redaktə' })).toBeNull();
    expect(screen.getByText(/Bütün bağlar seçilib/)).toBeInTheDocument();
  });
});
