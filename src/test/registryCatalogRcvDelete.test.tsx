// RCV unit 1 (vault conformance, task_plan Step 3b): the delete rule B3 on every catalogue (OWNER-QERARLAR.md:482;
// Backend Handoff.md:410 «BÜTÜN kataloqlara şamil»): an open balance / stock blocks; a used row (records, zero balance)
// warns with the count and is soft-deleted (R-33: the list and the pickers lose it, the records keep its id and name); a
// row nothing uses is deleted freely. Owner Q222, Q230, Q274, Q276, Q278, Q282 «Tövsiyəm» b; a material blocks only on
// stock or a seedling in a live planting (3.07-materials.md:34). A soft-deleted row is never listed again; the records
// keep its name (owner Q450 a, AN-280), and `includeDeleted` is 422 (S3 BW2b).
import { db } from '@/mocks/db';
import { TASK_TYPES } from '@/mocks/fieldWork';
import { PRODUCTS, USERS } from '@/mocks/fixtures';
import { userVariety, VARIETIES } from '@/mocks/plantings';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';

const v1 = `${env.apiBaseUrl}/v1`;

type Answer = { status: number; data: unknown; error?: { code: string; rule?: string } };

async function send(email: string, method: string, path: string): Promise<Answer> {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  const text = await response.text();
  const json = text ? (JSON.parse(text) as Omit<Answer, 'status'>) : { data: null };
  return { status: response.status, data: json.data, error: json.error };
}
const owner = (method: string, path: string) => send('sahib@shoomla.az', method, path);
type Row = { id: string; name: string; active: boolean; categoryId?: string };
const names = async (email: string, path: string) =>
  ((await send(email, 'GET', path)).data as Row[]).map((row) => row.name);

describe('RCV-1 B3: a used row warns and is soft-deleted', () => {
  test('D-1 (Q222 b): a used product category: impact count, not blocked; products keep its name', async () => {
    const sirf = db.productCategories.find((item) => item.name === 'Sirf test ucun')!;
    const findiq = PRODUCTS.find((product) => product.id === 'prd-f1-findiq')!;
    findiq.categoryId = sirf.id;
    const impact = await owner('GET', `/product-categories/${sirf.id}/delete-impact`);
    expect(impact.data).toEqual({ linkedCount: 1, blocked: false });
    // BW8b2: a DELETE answers 200 with the row (openapi); categories per orchard (owner Q223 b); products hold the id.
    expect((await owner('DELETE', `/product-categories/${sirf.id}?farmId=f1`)).status).toBe(200);
    expect(await names('sahib@shoomla.az', '/product-categories?farmId=f1')).not.toContain(
      'Sirf test ucun',
    );
    const products = (await owner('GET', '/products?farmId=f1')).data as Row[];
    expect(products.find((row) => row.name === 'Fındıq')?.categoryId).toBe(sirf.id);
    // R-e: a soft-deleted name is free again.
    expect((await owner('DELETE', `/product-categories/${sirf.id}?farmId=f1`)).status).toBe(404);
  });

  test('D-2 (Q230 b, Q450 a): a used sort: impact count, soft delete, the planting keeps its id and name', async () => {
    const aport = userVariety('f1', 'prd-f1-alma', 'Aport');
    VARIETIES.push(aport);
    const seed = db.plantings.find((planting) => planting.varietyId === 'var-f1-gala')!;
    db.plantings.push({ ...seed, id: 'planting-aport', varietyId: aport.id, varietyName: 'Aport' });
    expect((await owner('GET', `/varieties/${aport.id}/delete-impact`)).data).toEqual({
      linkedCount: 1,
      blocked: false,
    });
    // BW8b3: 200 with the row as it was deleted (openapi).
    expect((await owner('DELETE', `/varieties/${aport.id}?farmId=f1`)).status).toBe(200);
    expect(await names('sahib@shoomla.az', '/varieties?farmId=f1')).not.toContain('Aport');
    expect((await owner('GET', '/varieties?farmId=f1&includeDeleted=true')).status).toBe(422);
    const plantings = (await owner('GET', '/plantings?farmId=f1')).data as {
      id: string;
      varietyId: string;
      varietyName: string;
    }[];
    expect(plantings.find((planting) => planting.id === 'planting-aport')).toMatchObject({
      varietyId: aport.id,
      varietyName: 'Aport',
    });
  });

  test('D-3 (Q274 b, Q450 a): a product kvartals use: impact count, soft delete, the kvartals keep its name', async () => {
    const gilas = PRODUCTS.find((product) => product.id === 'prd-f4-gilas')!;
    const impact = (await send('sezon@shoomla.az', 'GET', `/products/${gilas.id}/delete-impact`))
      .data as { linkedCount: number; blocked: boolean };
    expect(impact.blocked).toBe(false);
    expect(impact.linkedCount).toBeGreaterThan(0);
    expect(
      (await send('sezon@shoomla.az', 'DELETE', `/products/${gilas.id}?farmId=f4`)).status,
    ).toBe(200);
    expect(await names('sezon@shoomla.az', '/products?farmId=f4')).not.toContain('Gilas');
    expect(
      (await send('sezon@shoomla.az', 'GET', '/products?farmId=f4&includeDeleted=true')).status,
    ).toBe(422);
    const parcels = (await send('sezon@shoomla.az', 'GET', '/parcels?farmId=f4')).data as {
      productId: string;
      productName: string;
    }[];
    const kept = parcels.filter((parcel) => parcel.productId === gilas.id);
    expect(kept.length).toBeGreaterThan(0);
    for (const parcel of kept) expect(parcel.productName).toBe('Gilas');
  });

  test('D-4 (Q276 b, Q450 a): a task with work lines: impact count, soft delete, the lines keep its name', async () => {
    const net = TASK_TYPES.find((item) => item.farmId === 'f2' && item.name === 'Tor çəkmə')!;
    expect((await owner('GET', `/task-types/${net.id}/delete-impact`)).data).toEqual({
      linkedCount: 2,
      blocked: false,
    });
    // BW8b4: 200 with the row as it was deleted (openapi).
    expect((await owner('DELETE', `/task-types/${net.id}?farmId=f2`)).status).toBe(200);
    expect(await names('sahib@shoomla.az', '/task-types?farmId=f2')).not.toContain('Tor çəkmə');
    expect((await owner('GET', '/task-types?farmId=f2&includeDeleted=true')).status).toBe(422);
    const lines = db.workEntries.filter((entry) => entry.taskTypeId === net.id);
    expect(lines).toHaveLength(2);
    for (const line of lines) expect(line.taskName).toBe('Tor çəkmə');
  });

  test('D-5 (Q282 b): a finance category with records: impact count, soft delete, the record keeps its name', async () => {
    const event = db.financeEvents.find((item) => item.farmId === 'f1' && item.kind === 'EXPENSE')!;
    event.categoryId = 'fc-f1-u-qa-sigorta';
    expect((await owner('GET', '/fin-categories/fc-f1-u-qa-sigorta/delete-impact')).data).toEqual({
      linkedCount: 1,
      blocked: false,
    });
    // BW8b3: 200 with the row as it was deleted (openapi).
    expect((await owner('DELETE', '/fin-categories/fc-f1-u-qa-sigorta?farmId=f1')).status).toBe(
      200,
    );
    expect(await names('sahib@shoomla.az', '/fin-categories?farmId=f1')).not.toContain(
      'QA-Sığorta',
    );
    // The Məsrəf detail titles a manual expense by its category (expenseRows joins it by id).
    // The record's farm on the read (openapi `farmId` required, BW8j3).
    const row = (await owner('GET', `/finance/events/${event.id}?farmId=f1`)).data as {
      title: string;
    };
    expect(row.title).toBe('QA-Sığorta');
  });
});

describe('RCV-1 B3 on materials (3.07-materials.md:34)', () => {
  const zeroStock = (materialId: string) => {
    for (const batch of db.stockBatches.filter((item) => item.materialId === materialId)) {
      batch.inStockMilli = 0;
    }
    db.fieldMaterials = db.fieldMaterials.filter((item) => item.name !== 'Topaz 100 EC');
  };

  test('D-6: stock on hand blocks with the quantity; DELETE answers 422 3.7.5-stock', async () => {
    const impact = (await owner('GET', '/materials/catalog/mat-f1-topaz/delete-impact')).data as {
      blocked: boolean;
      stock: unknown;
    };
    expect(impact.blocked).toBe(true);
    expect(impact.stock).not.toBeNull();
    const refused = await owner('DELETE', '/materials/catalog/mat-f1-topaz?farmId=f1');
    expect(refused.status).toBe(422);
    expect(refused.error?.rule).toBe('3.7.5-stock');
  });

  test('D-7 (Q278 b): records without stock warn and soft-delete; the batch keeps the name', async () => {
    zeroStock('mat-f1-topaz');
    const impact = (await owner('GET', '/materials/catalog/mat-f1-topaz/delete-impact')).data as {
      linkedCount: number;
      blocked: boolean;
      stock: unknown;
    };
    expect(impact).toMatchObject({ blocked: false, stock: null });
    expect(impact.linkedCount).toBeGreaterThan(0);
    // BW8b5: 200 with the row as it was deleted (openapi).
    expect((await owner('DELETE', '/materials/catalog/mat-f1-topaz?farmId=f1')).status).toBe(200);
    expect(await names('sahib@shoomla.az', '/materials/catalog?farmId=f1')).not.toContain(
      'Topaz 100 EC',
    );
    expect(db.stockBatches.find((batch) => batch.materialId === 'mat-f1-topaz')?.materialName).toBe(
      'Topaz 100 EC',
    );
  });

  test('D-8: a seedling of a product with a live planting blocks without stock (seedling, no quantity)', async () => {
    zeroStock('mat-f1-seedling');
    // A NEW planting took Alma saplings out of the stock (the mock has no planting → batch link: product + mode).
    const seed = db.plantings.find((planting) => planting.varietyId === 'var-f1-gala')!;
    db.plantings.push({ ...seed, id: 'planting-new', mode: 'NEW' });
    const impact = (await owner('GET', '/materials/catalog/mat-f1-seedling/delete-impact'))
      .data as {
      blocked: boolean;
      stock: unknown;
    };
    expect(impact).toMatchObject({ blocked: true, stock: null });
    expect((await owner('DELETE', '/materials/catalog/mat-f1-seedling?farmId=f1')).status).toBe(
      422,
    );
  });
});
