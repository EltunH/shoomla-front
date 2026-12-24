import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { changeLine } from '@/features/audit';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { USERS } from '@/mocks/fixtures';
import { registeredWrites, WRITES } from '@/mocks/journal';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate, formatDateTime, formatMoney, formatNumber } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// The round 1 fixes of the LG group gate (docs/inventory/gates/lg-group.md): G-1 the change line and the audit file
// name what the detail names (owner Q681 a), G-2 the detail card's frame as P:449-461 with P:38-40 / P:57, G-4 the
// mock journal's actor is the writer and the built modules' writes add their row.

const t = i18n.getFixedT('az');
const v1 = `${env.apiBaseUrl}/v1`;
const UUID = '7f0c1e52-3a4b-4c5d-8e6f-112233445566';
const FARMS = [{ id: 'f1', name: 'Quba Bağı' }];
const FROM = '2026-01-01T00:00:00+04:00';

type Row = Parameters<typeof changeLine>[0];
const entry = (patch: Partial<Row>): Row => ({
  id: '00000000-0000-4000-8000-000000000001',
  occurredAt: '2026-12-01T08:00:00.000Z',
  actorKind: 'USER',
  actorId: null,
  actorName: 'Elçin Şəfa',
  actorRole: 'OWNER',
  farmId: null,
  sourceModule: 'finance',
  sourceEntityId: null,
  operation: 'fin_event_recorded',
  diff: [],
  reason: null,
  docNo: null,
  errorCode: null,
  rule: null,
  names: {},
  namesApproximate: false,
  ...patch,
});

const user = (email: string) => USERS.find((item) => item.email === email)!;
async function call(email: string, method: string, path: string, body?: unknown) {
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user(email).id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: response.status, body: (await response.json()) as { data: never } };
}
type JournalRow = {
  sourceModule: string;
  sourceEntityId: string | null;
  operation: string;
  actorName: string | null;
  actorRole: string | null;
  farmId: string | null;
};
const journal = async (email = 'sahib@shoomla.az') =>
  (await call(email, 'GET', `/audit?from=${encodeURIComponent(FROM)}&limit=100`)).body
    .data as JournalRow[];

describe('LG gate round 1 fixes', () => {
  test('R1-1 G-1: the change line names the field and the value as the detail does (Q681 a)', () => {
    const update = entry({
      docNo: 'ÖD-066',
      diff: [
        { field: 'amount', old: 185_000, new: 200_000 },
        { field: 'lastLoginAt', old: '2026-11-30T07:40:00.000Z', new: '2026-12-03T19:09:58.544Z' },
      ],
    });
    expect(changeLine(update, t, FARMS)).toBe(
      `ÖD-066 · Məbləğ: ${formatMoney(185_000)} → ${formatMoney(200_000)} · Son giriş: ${formatDateTime(
        '2026-11-30T07:40:00.000Z',
      )} → ${formatDateTime('2026-12-03T19:09:58.544Z')}`,
    );
    const created = entry({
      diff: [
        { field: 'rowSpacingCm', old: null, new: 400 },
        { field: 'farmId', old: null, new: 'f1' },
        { field: 'plantDate', old: null, new: '2026-10-27' },
        { field: 'productId', old: null, new: UUID },
      ],
    });
    expect(changeLine(created, t, FARMS)).toBe(
      `— → Cərgə arası: ${formatNumber(4)} m · Bağ: Quba Bağı · Əkin tarixi: ${formatDate('2026-10-27')} · Məhsul: ${UUID}`,
    );
  });

  test('R1-2 G-1: the export row reads «— → {file} ({n} sətir)» as P:14284', () => {
    const exported = entry({
      sourceModule: 'report',
      operation: 'audit_exported',
      diff: [
        { field: 'fileName', old: null, new: 'agri-audit-2026-12-03.csv' },
        { field: 'rowCount', old: null, new: 26 },
      ],
    });
    expect(changeLine(exported, t, FARMS)).toBe('— → agri-audit-2026-12-03.csv (26 sətir)');
  });

  test('R1-3 G-1: the table cell and the audit file carry the named line', async () => {
    const amount = entry({
      farmId: 'f1',
      diff: [{ field: 'amount', old: null, new: 185_000 }],
    });
    server.use(
      http.get(`${v1}/audit`, () =>
        HttpResponse.json({
          data: [amount],
          meta: { requestId: 'r', page: 1, limit: 50, total: 1, totalCapped: false },
        }),
      ),
    );
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    renderApp(MODULE_PATHS.audit);
    const table = within(await screen.findByRole('table'));
    const cells = within(table.getAllByRole('row')[1]!).getAllByRole('cell');
    expect(cells[4]).toHaveAttribute('title', `— → Məbləğ: ${formatMoney(185_000)}`);
    server.resetHandlers();

    const file = await call(
      'sahib@shoomla.az',
      'GET',
      `/exports?type=audit&from=${encodeURIComponent(FROM)}`,
    );
    const content = (file.body.data as { content: string }).content;
    // The seed's work plans: the day field named and written as a date, as the detail does.
    expect(content).toMatch(/İş növü: [^;]+ · Tarix: \d{2}\.\d{2}\.\d{4}/);
    expect(content).not.toMatch(/businessDate: |taskTypeId: |amount: \d/);
  });

  test('R1-4 G-4: a write takes the signed-in writer as its actor, not the Sahib', async () => {
    const created = await call('menecer@shoomla.az', 'POST', '/parties', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      type: 'SUPPLIER',
      name: 'R1 tədarükçü',
    });
    expect(created.status).toBe(201);
    const party = created.body.data as { id: string; updatedAt: string };
    const row = (await journal()).find((item) => item.sourceEntityId === party.id);
    expect(row).toMatchObject({
      operation: 'party_created',
      actorName: user('menecer@shoomla.az').name,
      actorRole: 'MANAGER',
    });
  });

  test('R1-5 G-4: an edit and a write of another built module add their row (backend module + operation)', async () => {
    const created = await call('menecer@shoomla.az', 'POST', '/parties', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      type: 'SUPPLIER',
      name: 'R1 redaktə',
    });
    const party = created.body.data as { id: string; updatedAt: string };
    const edited = await call('menecer@shoomla.az', 'PATCH', `/parties/${party.id}`, {
      farmId: 'f1',
      updatedAt: party.updatedAt,
      phone: '+994501112233',
    });
    expect(edited.status).toBe(200);
    const rows = await journal();
    expect(rows.find((item) => item.operation === 'party_updated')).toMatchObject({
      sourceModule: 'registry:parties',
      sourceEntityId: party.id,
      farmId: 'f1',
      actorName: user('menecer@shoomla.az').name,
    });
    const unit = await call('sahib@shoomla.az', 'POST', '/units', {
      clientUuid: crypto.randomUUID(),
      name: 'R1 vahid',
      shortName: 'r1',
    });
    expect(unit.status).toBe(201);
    expect((await journal()).find((item) => item.operation === 'unit_created')).toMatchObject({
      sourceModule: 'registry:units',
      farmId: null,
      actorName: user('sahib@shoomla.az').name,
    });
  });

  test('R1-7 G-2: the detail card has the prototype frame: sides 26 / 34, a line and 14 + 10 above the heads, no bottom gap', async () => {
    server.use(
      http.get(`${v1}/audit`, () =>
        HttpResponse.json({
          data: [entry({ diff: [{ field: 'amount', old: null, new: 100 }] })],
          meta: { requestId: 'r', page: 1, limit: 50, total: 1, totalCapped: false },
        }),
      ),
    );
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user: clicker } = renderApp(MODULE_PATHS.audit);
    const table = within(await screen.findByRole('table'));
    await clicker.click(table.getByRole('button', { name: 'Ətraflı bax' }));
    const card = await screen.findByRole('dialog', { name: 'Audit qeydinin təfsilatı' });
    expect(card).toHaveClass('px-[26px]', 'lg:px-[34px]');
    const body = within(card)
      .getByRole('heading', { name: 'Qeyd' })
      .closest('section')!.parentElement!;
    expect(body).toHaveClass('mt-2', 'border-t', 'border-hairline', 'pt-[10px]', '-mb-4');
  });

  test('R1-6 G-4: every write the journal maps is a registered mock route', () => {
    const missing = Object.keys(WRITES).filter((key) => !registeredWrites.has(key));
    expect(missing).toEqual([]);
  });
});
