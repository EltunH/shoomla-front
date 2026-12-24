import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';

// Closeout BG5 G-35, BG6 G-43 / G-44 (bw7-all-farms-finance.md A-43 / A-44, bw8h-materials-tara.md §15 F-35): the
// mock scope of an Owner over the whole organisation (an empty `farmIds`) is the orchards that user holds
// (`user.farms`), never the demo farms. bos@ holds only the empty Test Bağı (f3), teskilat@ Sezon Bağı and Böyük Bağ
// (f4 / f5).

type Answer = { data?: unknown; error?: { code: string } };
async function call(email: string, path: string, init: { method?: string; body?: unknown } = {}) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${env.apiBaseUrl}/v1${path}`, {
    method: init.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });
  return { status: response.status, body: (await response.json()) as Answer };
}

type Kpis = { plantedParcelCount: number; liveTrees: number; varietyCount: number };

describe('G-43: «Bütün bağlar» planting KPIs are the user’s own orchards', () => {
  test('bos@ (only the empty Test Bağı) gets zero KPIs, not the Sahib’s', async () => {
    const { status, body } = await call('bos@shoomla.az', '/plantings/kpis?farmId=all');
    expect(status).toBe(200);
    const kpis = body.data as Kpis;
    expect(kpis.plantedParcelCount).toBe(0);
    expect(kpis.liveTrees).toBe(0);
  });

  test('teskilat@ gets the KPIs of Sezon Bağı + Böyük Bağ, not the Sahib’s', async () => {
    const own = await call('teskilat@shoomla.az', '/plantings/kpis?farmId=all');
    const sahib = await call('sahib@shoomla.az', '/plantings/kpis?farmId=all');
    expect(own.status).toBe(200);
    expect(own.body.data).not.toEqual(sahib.body.data);
    const f4 = (await call('teskilat@shoomla.az', '/plantings/kpis?farmId=f4')).body.data as Kpis;
    const f5 = (await call('teskilat@shoomla.az', '/plantings/kpis?farmId=f5')).body.data as Kpis;
    expect((own.body.data as Kpis).liveTrees).toBe(f4.liveTrees + f5.liveTrees);
  });

  test('regression: sahib@ «Bütün bağlar» keeps Quba + Şamaxı', async () => {
    const all = (await call('sahib@shoomla.az', '/plantings/kpis?farmId=all')).body.data as Kpis;
    expect(all.plantedParcelCount).toBeGreaterThan(0);
  });
});

describe.each(['bos@shoomla.az', 'teskilat@shoomla.az'])(
  'G-44: %s is refused a farm it does not hold',
  (email) => {
    test('GET /plantings/kpis?farmId=f1 → 403 FORBIDDEN_SCOPE', async () => {
      const { status, body } = await call(email, '/plantings/kpis?farmId=f1');
      expect(status).toBe(403);
      expect(body.error!.code).toBe('FORBIDDEN_SCOPE');
    });

    test('GET /farm-settings?farmId=f1 → 403 FORBIDDEN_SCOPE', async () => {
      const { status, body } = await call(email, '/farm-settings?farmId=f1');
      expect(status).toBe(403);
      expect(body.error!.code).toBe('FORBIDDEN_SCOPE');
    });

    test('PATCH /farm-settings on f1 → 403 FORBIDDEN_SCOPE', async () => {
      const { status, body } = await call(email, '/farm-settings', {
        method: 'PATCH',
        body: { farmId: 'f1', updatedAt: '2026-09-24T08:00:00.000Z', normPct: 50 },
      });
      expect(status).toBe(403);
      expect(body.error!.code).toBe('FORBIDDEN_SCOPE');
    });

    test('GET /parcels/f1k4/field-records → no Quba page (404)', async () => {
      const { status } = await call(email, '/parcels/f1k4/field-records?page=1&limit=20');
      expect(status).toBe(404);
    });

    test('POST /stock-transfers/preview from f1 → 403 FORBIDDEN_SCOPE', async () => {
      const { status, body } = await call(email, '/stock-transfers/preview', {
        method: 'POST',
        body: {
          fromFarmId: 'f1',
          materialId: 'mat-f1-topaz',
          quantityMilli: 1000,
          businessDate: '2026-12-01',
        },
      });
      expect(status).toBe(403);
      expect(body.error!.code).toBe('FORBIDDEN_SCOPE');
    });
  },
);

test('G-44 regression: teskilat@ reads its own Sezon Bağı settings', async () => {
  const { status } = await call('teskilat@shoomla.az', '/farm-settings?farmId=f4');
  expect(status).toBe(200);
});

describe('G-35: tara names and open deposits on the user’s own orchards', () => {
  beforeEach(() => {
    db.taraTypes = [
      ...db.taraTypes,
      {
        id: 'tt-f4-g35',
        farmId: 'f4',
        name: 'G35 sezon yeşiyi',
        unit: 'ədəd',
        price: 200,
        note: '',
        lifeYears: 5,
        active: true,
      },
    ];
    db.taraMoves = [
      ...db.taraMoves,
      {
        id: 'TA-900',
        kind: 'gonder',
        typeId: 'tt-f4-g35',
        qtyMilli: 3000,
        date: '2026-11-20',
        from: 'f:f4',
        to: 'p:G35 Bazar',
        depozit: 500,
        note: '',
        who: 'Fidan Abbasova',
        createdAt: '2026-11-20T09:00:00',
      },
    ];
  });

  test('teskilat@ «Bütün bağlar» names the type’s orchard «Sezon Bağı»', async () => {
    const { status, body } = await call('teskilat@shoomla.az', '/tara-types?farmId=all');
    expect(status).toBe(200);
    const row = (body.data as { id: string; farmName?: string }[]).find(
      (item) => item.id === 'tt-f4-g35',
    );
    expect(row?.farmName).toBe('Sezon Bağı');
  });

  test('the qayıt preview shows the party’s open deposit on Sezon Bağı (5 ₼)', async () => {
    const { status, body } = await call('teskilat@shoomla.az', '/tara/receipts/preview', {
      method: 'POST',
      body: {
        farmId: 'f4',
        kind: 'qayit',
        typeId: 'tt-f4-g35',
        qtyMilli: 1000,
        from: 'p:party:G35 Bazar',
        to: 'f:f4',
        depositQepik: null,
      },
    });
    expect(status).toBe(200);
    expect((body.data as { openDeposit: number | null }).openDeposit).toBe(500);
  });
});
