// Group BW8h, sub-slice BW8h3 (docs/inventory/drafts/bw8h-materials-tara.md «BW8h3», rows H3-1 .. H3-16): the stocktake,
// the stock transfer and the opening stock import on the backend contract (api/openapi.json at cdf4568). The stocktake
// sends `CreateStocktakeRequestDTO` with one `clientUuid` per open dialog, reads `StocktakeResponseDTO` and no longer
// waits for its preview (pending BR-08). The transfer stays on its pending routes (BR-57, BR-08) and no longer waits for
// its preview either. The opening import posts the template CSV to `POST /v1/imports/opening-stock` (`ImportRequestDTO`)
// and lists `ImportResultDTO` / the 422 `IM-rows` per line.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { ok } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const HEAD = 'Material;Miqdar;Qiymət (₼/vahid);Qeyd';
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const findStock = () => screen.findByText(t('materials.stock.footNote', BASE_TERMS));

type StocktakeDto = ApiSchemas['StocktakeResponseDTO'];

/** The JSON bodies of every request of this method and path, from now to the end of the test. */
function bodiesOf(method: string, path: RegExp) {
  const seen: Promise<Record<string, unknown>>[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (request.method !== method || !path.test(url.pathname)) return;
    seen.push(request.clone().json() as Promise<Record<string, unknown>>);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return { all: () => Promise.all(seen), count: () => seen.length };
}
const keysOf = (body: Record<string, unknown>) => Object.keys(body).toSorted();

const userId = (email: string) => USERS.find((item) => item.email === email)!.id;
/** The mock backend called straight, as the given user. */
async function post(email: string, path: string, body: unknown) {
  const response = await fetch(`${v1}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${issueSession(userId(email)).accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const json = (await response.json()) as { data?: unknown; error?: Record<string, unknown> };
  return { status: response.status, data: json.data, error: json.error };
}
const refuse = (path: string, status: number, error: Record<string, unknown>) =>
  server.use(
    http.post(`${v1}${path}`, () =>
      HttpResponse.json({ error: { message: 'refused', requestId: 'r', ...error } }, { status }),
    ),
  );

const groupOf = (state: 'IN_STOCK') => {
  const section = screen
    .queryByRole('heading', { name: t(`materials.stock.states.${state}.label`) })
    ?.closest('section');
  if (!section) throw new Error(`No group ${state}`);
  return within(section);
};
const topazSystem = () =>
  db.stockBatches
    .filter((batch) => batch.materialId === 'mat-f1-topaz')
    .reduce((sum, batch) => sum + batch.inStockMilli, 0);

async function openRowDialog(button: string, title: string, name = 'Topaz 100 EC') {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.materials);
  await findStock();
  const row = groupOf('IN_STOCK').getByRole('button', {
    name: new RegExp(`^${escapeRegExp(name)}`),
  }).parentElement;
  if (!row) throw new Error(`no row ${name}`);
  await user.click(within(row).getByRole('button', { name: button }));
  const dialog = within(await screen.findByRole('dialog', { name: title }));
  return { user, dialog };
}

async function openStocktake() {
  const { user, dialog } = await openRowDialog(
    t('materials.stock.count'),
    t('materials.stocktake.title', { name: 'Topaz 100 EC' }),
  );
  const counted = dialog.getByLabelText(new RegExp(`^${t('materials.stocktake.counted')}`));
  const save = dialog.getByRole('button', { name: t('common.actions.save') });
  const reason = () => dialog.queryByLabelText(new RegExp(`^${t('materials.stocktake.reason')}`));
  const count = async (text: string, why?: string) => {
    await user.type(counted, text);
    if (why !== undefined) {
      const field = reason();
      if (!field) throw new Error('no reason field');
      await user.type(field, why);
    }
  };
  return { user, dialog, counted, save, reason, count };
}

const stocktakeDto = (patch: Partial<StocktakeDto['lines'][number]> = {}): StocktakeDto => ({
  id: 'st-dto',
  farmId: 'f1',
  businessDate: todayIso(),
  createdAt: '2026-12-01T08:00:00.000Z',
  lines: [
    {
      materialId: 'mat-f1-topaz',
      systemMilli: 7_500,
      countedMilli: 6_000,
      differenceMilli: -1_500,
      reason: 'dağılıb',
      unpricedBatchCount: 0,
      shortfallValue: 7_200,
      ...patch,
    },
  ],
});

describe('H3-1 .. H3-7: the stocktake', () => {
  test('H3-1: the body keys are clientUuid, farmId, lines; the DTO answer parses; the toast reads its sign', async () => {
    const posts = bodiesOf('POST', /\/v1\/stocktakes$/);
    server.use(http.post(`${v1}/stocktakes`, () => ok(stocktakeDto(), 201)));
    const { save, count } = await openStocktake();
    await count('6', 'dağılıb');
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    expect(await screen.findByText(t('materials.stocktake.saved.SHORTAGE'))).toBeVisible();
    const [body] = await posts.all();
    expect(keysOf(body!)).toEqual(['clientUuid', 'farmId', 'lines']);
    expect(body).toEqual({
      clientUuid: expect.stringMatching(/^[0-9a-f-]{36}$/) as unknown,
      farmId: 'f1',
      lines: [
        { materialId: 'mat-f1-topaz', systemMilli: 7_500, countedMilli: 6_000, reason: 'dağılıb' },
      ],
    });
  });

  test('H3-1: the mock answers the StocktakeResponseDTO keys and needs a clientUuid', async () => {
    const lines = [
      { materialId: 'mat-f1-topaz', systemMilli: 7_500, countedMilli: 6_000, reason: 'dağılıb' },
    ];
    const bare = await post('sahib@shoomla.az', '/stocktakes', { farmId: 'f1', lines });
    expect(bare.status).toBe(422);
    const answer = await post('sahib@shoomla.az', '/stocktakes', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      lines,
    });
    expect(answer.status).toBe(201);
    const dto = answer.data as StocktakeDto;
    expect(Object.keys(dto).toSorted()).toEqual([
      'businessDate',
      'createdAt',
      'farmId',
      'id',
      'lines',
    ]);
    expect(dto.lines).toEqual([
      expect.objectContaining({
        materialId: 'mat-f1-topaz',
        systemMilli: 7_500,
        countedMilli: 6_000,
        differenceMilli: -1_500,
        reason: 'dağılıb',
        unpricedBatchCount: 0,
      }),
    ]);
    expect(Object.keys(dto.lines[0]!).toSorted()).toEqual([
      'countedMilli',
      'differenceMilli',
      'materialId',
      'reason',
      'shortfallValue',
      'systemMilli',
      'unpricedBatchCount',
    ]);
  });

  test('H3-2: a count equal to the shown figure has no reason field and no reason key', async () => {
    const posts = bodiesOf('POST', /\/v1\/stocktakes$/);
    const { save, count, reason } = await openStocktake();
    await count('7,5');
    expect(reason()).toBeNull();
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    expect(await screen.findByText(t('materials.stocktake.saved.EQUAL'))).toBeVisible();
    const [body] = await posts.all();
    expect(body?.lines).toEqual([
      { materialId: 'mat-f1-topaz', systemMilli: 7_500, countedMilli: 7_500 },
    ]);
  });

  test('H3-3: the mock replays a clientUuid; a failed first save and a second one send the same key', async () => {
    const body = {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      lines: [
        { materialId: 'mat-f1-topaz', systemMilli: 7_500, countedMilli: 7_000, reason: 'səhv' },
      ],
    };
    const first = await post('sahib@shoomla.az', '/stocktakes', body);
    const again = await post('sahib@shoomla.az', '/stocktakes', body);
    expect(again.status).toBe(201);
    expect((again.data as StocktakeDto).id).toBe((first.data as StocktakeDto).id);
    expect(topazSystem()).toBe(7_000);

    const posts = bodiesOf('POST', /\/v1\/stocktakes$/);
    let calls = 0;
    server.use(
      http.post(`${v1}/stocktakes`, () => {
        calls += 1;
        return calls === 1 ? HttpResponse.error() : undefined;
      }),
    );
    const { save, count } = await openStocktake();
    await count('6', 'qırılıb');
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() => expect(calls).toBe(1));
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const [one, two] = await posts.all();
    expect(one?.clientUuid).toBeTypeOf('string');
    expect(two?.clientUuid).toBe(one?.clientUuid);
    expect(topazSystem()).toBe(6_000);
  });

  // Gate BG5 G-10 (bw8h-materials-tara.md §15 F-10): the retry key belongs to the typed count, not to the open dialog;
  // a lost answer (500 after the write) re-reads «Sistemdə».
  test('F-10: after a lost answer «Sistemdə» is read again; a changed count is a new stocktake with a new key', async () => {
    const posts = bodiesOf('POST', /\/v1\/stocktakes$/);
    let calls = 0;
    server.use(
      http.post(`${v1}/stocktakes`, () => {
        calls += 1;
        if (calls > 1) return undefined;
        // The backend wrote 6,5 L, then the answer was lost.
        let left = 1_000;
        db.stockBatches = db.stockBatches.map((batch) => {
          if (batch.materialId !== 'mat-f1-topaz' || left === 0) return batch;
          const take = Math.min(left, batch.inStockMilli);
          left -= take;
          return { ...batch, inStockMilli: batch.inStockMilli - take };
        });
        return HttpResponse.json({ error: { code: 'INTERNAL', message: 'lost' } }, { status: 500 });
      }),
    );
    const { dialog, save, count, counted, user } = await openStocktake();
    await count('6,5', 'dağılıb');
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() => expect(calls).toBe(1));
    // «Sistemdə» follows the re-read stock (7,5 → 6,5 L).
    await waitFor(() =>
      expect(
        dialog.getByRole('group', { name: t('materials.stocktake.system') }),
      ).toHaveTextContent(/^6,5/),
    );
    await user.clear(counted);
    await user.type(counted, '6');
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const [one, two] = await posts.all();
    expect(two?.clientUuid).not.toBe(one?.clientUuid);
    expect(two?.lines).toMatchObject([{ countedMilli: 6_000, systemMilli: 6_500 }]);
    expect(topazSystem()).toBe(6_000);
  });

  // Closeout BG5 G-36: the backend wrote the count, the answer was lost, the re-read makes the same form «Uyğundur»;
  // sending it again unchanged keeps the key (count and reason as typed), so the backend answers the first stocktake.
  test('F-36: the unchanged form sent again after a written-but-lost answer keeps its key', async () => {
    const posts = bodiesOf('POST', /\/v1\/stocktakes$/);
    let calls = 0;
    server.use(
      http.post(`${v1}/stocktakes`, () => {
        calls += 1;
        if (calls > 1) return undefined;
        // The backend wrote 6,5 L (7,5 → 6,5), then the answer was lost.
        let left = 1_000;
        db.stockBatches = db.stockBatches.map((batch) => {
          if (batch.materialId !== 'mat-f1-topaz' || left === 0) return batch;
          const take = Math.min(left, batch.inStockMilli);
          left -= take;
          return { ...batch, inStockMilli: batch.inStockMilli - take };
        });
        return HttpResponse.json({ error: { code: 'INTERNAL', message: 'lost' } }, { status: 500 });
      }),
    );
    const { dialog, save, count } = await openStocktake();
    await count('6,5', 'dağılıb');
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() => expect(calls).toBe(1));
    await waitFor(() =>
      expect(
        dialog.getByRole('group', { name: t('materials.stocktake.system') }),
      ).toHaveTextContent(/^6,5/),
    );
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() => expect(calls).toBe(2));
    const [one, two] = await posts.all();
    expect(two?.clientUuid).toBe(one?.clientUuid);
  });

  test('H3-4: a 409 STALE_UPDATE keeps the dialog, re-reads and shows the new system figure', async () => {
    const { dialog, save, count } = await openStocktake();
    await count('7', 'səhv sayılıb');
    await waitFor(() => expect(save).toBeEnabled());
    db.stockBatches = db.stockBatches.map((batch) =>
      batch.id === 'bt-3' ? { ...batch, inStockMilli: batch.inStockMilli - 500 } : batch,
    );
    fireEvent.click(save);
    expect(await dialog.findByText(t('materials.stocktake.stale'))).toBeVisible();
    expect(await dialog.findByText('7 L')).toBeVisible();
  });

  test('H3-5: a 422 R-12 on a differing line shows the reason field error', async () => {
    refuse('/stocktakes', 422, {
      code: 'VALIDATION',
      rule: 'R-12',
      details: { materialId: 'mat-f1-topaz' },
    });
    const { dialog, save, count } = await openStocktake();
    await count('7', 'abc');
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    expect(await dialog.findByText(t('validation.reasonTooShort'))).toBeVisible();
  });

  test('H3-5: the mock refuses a differing line without a reason as 422 rule R-12', async () => {
    const answer = await post('sahib@shoomla.az', '/stocktakes', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      lines: [{ materialId: 'mat-f1-topaz', systemMilli: 7_500, countedMilli: 7_000 }],
    });
    expect(answer.status).toBe(422);
    expect(answer.error).toMatchObject({
      code: 'VALIDATION',
      rule: 'R-12',
      details: { materialId: 'mat-f1-topaz' },
    });
  });

  test('H3-6: the preview is still asked; its 404 shows «—», keeps the reason field and lets the save go', async () => {
    const previews = bodiesOf('POST', /\/v1\/stocktakes\/preview$/);
    server.use(
      http.post(`${v1}/stocktakes/preview`, () =>
        HttpResponse.json(
          { error: { code: 'NOT_FOUND', message: 'Cannot POST', requestId: 'r' } },
          { status: 404 },
        ),
      ),
    );
    const { dialog, save, count, reason } = await openStocktake();
    await count('6');
    expect(reason()).not.toBeNull();
    await waitFor(() => expect(previews.count()).toBeGreaterThan(0));
    await waitFor(() => expect(dialog.getByText('—')).toBeVisible());
    expect(dialog.queryByText(t('common.errors.notFound'))).toBeNull();
    const field = reason();
    if (!field) throw new Error('no reason field');
    fireEvent.change(field, { target: { value: 'dağılıb' } });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    expect(await screen.findByText(t('materials.stocktake.saved.SHORTAGE'))).toBeVisible();
    expect(topazSystem()).toBe(6_000);
  });

  test('H3-6: a preview still on its way does not hold the save', async () => {
    server.use(http.post(`${v1}/stocktakes/preview`, () => new Promise<never>(() => undefined)));
    const { save, count } = await openStocktake();
    await count('8', 'artıq çıxdı');
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    expect(await screen.findByText(t('materials.stocktake.saved.SURPLUS'))).toBeVisible();
  });

  test('H3-7: 423 LOCKED shows the period lock text', async () => {
    const lockDate = addDaysIso(todayIso(), -1);
    refuse('/stocktakes', 423, {
      code: 'LOCKED',
      rule: 'R-52',
      details: { farmId: 'f1', lockDate },
    });
    const { save, count } = await openStocktake();
    await count('7', 'səhv');
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    expect(
      await screen.findByText(
        t('common.errors.periodLocked', { farm: 'Quba Bağı', date: formatDate(lockDate) }),
      ),
    ).toBeVisible();
  });
});

// Gate BG5 G-34: the prototype keeps these modals open on Escape and an outside click (map `Materials Stock Dialogs
// Logic.md`; gate A/B runs P5, P2, X3); only «İmtina» / «Ləğv et» / × close them.
describe('G-34: Escape and an outside click keep the stock dialogs open', () => {
  const keepsOpen = async (user: ReturnType<typeof renderApp>['user'], name: string) => {
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name })).toBeVisible();
    const overlay = screen.getByRole('dialog', { name }).parentElement!;
    fireEvent.pointerDown(overlay);
    fireEvent.mouseDown(overlay);
    expect(screen.getByRole('dialog', { name })).toBeVisible();
  };

  test('stocktake', async () => {
    const { user } = await openStocktake();
    await keepsOpen(user, t('materials.stocktake.title', { name: 'Topaz 100 EC' }));
  });

  test('transfer', async () => {
    const { user } = await openRowDialog(
      t('materials.stock.transfer'),
      t('materials.transfer.title', { name: 'Topaz 100 EC' }),
    );
    await keepsOpen(user, t('materials.transfer.title', { name: 'Topaz 100 EC' }));
  });

  test('bulk price', async () => {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.materials);
    await findStock();
    await user.click(screen.getByRole('button', { name: t('materials.stock.bulkPriceButton') }));
    await screen.findByRole('dialog', { name: t('materials.bulkPrice.title') });
    await keepsOpen(user, t('materials.bulkPrice.title'));
  });
});

async function openTransfer() {
  const { user, dialog } = await openRowDialog(
    t('materials.stock.transfer'),
    t('materials.transfer.title', { name: 'Topaz 100 EC' }),
  );
  const quantity = dialog.getByLabelText(
    new RegExp(`^${escapeRegExp(t('materials.transfer.quantity', { unit: '' }).split(' (')[0]!)}`),
  );
  const submit = dialog.getByRole('button', { name: t('materials.transfer.submit') });
  const pick = async (label: string, option: string) => {
    await user.click(dialog.getByLabelText(new RegExp(`^${label}`)));
    await user.click(await dialog.findByRole('option', { name: option }));
  };
  const fill = async (qty: string) => {
    await user.type(quantity, qty);
    await pick(t('materials.transfer.requestedBy'), 'Vasif Məmmədov');
    await pick(t('materials.transfer.handedOverBy'), 'Elşən Quliyev');
  };
  return { user, dialog, submit, fill };
}
const notFound = (path: string) =>
  server.use(
    http.post(`${v1}${path}`, () =>
      HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Cannot POST', requestId: 'r' } },
        { status: 404 },
      ),
    ),
  );

describe('H3-8, H3-9: the stock transfer', () => {
  test('H3-8: the preview and the write still go to the pending routes; the mock moves the stock', async () => {
    const previews = bodiesOf('POST', /\/v1\/stock-transfers\/preview$/);
    const writes = bodiesOf('POST', /\/v1\/stock-transfers$/);
    const { submit, fill } = await openTransfer();
    await fill('5');
    await waitFor(() => expect(previews.count()).toBeGreaterThan(0));
    await waitFor(() => expect(submit).toBeEnabled());
    fireEvent.click(submit);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const [body] = await writes.all();
    expect(body).toMatchObject({
      fromFarmId: 'f1',
      toFarmId: 'f2',
      materialId: 'mat-f1-topaz',
      quantityMilli: 5_000,
    });
    expect(topazSystem()).toBe(2_500);
  });

  test('H3-9: a 404 preview leaves value and debt «—» and the save on; a 404 write says it is not on the backend', async () => {
    notFound('/stock-transfers/preview');
    notFound('/stock-transfers');
    const { dialog, submit, fill } = await openTransfer();
    await fill('5');
    await waitFor(() => expect(submit).toBeEnabled());
    await waitFor(() => expect(dialog.getAllByText('—').length).toBeGreaterThanOrEqual(2));
    expect(dialog.queryByText(t('common.errors.notFound'))).toBeNull();
    fireEvent.click(submit);
    expect(await screen.findByText(t('materials.transfer.errors.notOnBackend'))).toBeVisible();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(topazSystem()).toBe(7_500);
  });

  test('H3-9: a preview still on its way does not hold the save', async () => {
    server.use(
      http.post(`${v1}/stock-transfers/preview`, () => new Promise<never>(() => undefined)),
    );
    const { submit, fill } = await openTransfer();
    await fill('2');
    await waitFor(() => expect(submit).toBeEnabled());
  });
});

async function openImport() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.materials);
  await view.user.click(await screen.findByRole('button', { name: t('materials.import.label') }));
  const dialog = await screen.findByRole('dialog');
  const box = within(dialog).getByRole<HTMLTextAreaElement>('textbox');
  const paste = (text: string) => fireEvent.change(box, { target: { value: text } });
  return { ...view, dialog, paste };
}
/** The listed preview rows as «{line} {BADGE} {text}». */
const rows = (dialog: HTMLElement) =>
  within(within(dialog).getByRole('list', { name: t('importModal.previewLabel') }))
    .getAllByRole('listitem')
    .map((item) => [...item.children].map((cell) => cell.textContent).join(' '));
const saveButton = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: /^Yaz — / });
const counts = (dialog: HTMLElement, text: string) =>
  within(dialog).findByText(text, {}, { timeout: 6000 });
const countsText = (created: number, skipped: number, errors: number) =>
  t('importModal.counts', { new: created, unchanged: skipped, error: errors });

describe('H3-10 .. H3-16: the opening stock import', () => {
  test('H3-10: «Yoxla» posts farmId, csv, dryRun; the csv is the template with rounded numbers', async () => {
    const posts = bodiesOf('POST', /\/v1\/imports\/opening-stock$/);
    const { dialog, paste } = await openImport();
    paste(`${HEAD}\nParsinka (stolba);10;7;"köhnə; dəftər"\nAnker;3,5\nTros;1 000,0004;0,805`);
    await counts(dialog, countsText(3, 0, 0));
    const bodies = await posts.all();
    const body = bodies.at(-1)!;
    expect(keysOf(body)).toEqual(['csv', 'dryRun', 'farmId']);
    expect(body).toMatchObject({ farmId: 'f1', dryRun: true });
    expect(body.csv).toBe(
      [HEAD, 'Parsinka (stolba);10;7;"köhnə; dəftər"', 'Anker;3,5;;', 'Tros;1000;0,81;'].join('\n'),
    );
  });

  test('H3-11: the dry run answer lists a skipped line DƏYİŞİKSİZ and the rest YENİ; «Yaz — 2»', async () => {
    server.use(
      http.post(`${v1}/imports/opening-stock`, () =>
        ok({
          dryRun: true,
          created: 2,
          skipped: [{ line: 3, name: 'Anker', reason: 'EXISTS' }],
        }),
      ),
    );
    const { dialog, paste } = await openImport();
    paste(`${HEAD}\nParsinka (stolba);10;7\nAnker;3,5\nTros;2`);
    await counts(dialog, countsText(2, 1, 0));
    expect(rows(dialog)).toEqual([
      '2 YENİ Parsinka (stolba) · 10 · 7',
      '3 DƏYİŞİKSİZ Anker · 3.5',
      '4 YENİ Tros · 2',
    ]);
    await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
    expect(saveButton(dialog)).toHaveTextContent('Yaz — 2 qeyd');
  });

  test('H3-12: a material twice in the file is skipped «faylda təkrar», not an error', async () => {
    const { dialog, paste } = await openImport();
    paste(`${HEAD}\nAnker;2\nanker;2;0`);
    await counts(dialog, countsText(1, 1, 0));
    expect(rows(dialog)).toEqual([
      '2 YENİ Anker · 2',
      // FF-e-7: a skipped line is named by its matched catalogue material too (BR-82, owner Q591 c).
      `3 DƏYİŞİKSİZ Anker · 2 · 0 — ${t('materials.import.skip.REPEATED')}`,
    ]);
  });

  test('H3-13: a 422 IM-rows lists each broken line with the app text by column; no English; «Yaz» off', async () => {
    const { dialog, paste } = await openImport();
    paste(`${HEAD}\nYoxdur;5\nAnker;abc\nAnker;0\nTros;2;1.5.0\n;5\nAnker;2`);
    await counts(dialog, countsText(1, 0, 5));
    expect(rows(dialog)).toEqual([
      `2 XƏTA Yoxdur · 5 — ${t('materials.import.errors.UNKNOWN_MATERIAL', { value: 'Yoxdur' })}`,
      `3 XƏTA Anker · abc — ${t('materials.import.errors.QTY_NOT_NUMBER')}`,
      `4 XƏTA Anker · 0 — ${t('materials.import.errors.QTY_NOT_POSITIVE')}`,
      `5 XƏTA Tros · 2 · 1.5.0 — ${t('materials.import.errors.PRICE_NOT_NUMBER')}`,
      `6 XƏTA 5 — ${t('materials.import.errors.EMPTY_MATERIAL')}`,
      '7 YENİ Anker · 2',
    ]);
    expect(within(dialog).queryByText(/catalogue|quantity|manat/)).toBeNull();
    expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
    expect(saveButton(dialog)).toBeDisabled();
  });

  test('H3-13: the mock refuses broken rows with 422 IM-rows details.errors and a wrong header with IM-format', async () => {
    const rowsAnswer = await post('sahib@shoomla.az', '/imports/opening-stock', {
      farmId: 'f1',
      dryRun: true,
      csv: `${HEAD}\nYoxdur;5;;\nAnker;abc;;`,
    });
    expect(rowsAnswer.status).toBe(422);
    expect(rowsAnswer.error).toMatchObject({
      code: 'VALIDATION',
      rule: 'IM-rows',
      details: {
        errors: [
          { line: 2, column: 'Material', message: expect.any(String) as unknown },
          { line: 3, column: 'Miqdar', message: expect.any(String) as unknown },
        ],
      },
    });
    const format = await post('sahib@shoomla.az', '/imports/opening-stock', {
      farmId: 'f1',
      dryRun: true,
      csv: 'Ad;Miqdar\nAnker;2',
    });
    expect(format.status).toBe(422);
    expect(format.error).toMatchObject({ rule: 'IM-format', details: { errors: [{ line: 1 }] } });
    expect(
      (await post('baxis@shoomla.az', '/imports/opening-stock', { farmId: 'f1', csv: HEAD }))
        .status,
    ).toBe(403);
  });

  test('H3-14: today in the closed period makes every row XƏTA with the lock text', async () => {
    refuse('/imports/opening-stock', 423, {
      code: 'LOCKED',
      rule: 'R-52',
      details: { farmId: 'f1', lockDate: todayIso() },
    });
    const { dialog, paste } = await openImport();
    paste(`${HEAD}\nAnker;2\nYoxdur;abc`);
    await counts(dialog, countsText(0, 0, 2));
    expect(rows(dialog)).toEqual([
      `2 XƏTA Anker · 2 — ${t('materials.import.errors.LOCKED')}`,
      `3 XƏTA Yoxdur · abc — ${t('materials.import.errors.LOCKED')}`,
    ]);
    expect(saveButton(dialog)).toBeDisabled();
  });

  // Gate BG5 G-11 (bw8h-materials-tara.md §15 F-11): a write refused after a clean dry run (the data changed) lists the
  // lines it blamed, as the dry run does, and «Yaz» goes grey; a 423 marks every line with the lock text.
  const refuseWrite = (status: number, error: Record<string, unknown>) =>
    server.use(
      http.post(`${v1}/imports/opening-stock`, async ({ request }) => {
        const body = (await request.clone().json()) as { dryRun: boolean };
        if (body.dryRun) return undefined;
        return HttpResponse.json(
          { error: { message: 'refused', requestId: 'r', ...error } },
          { status },
        );
      }),
    );

  test('F-11: «Yaz» refused 422 IM-rows shows the blamed line XƏTA, «Yaz — 0 qeyd» grey, the refusal toast', async () => {
    refuseWrite(422, {
      code: 'VALIDATION',
      rule: 'IM-rows',
      details: { errors: [{ line: 3, column: 'Miqdar', message: 'quantity' }] },
    });
    const { dialog, paste, user } = await openImport();
    paste(`${HEAD}\nParsinka (stolba);10;7;\nAnker;9;1`);
    await counts(dialog, countsText(2, 0, 0));
    await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
    await user.click(saveButton(dialog));
    expect(await screen.findByText(t('materials.import.writeRefused'))).toBeVisible();
    await counts(dialog, countsText(1, 0, 1));
    expect(rows(dialog)).toContain(
      `3 XƏTA Anker · 9 · 1 — ${t('materials.import.errors.QTY_NOT_POSITIVE')}`,
    );
    expect(saveButton(dialog)).toBeDisabled();
    expect(screen.getByRole('dialog')).toBeVisible();
  });

  test('F-11: «Yaz» refused 423 marks every line with the lock text and names the locked farm', async () => {
    refuseWrite(423, {
      code: 'LOCKED',
      rule: 'R-52',
      details: { farmId: 'f1', lockDate: todayIso() },
    });
    const { dialog, paste, user } = await openImport();
    paste(`${HEAD}\nAnker;2`);
    await counts(dialog, countsText(1, 0, 0));
    await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
    await user.click(saveButton(dialog));
    await counts(dialog, countsText(0, 0, 1));
    expect(rows(dialog)).toEqual([`2 XƏTA Anker · 2 — ${t('materials.import.errors.LOCKED')}`]);
    expect(await screen.findByText(/Quba Bağı/)).toBeVisible();
    expect(saveButton(dialog)).toBeDisabled();
  });

  test('H3-15: «Yaz» sends the same body with dryRun false; the toast counts the answer; the stock re-reads', async () => {
    const posts = bodiesOf('POST', /\/v1\/imports\/opening-stock$/);
    const stockReads = recordRequests('GET', /\/v1\/materials\/stock$/);
    const { dialog, paste, user } = await openImport();
    paste(`${HEAD}\nParsinka (stolba);10;7;köhnə dəftər\nAnker;3,5\nAnker;3.5`);
    await counts(dialog, countsText(2, 1, 0));
    await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
    const readsBefore = stockReads.length;
    await user.click(saveButton(dialog));
    expect(
      await screen.findByText(t('materials.import.done', { created: 2, skipped: 1 })),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const bodies = await posts.all();
    const write = bodies.filter((body) => body.dryRun === false);
    expect(write).toHaveLength(1);
    expect(keysOf(write[0]!)).toEqual(['csv', 'dryRun', 'farmId']);
    expect(write[0]?.csv).toBe(bodies.find((body) => body.dryRun === true)?.csv);
    expect(
      db.stockBatches.filter((batch) => batch.source === 'IMPORT').map((batch) => batch.materialId),
    ).toEqual(['mat-f1-post', 'mat-f1-anchor']);
    await waitFor(() => expect(stockReads.length).toBeGreaterThan(readsBefore));
  });

  test('H3-16: «Bütün bağlar» has no «Sayım», «Transfer» or «İmport»', async () => {
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    renderApp(MODULE_PATHS.materials);
    await findStock();
    for (const name of [
      t('materials.stock.count'),
      t('materials.stock.transfer'),
      t('materials.import.label'),
    ]) {
      expect(screen.queryByRole('button', { name })).toBeNull();
    }
  });
});

describe('BW8h3 drift', () => {
  test('drift: #13 the old import route removed; #18 .. #20 pending (BR-57, BR-08); BW8h 19 → 15', () => {
    const find = (op: string) => contractDrift.find((entry) => entry.op === op);
    expect(find('POST /v1/imports/stock')).toBeUndefined();
    expect(find('POST /v1/stock-transfers')).toMatchObject({ slice: 'pending' });
    expect(find('POST /v1/stock-transfers')?.note).toContain('BR-57');
    expect(find('POST /v1/stock-transfers/preview')).toMatchObject({ slice: 'pending' });
    expect(find('POST /v1/stock-transfers/preview')?.note).toContain('BR-08');
    expect(find('POST /v1/stocktakes/preview')).toMatchObject({ slice: 'pending' });
    expect(find('POST /v1/stocktakes/preview')?.note).toContain('BR-08');
    expect(contractDrift.filter((entry) => entry.slice === 'BW8h').length).toBeLessThanOrEqual(15);
  });
});
