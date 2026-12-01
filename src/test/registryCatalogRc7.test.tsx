// S3 RC7 (inventory docs/inventory/drafts/registry-catalog-fincats-rc7.md): «Reyestr › Maliyyə kateqoriyaları». Built on
// the «Tövsiyəm» line of Q261 .. Q270 (all a) and the backend vault where it answers (3.10-registry.md:60 rights, :33
// system rows, :93 one name per orchard across the tips). Step 1: the backend (MSW) `/v1/fin-categories` and the
// pickers' `/v1/finance/categories`. BW8b3: `/v1/fin-categories` answers `FinCategoryResponseDTO` (base rows in English,
// read here by their az label, owner Q449 a; `type`, `locked`; `clientUuid` on a create, `farmId` on a PATCH).
import i18n from 'i18next';
import { createSessionBridge } from '@/features/auth';
import { financeApi } from '@/features/finance/api/financeApi';
import { finCategoryName } from '@/features/registry';
import { USERS } from '@/mocks/fixtures';
import { configureApiAuth } from '@/shared/api';
import { signInAs } from './renderApp';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';

const v1 = `${env.apiBaseUrl}/v1`;

type Row = {
  id: string;
  farmId: string;
  name: string;
  type: 'INCOME' | 'EXPENSE' | 'CAPEX' | 'CHANNEL';
  systemKey: string | null;
  locked: boolean;
  active: boolean;
  updatedAt: string;
};

const t = i18n.t.bind(i18n);
/** A row as the tab shows it: a base row by its az label (the backend stores the English name). */
const shown = (row: Row): Row => ({
  ...row,
  name: row.systemKey ? t(`registry.system.fincat.${row.systemKey}` as never) : row.name,
});

async function send(email: string, method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  const json = text ? (JSON.parse(text) as { data?: unknown; error?: { code: string } }) : {};
  return { status: response.status, data: json.data, error: json.error };
}
const owner = (method: string, path: string, body?: unknown) =>
  send('sahib@shoomla.az', method, path, body);
const list = async (farmId = 'f1') =>
  ((await owner('GET', `/fin-categories?farmId=${farmId}&limit=100`)).data as Row[]).map(shown);
const byName = async (name: string, farmId = 'f1') =>
  (await list(farmId)).find((row) => row.name === name)!;

/** The 16 base rows of the prototype (P:7130-7134), then Yanacaq (Q270 a: a base Xərc row the fuel flow writes). */
const BASE = [
  ['Məhsul satışı', 'INCOME'],
  ['Xidmət', 'INCOME'],
  ['Əməliyyat', 'EXPENSE'],
  ['Kommunal', 'EXPENSE'],
  ['Əmək', 'EXPENSE'],
  ['Təmir', 'EXPENSE'],
  ['Nəqliyyat', 'EXPENSE'],
  ['Qablaşdırma', 'EXPENSE'],
  ['Logistika', 'EXPENSE'],
  ['Material alışı', 'EXPENSE'],
  ['Quyu / su infrastrukturu', 'CAPEX'],
  ['Torpaq işləri (hamarlama, yol)', 'CAPEX'],
  ['Trellis quraşdırma — podratçı', 'CAPEX'],
  ['Bağ salınma işçiliyi — podratçı', 'CAPEX'],
  ['Texnika (traktor, çiləyici…)', 'CAPEX'],
  ['Tikili (anbar, hasar…)', 'CAPEX'],
  ['Yanacaq', 'EXPENSE'],
];

describe('step 1: the list (AN-239)', () => {
  test('T-3, T-4 (Q270 a, Q263 a; BW8b3: the backend lists its system rows as Xərc): Quba: 17 base rows in the prototype order, the two system rows, then the user rows; no Kanal', async () => {
    const rows = await list();
    expect(rows.map((row) => [row.name, row.type])).toEqual([
      ...BASE,
      ['Aylıq maaş', 'EXPENSE'],
      ['Alınmış məhsul (ticarət malı)', 'EXPENSE'],
      ['QA-Sığorta', 'EXPENSE'],
      ['dwawd', 'INCOME'],
    ]);
    expect(rows.slice(0, 19).every((row) => row.systemKey !== null)).toBe(true);
    expect(rows.slice(19).every((row) => row.systemKey === null)).toBe(true);
    expect(rows.every((row) => row.farmId === 'f1' && row.active)).toBe(true);
  });

  test('T-8 (Q262 a, vault :33; BW8b3: BE registry.constant.ts:57-60): Əmək, «Bağ salınma işçiliyi — podratçı» and «Aylıq maaş» are locked', async () => {
    const locked = (await list()).filter((row) => row.locked).map((row) => row.name);
    expect(locked).toEqual(['Əmək', 'Bağ salınma işçiliyi — podratçı', 'Aylıq maaş']);
  });

  test('T-12: «Bütün bağlar» merges by name + kind; a row is active while any orchard has it on', async () => {
    // BW8b3 B3-15: «Bütün bağlar» asks `farmId=all` (the operation requires `farmId`).
    const merged = ((await owner('GET', '/fin-categories?farmId=all&limit=100')).data as Row[]).map(
      shown,
    );
    expect(merged.filter((row) => row.name === 'Əmək')).toHaveLength(1);
    expect(merged.find((row) => row.name === 'QA-S Sığorta')?.active).toBe(false);
    expect(merged.some((row) => row.name === 'QA-Sığorta')).toBe(true);
  });

  test('a read role reads, Operator and Aqronom do not (vault :59)', async () => {
    expect((await send('baxis@shoomla.az', 'GET', '/fin-categories?farmId=f1')).status).toBe(200);
    expect((await send('muhasib@shoomla.az', 'GET', '/fin-categories?farmId=f1')).status).toBe(200);
    expect((await send('operator@shoomla.az', 'GET', '/fin-categories?farmId=f1')).status).toBe(
      403,
    );
    expect((await send('aqronom@shoomla.az', 'GET', '/fin-categories?farmId=f1')).status).toBe(403);
  });
});

describe('step 1: writes (AN-240 .. AN-242)', () => {
  test('M-5: create stamps the orchard, last in the list; the Accountant writes too (vault :60, Q268 a)', async () => {
    const created = await send('muhasib@shoomla.az', 'POST', '/fin-categories', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      type: 'CAPEX',
      name: '  QA-Hasar ',
    });
    expect(created.status).toBe(201);
    expect(created.data).toMatchObject({ farmId: 'f1', type: 'CAPEX', name: 'QA-Hasar' });
    expect((await list()).at(-1)?.name).toBe('QA-Hasar');
    expect((await list('f2')).some((row) => row.name === 'QA-Hasar')).toBe(false);
  });

  test('M-2: a name shorter than 2 after the trim is 422; Viewer / Operator are 403', async () => {
    expect(
      (
        await owner('POST', '/fin-categories', {
          clientUuid: crypto.randomUUID(),
          farmId: 'f1',
          type: 'EXPENSE',
          name: ' S ',
        })
      ).status,
    ).toBe(422);
    for (const email of ['baxis@shoomla.az', 'operator@shoomla.az']) {
      const answer = await send(email, 'POST', '/fin-categories', {
        clientUuid: crypto.randomUUID(),
        farmId: 'f1',
        type: 'EXPENSE',
        name: 'Rol testi',
      });
      expect(answer.status).toBe(403);
    }
  });

  test('M-3, M-4 (vault :93, Q264 a): a folded name of any tip of the orchard, on or off, is 422 3.10.5-unique with the row (RCV)', async () => {
    // BW8b3: the backend compares the stored names (a base row's English one; its az label is the app's check, Q498 a).
    for (const [name, type] of [
      ['labour', 'EXPENSE'],
      ['LABOUR', 'EXPENSE'],
      ['Labour', 'INCOME'],
      ['utilities', 'CAPEX'],
    ]) {
      const answer = await owner('POST', '/fin-categories', {
        clientUuid: crypto.randomUUID(),
        farmId: 'f1',
        type,
        name,
      });
      expect(answer.status).toBe(422);
      expect(answer.error?.code).toBe('VALIDATION');
    }
    const off = await owner('POST', '/fin-categories', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f2',
      type: 'EXPENSE',
      name: 'qa-s sığorta',
    });
    expect(off.status).toBe(422);
    expect((off as { error?: { details?: unknown } }).error).toMatchObject({
      details: { existing: { name: 'QA-S Sığorta', kind: 'EXPENSE', active: false } },
    });
  });

  test('M-9, M-10 (Q261 a), M-11 (Q264 a): rename a user row of any tip; base rows and duplicates refuse', async () => {
    const dwawd = await byName('dwawd');
    const renamed = await owner('PATCH', `/fin-categories/${dwawd.id}`, {
      farmId: 'f1',
      name: 'dwawd2',
      updatedAt: dwawd.updatedAt,
    });
    expect(renamed.status).toBe(200);
    expect((renamed.data as Row).name).toBe('dwawd2');
    const sigorta = await byName('QA-Sığorta');
    const dup = await owner('PATCH', `/fin-categories/${sigorta.id}`, {
      farmId: 'f1',
      name: 'DWAWD2',
      updatedAt: sigorta.updatedAt,
    });
    expect(dup.error?.code).toBe('VALIDATION');
    const base = await byName('Kommunal');
    const locked = await owner('PATCH', `/fin-categories/${base.id}`, {
      farmId: 'f1',
      name: 'Kommunal 2',
      updatedAt: base.updatedAt,
    });
    expect(locked.error?.code).toBe('VALIDATION');
    const stale = await owner('PATCH', `/fin-categories/${sigorta.id}`, {
      farmId: 'f1',
      name: 'QA-Sığorta 2',
      updatedAt: '2000-01-01T00:00:00.000Z',
    });
    expect(stale.error?.code).toBe('STALE_UPDATE');
  });

  test('T-9, T-8: the switch works on a base row, a status-locked row refuses it', async () => {
    const kommunal = await byName('Kommunal');
    const off = await owner('PATCH', `/fin-categories/${kommunal.id}`, {
      farmId: 'f1',
      active: false,
      updatedAt: kommunal.updatedAt,
    });
    expect((off.data as Row).active).toBe(false);
    const emek = await byName('Əmək');
    const refused = await owner('PATCH', `/fin-categories/${emek.id}`, {
      farmId: 'f1',
      active: false,
      updatedAt: emek.updatedAt,
    });
    expect(refused.error?.code).toBe('VALIDATION');
  });

  test('D-14: the pickers list the active rows of the kind, user rows too, the renamed base names', async () => {
    const kommunal = await byName('Kommunal');
    await owner('PATCH', `/fin-categories/${kommunal.id}`, {
      farmId: 'f1',
      active: false,
      updatedAt: kommunal.updatedAt,
    });
    // The finance pickers read `GET /v1/fin-categories?type&active=true` (BW8j3), a base row by its label.
    signInAs('sahib@shoomla.az');
    configureApiAuth(createSessionBridge(() => undefined));
    const picker = async (kind: 'EXPENSE' | 'CAPEX' | 'OTHER_INCOME') =>
      (await financeApi.categories(['f1'], kind)).map((row) => finCategoryName(row, t));
    expect(await picker('EXPENSE')).toEqual([
      'Əməliyyat',
      'Əmək',
      'Təmir',
      'Nəqliyyat',
      'Qablaşdırma',
      'Logistika',
      'Material alışı',
      'Yanacaq',
      'QA-Sığorta',
    ]);
    expect(await picker('CAPEX')).toContain('Tikili (anbar, hasar…)');
    expect(await picker('OTHER_INCOME')).toEqual(['Xidmət', 'dwawd']);
  });
});

describe('step 1: usage and delete (AN-243, Q269 a, Q282 a)', () => {
  test('X-2: usage counts the live records of the orchard; an unused row is 0', async () => {
    const emek = await byName('Əmək');
    const used = (await owner('GET', `/fin-categories/${emek.id}/usage`)).data as {
      recordCount: number;
      amount: number;
    };
    expect(used.recordCount).toBeGreaterThan(0);
    expect(used.amount).toBeGreaterThan(0);
    const sigorta = await byName('QA-Sığorta');
    expect((await owner('GET', `/fin-categories/${sigorta.id}/usage`)).data).toEqual({
      recordCount: 0,
      amount: 0,
    });
  });

  test('X-4, X-5: delete: the Manager 403, a base row 422 (RCV), an unused user row by the Accountant 200 (BW8b3: with the row)', async () => {
    const sigorta = await byName('QA-Sığorta');
    expect(
      (await send('menecer@shoomla.az', 'DELETE', `/fin-categories/${sigorta.id}?farmId=f1`))
        .status,
    ).toBe(403);
    const impact = (
      await send('muhasib@shoomla.az', 'GET', `/fin-categories/${sigorta.id}/delete-impact`)
    ).data;
    expect(impact).toEqual({ linkedCount: 0, blocked: false });
    const base = await byName('Kommunal');
    expect((await owner('DELETE', `/fin-categories/${base.id}?farmId=f1`)).status).toBe(422);
    expect(
      (await send('muhasib@shoomla.az', 'DELETE', `/fin-categories/${sigorta.id}?farmId=f1`))
        .status,
    ).toBe(200);
    expect((await list()).some((row) => row.name === 'QA-Sığorta')).toBe(false);
  });
});
