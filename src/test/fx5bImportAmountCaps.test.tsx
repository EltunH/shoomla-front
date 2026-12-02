// Group FX5, slice FX5b (docs/inventory/drafts/fx5b-import-amount-caps.md, behaviour rows B-1 .. B-15): the import
// caps of the contract (api/openapi.json:53676 `csv` maxLength 102 400, «at most 20000 data rows (422 IM-format)»,
// :30862) are checked before the CSV dialogs send (owner Q654 a) and every size refusal after sending reads as the
// too-large or the row-cap text; the Günəmuzd rates hold the contract's 100 000 000 qəpik (:35566, :35580; owner Q655
// a); a late price refused 422 `3.0.9-2` (bx1-c:83) has its own text. The mock (MSW) holds each refusal (DoD 5).
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { apiError } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { ApiError } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { checkImportCaps, ImportCapError, importCapKey } from '@/shared/lib/importCaps';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 60_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const OWNER = 'sahib@shoomla.az';
const TOO_LARGE = 'Fayl çox böyükdür (100 KB-dan çox) — hissələrə bölüb ayrı-ayrı import edin';
const TOO_MANY_ROWS = 'Faylda 20 000-dən çox sətir var — hissələrə bölüb ayrı-ayrı import edin';
const dryRunText = (message: string) => `Yoxlama alınmadı: ${message}`;
const WORKERS_HEAD = 'Kateqoriya adı;Kişi ₼/gün;Qadın ₼/gün';

type Json = { error?: { code?: string; rule?: string; details?: unknown } };

async function send(method: string, path: string, body: unknown) {
  const user = USERS.find((item) => item.email === OWNER)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, ...((text ? JSON.parse(text) : {}) as Json) };
}

/** Every request of this method whose path matches, from now to the end of the test. */
function countRequests(method: string, path: RegExp) {
  const seen: string[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === method && path.test(new URL(request.url).pathname))
      seen.push(request.url);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}

async function openImport(path: string) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(OWNER);
  const view = renderApp(path);
  await view.user.click(await screen.findByRole('button', { name: 'İmport' }));
  const dialog = await screen.findByRole('dialog');
  const box = within(dialog).getByRole<HTMLTextAreaElement>('textbox');
  const paste = (text: string) => fireEvent.change(box, { target: { value: text } });
  const failure = (text: string) => within(dialog).findByText(text, {}, { timeout: 8000 });
  return { ...view, dialog, paste, failure };
}
const lines = (count: number, line: (index: number) => string) =>
  Array.from({ length: count }, (_, index) => line(index)).join('\n');

describe('the shared cap check (B-1 .. B-4, B-6 .. B-9)', () => {
  // The write's body (dryRun false: one byte more than the dry run's).
  const bodyOf = (csv: string) => ({ farmId: 'f1', csv, dryRun: false });
  const OVERHEAD = JSON.stringify(bodyOf('')).length;
  const capOf = (csv: string, rows: number) => {
    try {
      checkImportCaps(bodyOf(csv), rows);
      return null;
    } catch (error) {
      return error instanceof ImportCapError ? error.cap : 'other';
    }
  };
  const refusal = (init: Partial<ConstructorParameters<typeof ApiError>[0]>) =>
    new ApiError({ status: 422, code: 'VALIDATION', message: 'x', ...init });

  test('B-1 .. B-4: a JSON body of 100 KB (UTF-8 bytes) and 20 000 rows pass; one more is refused, the rows first', () => {
    expect(capOf('x'.repeat(102_400 - OVERHEAD), 1)).toBeNull();
    expect(capOf('x'.repeat(102_401 - OVERHEAD), 1)).toBe('size');
    // 102 400 characters: the body is over 100 KB (gate FX5 G-4), as is one more character.
    expect(capOf('x'.repeat(102_400), 1)).toBe('size');
    expect(capOf('x'.repeat(102_401), 1)).toBe('size');
    // Under 102 400 characters, over 100 KB: «ə» is 2 UTF-8 bytes, a line break 2 bytes JSON-escaped.
    expect(capOf('ə'.repeat(51_200), 1)).toBe('size');
    expect(capOf('a\n'.repeat(34_200), 1)).toBe('size');
    expect(capOf('ə'.repeat(Math.floor((102_400 - OVERHEAD) / 2)), 1)).toBeNull();
    expect(capOf('x', 20_000)).toBeNull();
    expect(capOf('x', 20_001)).toBe('rows');
    expect(capOf('x'.repeat(200_000), 20_001)).toBe('rows');
  });

  test('B-6 .. B-9: the answered size refusals read as the cap texts; a format line inside the cap does not', () => {
    expect(importCapKey(new ImportCapError('size'))).toBe('registry.importTooLarge');
    expect(importCapKey(new ImportCapError('rows'))).toBe('registry.importTooManyRows');
    expect(importCapKey(refusal({ status: 400, code: 'BAD_REQUEST' }))).toBe(
      'registry.importTooLarge',
    );
    expect(
      importCapKey(refusal({ details: [{ field: 'csv', constraints: ['csv must be shorter'] }] })),
    ).toBe('registry.importTooLarge');
    expect(
      importCapKey(refusal({ details: [{ field: 'farmId', constraints: ['x'] }] })),
    ).toBeNull();
    const format = (line: number) =>
      refusal({ rule: 'IM-format', details: { errors: [{ line, message: 'x' }] } });
    expect(importCapKey(format(20_002))).toBe('registry.importTooManyRows');
    expect(importCapKey(format(20_001))).toBeNull();
    expect(importCapKey(format(1))).toBeNull();
    expect(importCapKey(new Error('x'))).toBeNull();
  });
});

describe('the CSV dialogs before sending (FX5b-1, FX5b-2; Q654 a)', () => {
  test('B-2: a catalogue CSV over 102 400 characters shows the too-large text and sends nothing', async () => {
    const posts = countRequests('POST', /\/v1\/imports\/worker-categories$/);
    const { paste, failure } = await openImport(ROUTES.registryTab('workers'));
    paste(`${WORKERS_HEAD}\n${'x'.repeat(102_400)};5`);
    expect(await failure(dryRunText(TOO_LARGE))).toBeVisible();
    expect(posts).toHaveLength(0);
  });

  test('B-4, B-5: 20 001 rows show the row-cap text; 20 000 rows and blank rows are not over the row cap', async () => {
    const posts = countRequests('POST', /\/v1\/imports\/worker-categories$/);
    const { paste, failure } = await openImport(ROUTES.registryTab('workers'));
    paste(`${WORKERS_HEAD}\n${lines(20_001, (index) => `a${String(index)};5`)}`);
    expect(await failure(dryRunText(TOO_MANY_ROWS))).toBeVisible();
    // 20 000 filled rows and rows with no cell: over the size only (each template row is at least 6 characters).
    paste(
      `${WORKERS_HEAD}\n${lines(20_000, (index) => `a${String(index)};5`)}\n${lines(5, () => ';;')}`,
    );
    expect(await failure(dryRunText(TOO_LARGE))).toBeVisible();
    expect(posts).toHaveLength(0);
  });

  test('FX5b-2: the party import holds the row cap before sending', async () => {
    const posts = countRequests('POST', /\/v1\/imports\/parties$/);
    const { paste, failure } = await openImport(ROUTES.registryTab('customers'));
    paste(`Ad\n${lines(20_001, (index) => `a${String(index)}`)}`);
    expect(await failure(dryRunText(TOO_MANY_ROWS))).toBeVisible();
    expect(posts).toHaveLength(0);
  });

  // Gate FX5 G-4: about 55 000 characters, about 110 000 UTF-8 bytes of JSON body (2-byte «ə», escaped line breaks).
  const wide = (line: string) => lines(1_300, () => `${'ə'.repeat(40)}${line}`);
  test.each([
    ['parties', ROUTES.registryTab('customers'), `Ad\n${wide('')}`],
    ['worker-categories', ROUTES.registryTab('workers'), `${WORKERS_HEAD}\n${wide(';5')}`],
    ['opening-stock', MODULE_PATHS.materials, `Material;Miqdar\n${wide(';1')}`],
  ])(
    'B-1: /imports/%s: a CSV under 102 400 characters whose body is over 100 KB is stopped before sending',
    async (route, path, csv) => {
      expect(csv.length).toBeLessThan(102_400);
      expect(new TextEncoder().encode(JSON.stringify(csv)).length).toBeGreaterThan(102_400);
      const posts = countRequests('POST', new RegExp(`/v1/imports/${route}$`));
      const { paste, failure } = await openImport(path);
      paste(csv);
      expect(await failure(dryRunText(TOO_LARGE))).toBeVisible();
      expect(posts).toHaveLength(0);
    },
  );

  test('FX5b-1: the opening stock import holds the size cap before sending', async () => {
    const posts = countRequests('POST', /\/v1\/imports\/opening-stock$/);
    const { paste, failure } = await openImport(MODULE_PATHS.materials);
    paste(`Material;Miqdar\n${'x'.repeat(102_400)};1`);
    expect(await failure(dryRunText(TOO_LARGE))).toBeVisible();
    expect(posts).toHaveLength(0);
  });
});

describe('the answers after sending (FX5b-4, FX5b-7, FX5b-8, FX5b-9)', () => {
  const csvTooLong = () =>
    apiError(422, 'VALIDATION', 'Validation failed', {
      details: [
        { field: 'csv', constraints: ['csv must be shorter than or equal to 102400 characters'] },
      ],
    });
  const formatAt = (line: number) =>
    apiError(422, 'VALIDATION', 'x', {
      rule: 'IM-format',
      details: { errors: [{ line, message: 'x' }] },
    });

  test('FX5b-4, B-6: the party import maps 422 on `csv` to the too-large text', async () => {
    server.use(http.post(`${v1}/imports/parties`, csvTooLong));
    const { paste, failure } = await openImport(ROUTES.registryTab('customers'));
    paste('Ad\nYeni alıcı');
    expect(await failure(dryRunText(TOO_LARGE))).toBeVisible();
  });

  test('FX5b-7, B-6: a catalogue import maps 422 on `csv` to the too-large text', async () => {
    server.use(http.post(`${v1}/imports/worker-categories`, csvTooLong));
    const { paste, failure } = await openImport(ROUTES.registryTab('workers'));
    paste(`${WORKERS_HEAD}\nYeni usta;30`);
    expect(await failure(dryRunText(TOO_LARGE))).toBeVisible();
  });

  test('FX5b-9, B-8, B-9: IM-format naming line 20 002 is the row-cap text; line 1 stays «şablona uyğun deyil»', async () => {
    let line = 20_002;
    server.use(http.post(`${v1}/imports/worker-categories`, () => formatAt(line)));
    const { paste, failure } = await openImport(ROUTES.registryTab('workers'));
    paste(`${WORKERS_HEAD}\nYeni usta;30`);
    expect(await failure(dryRunText(TOO_MANY_ROWS))).toBeVisible();
    line = 1;
    paste(`${WORKERS_HEAD}\nYeni usta;31`);
    expect(await failure(dryRunText('Fayl şablona uyğun deyil — sətir 1'))).toBeVisible();
  });

  test('FX5b-9: the party and stock imports read the row cap the same way', async () => {
    server.use(
      http.post(`${v1}/imports/parties`, () => formatAt(20_002)),
      http.post(`${v1}/imports/opening-stock`, () => formatAt(20_002)),
    );
    const party = await openImport(ROUTES.registryTab('customers'));
    party.paste('Ad\nYeni alıcı');
    expect(await party.failure(dryRunText(TOO_MANY_ROWS))).toBeVisible();
    cleanup();
    const stock = await openImport(MODULE_PATHS.materials);
    stock.paste('Material;Miqdar\nKarbamid;1');
    expect(await stock.failure(dryRunText(TOO_MANY_ROWS))).toBeVisible();
  });

  test('FX5b-8, B-7: the journal import maps the 400 body cap to the too-large text', async () => {
    server.use(
      http.post(`${v1}/imports/work-entries`, () =>
        apiError(400, 'BAD_REQUEST', 'The request body is over the 100 KB limit'),
      ),
    );
    const { paste, failure } = await openImport(MODULE_PATHS.fieldWork);
    paste('Tarix;İş növü\n20.08.2026;Budama');
    expect(await failure(dryRunText(TOO_LARGE))).toBeVisible();
  });
});

describe('the mock holds the caps (FX5b-10, DoD 5)', () => {
  const HEADS: Record<string, string> = {
    materials: 'Ad;Vahid;Min qalıq;PHI (gün);Doza norması;Doza vahidi',
    'worker-categories': WORKERS_HEAD,
    varieties: 'Sort adı;Məhsul;Yetişmə;Saxlama',
    'task-types': 'Ad;Vahid;Norma (adambaşı/gün)',
  };

  test.each(Object.keys(HEADS))(
    '/imports/%s: a body over 100 KB 400 BAD_REQUEST (also under 102 400 characters); 20 001 rows 422 IM-format at line 20 002',
    async (route) => {
      // The body cap comes before the 422 on `csv` (gate FX5 G-4), as on /imports/parties.
      for (const csv of ['x'.repeat(102_401), `${HEADS[route]!}\n${'ə'.repeat(51_201)}`]) {
        const large = await send('POST', `/imports/${route}`, { farmId: 'f1', csv, dryRun: true });
        expect(large.status).toBe(400);
        expect(large.error).toMatchObject({ code: 'BAD_REQUEST' });
      }
      const many = await send('POST', `/imports/${route}`, {
        farmId: 'f1',
        csv: `${HEADS[route]!}\n${lines(20_001, () => 'x')}`,
        dryRun: true,
      });
      expect(many.status).toBe(422);
      expect(many.error).toMatchObject({
        rule: 'IM-format',
        details: { errors: [{ line: 20_002 }] },
      });
    },
  );

  test('/imports/parties: 20 001 rows 422 IM-format at line 20 002 (the 400 body cap comes before the csv cap)', async () => {
    const many = await send('POST', '/imports/parties', {
      farmId: 'f1',
      partyType: 'CUSTOMER',
      csv: `Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd\n${lines(20_001, () => 'x')}`,
      dryRun: true,
    });
    expect(many.status).toBe(422);
    expect(many.error).toMatchObject({
      rule: 'IM-format',
      details: { errors: [{ line: 20_002 }] },
    });
  });

  test('/imports/work-entries: a body over 100 KB is 400 BAD_REQUEST', async () => {
    const rows = Array.from({ length: 2_000 }, (_, index) => ({
      line: index + 2,
      date: '20.08.2026',
      task: 'Budama'.repeat(10),
    }));
    const answer = await send('POST', '/imports/work-entries', {
      farmId: 'f1',
      dryRun: true,
      rows,
    });
    expect(answer.status).toBe(400);
    expect(answer.error).toMatchObject({ code: 'BAD_REQUEST' });
  });
});

describe('the Günəmuzd rates (FX5b-12 .. FX5b-14; Q655 a)', () => {
  const MAX_HINT = 'Ən çox 1 000 000 ₼';

  async function openCreate() {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(OWNER);
    const { user } = renderApp(ROUTES.registryTab('workers'));
    await user.click(await screen.findByRole('button', { name: 'Yeni kateqoriya' }));
    const dialog = await screen.findByRole('dialog', { name: 'Yeni işçi kateqoriyası' });
    const field = (label: RegExp) => within(dialog).getByLabelText<HTMLInputElement>(label);
    return {
      user,
      dialog,
      name: field(/^Kateqoriya adı/),
      rate: field(/^Günəmuzd qiyməti — kişi/),
      rateFemale: field(/^Günəmuzd qiyməti — qadın/),
      save: () => within(dialog).getByRole('button', { name: t('common.actions.add') }),
    };
  }

  test('B-10 .. B-13: 1 000 000 saves; 1 000 000,01 and a women’s rate over it do not, with the hint', async () => {
    const { user, dialog, name, rate, rateFemale, save } = await openCreate();
    await user.type(name, 'Böyük usta');
    await user.type(rate, '1000000');
    expect(save()).toBeEnabled();
    expect(within(dialog).queryByText(MAX_HINT)).toBeNull();
    await user.type(rate, ',01');
    expect(save()).toBeDisabled();
    expect(within(dialog).getByText(MAX_HINT)).toBeVisible();
    expect(rate).toHaveAttribute('aria-invalid', 'true');
    await user.clear(rate);
    await user.type(rate, '35');
    expect(save()).toBeEnabled();
    await user.type(rateFemale, '1000001');
    expect(save()).toBeDisabled();
    expect(within(dialog).getByText(MAX_HINT)).toBeVisible();
    expect(rateFemale).toHaveAttribute('aria-invalid', 'true');
    // B-13: an optional «0» or «.» still saves the category without a women's rate (BG1b G-59).
    await user.clear(rateFemale);
    await user.type(rateFemale, '0');
    expect(save()).toBeEnabled();
    await user.clear(rateFemale);
    await user.type(rateFemale, '.');
    expect(save()).toBeEnabled();
    await user.clear(rate);
    expect(save()).toBeDisabled();
    expect(within(dialog).queryByText(MAX_HINT)).toBeNull();
  });

  test('FX5b-14: the mock refuses a rate over 100 000 000 qəpik on create and edit (422 VALIDATION on the field)', async () => {
    const create = (rate: number, rateFemale: number | null) =>
      send('POST', '/worker-categories', {
        clientUuid: crypto.randomUUID(),
        farmId: 'f1',
        name: `Cap ${String(rate)} ${String(rateFemale)}`,
        payType: 'DAILY',
        rate,
        rateFemale,
      });
    const over = await create(100_000_001, null);
    expect(over.status).toBe(422);
    expect(over.error).toMatchObject({ code: 'VALIDATION', details: { field: 'rate' } });
    const overFemale = await create(3_500, 100_000_001);
    expect(overFemale.status).toBe(422);
    expect(overFemale.error).toMatchObject({ details: { field: 'rateFemale' } });
    const atCap = await create(100_000_000, 100_000_000);
    expect(atCap.status).toBe(201);
    const row = (atCap as unknown as { data: { id: string; updatedAt: string } }).data;
    const patch = await send('PATCH', `/worker-categories/${row.id}`, {
      farmId: 'f1',
      updatedAt: row.updatedAt,
      rateFemale: 100_000_001,
    });
    expect(patch.status).toBe(422);
    expect(patch.error).toMatchObject({ details: { field: 'rateFemale' } });
  });
});

describe('the late price (FX5b-17; Q655 a)', () => {
  test('B-15: 422 `3.0.9-2` shows its own text and keeps the dialog open; the mock refuses a line over the cap', async () => {
    const batch = db.stockBatches.find((row) => row.id === 'bt-4')!;
    // A price whose line (quantity × price) passes 100 000 000 000 qəpik.
    const manat = Math.ceil(100_000_000_000 / (batch.inStockMilli / 1000) / 100) + 1;
    const direct = await send('POST', '/price-overrides', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      items: [{ batchId: 'bt-4', unitPrice: manat * 100 }],
    });
    expect(direct.status).toBe(422);
    expect(direct.error).toMatchObject({ rule: '3.0.9-2' });

    signInAs(OWNER);
    const { user } = renderApp(MODULE_PATHS.materials);
    await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
    await user.click(screen.getByRole('button', { name: t('materials.stock.bulkPriceButton') }));
    const dialog = within(
      await screen.findByRole('dialog', { name: t('materials.bulkPrice.title') }),
    );
    await dialog.findAllByRole('listitem');
    await user.type(
      dialog.getByLabelText(
        t('materials.bulkPrice.priceOf', { name: 'Karbamid', docNo: 'MA-003' }),
      ),
      String(manat),
    );
    await user.click(dialog.getByRole('button', { name: t('materials.bulkPrice.save') }));
    expect(
      await screen.findByText('Bu qiymət sistemin saxlaya biləcəyindən böyükdür'),
    ).toBeVisible();
    await waitFor(() =>
      expect(screen.getByRole('dialog', { name: t('materials.bulkPrice.title') })).toBeVisible(),
    );
    expect(db.stockBatches.find((row) => row.id === 'bt-4')?.unpriced).toBe(true);
  });
});
