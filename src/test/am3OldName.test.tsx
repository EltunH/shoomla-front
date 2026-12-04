// AM3 (docs/inventory/drafts/am3-old-name.md): audit F-7, a finance record keeps the names it was written with (the
// paper-book rule). The Məsrəf, Sərmayə and Gəlir lists show today's name and, when the record was written under
// another one, «qeyddə köhnə ad: …» (P:8199, P:8224, P:8228); the Kassa journal shows today's names only. The backend
// keeps no names as written: mock-only `formerNames` on the list rows (AN-381, BR-152).
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { db } from '@/mocks/db';
import { FINANCE_CATEGORIES } from '@/mocks/finance';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const oldText = (names: string) => t('finance.expenses.formerNames', { names });

async function send(method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === SAHIB)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: response.status, body: (await response.json()) as { data: unknown } };
}

const partyOf = (id: string) => db.parties.find((party) => party.id === id)!;
/** Renames a registry party through the mock route, as the registry form does. */
async function renameParty(id: string, name: string) {
  const party = partyOf(id);
  const answer = await send('PATCH', `/parties/${id}`, {
    farmId: party.farmId,
    updatedAt: party.updatedAt,
    name,
  });
  expect(answer.status).toBe(200);
}
async function renameCategory(id: string, name: string) {
  const category = FINANCE_CATEGORIES.find((row) => row.id === id)!;
  const answer = await send('PATCH', `/fin-categories/${id}`, {
    farmId: category.farmId,
    updatedAt: category.updatedAt,
    name,
  });
  expect(answer.status).toBe(200);
}

/** A copy of a seed record under its own id and number (the seed's MS-002 / SR-001 shape). */
function addRecord(docNo: string, changes: Partial<(typeof db.financeEvents)[number]>) {
  const base = db.financeEvents.find((item) => item.docNo === 'MS-001')!;
  db.financeEvents.push({
    ...base,
    id: `fe-am3-${docNo}`,
    docNo,
    note: null,
    assignedById: null,
    paidById: null,
    ...changes,
  });
}

type ListRow = { docNo: string; formerNames?: string[] };
async function listed(kind: string) {
  const answer = await send('GET', `/finance/events?farmId=f1&kind=${kind}&limit=100`);
  return answer.body.data as ListRow[];
}
const formerOf = (rows: ListRow[], docNo: string) =>
  rows.find((row) => row.docNo === docNo)?.formerNames;

/** The list row holding this number (the party cell «Tərəf · Sənəd», the Gəlir / Sərmayə number line). */
async function rowOf(docNo: string) {
  // A Sərmayə note repeats the number: the first match is the row's own number cell.
  const [cell] = await screen.findAllByText(new RegExp(`${docNo}$`));
  return cell!.closest('tr')!;
}

test('T1 B3-1 .. B3-4: expense, income and investment rows add the old name only when it differs', async () => {
  const supplier = partyOf('pty-s-03').name;
  const customer = partyOf('pty-c-02').name;
  addRecord('SR-950', { kind: 'CAPEX', categoryId: 'fc-f1-well-water', partyId: 'pty-s-03' });
  await renameParty('pty-s-03', `${supplier} (yeni ad)`);
  await renameParty('pty-c-02', `${customer} (yeni ad)`);

  signInAs(SAHIB);
  renderApp(`${MODULE_PATHS.finance}?tab=opex`);
  // B3-1: MS-002 was written under the supplier's old name; MS-004 (another supplier) was not renamed (B3-4).
  const written = await rowOf('MS-002');
  expect(within(written).getByText(`${supplier} (yeni ad) · MS-002`)).toBeInTheDocument();
  expect(written.textContent).toContain(oldText(supplier));
  expect((await rowOf('MS-004')).textContent).not.toContain(oldText(''));
  cleanup();

  // B3-3: the Sərmayə note ends with it.
  renderApp(`${MODULE_PATHS.finance}?tab=capex`);
  expect((await rowOf('SR-950')).textContent).toContain(oldText(supplier));
  expect((await rowOf('SR-001')).textContent).not.toContain(oldText(''));
  cleanup();

  // B3-2: the Gəlir lot line ends with it.
  renderApp(`${MODULE_PATHS.finance}?tab=income`);
  await waitFor(() =>
    expect(screen.getByText(new RegExp(`GS-002 · .* · ${oldText(customer)}$`))).toBeInTheDocument(),
  );
  expect(screen.getByText(new RegExp(`GS-001 · `)).textContent).not.toContain(oldText(''));
});

test('T2 B3-5, B3-6: several names joined; the cashbook stays as it is', async () => {
  const supplier = partyOf('pty-s-03').name;
  const category = FINANCE_CATEGORIES.find((row) => row.id === 'fc-f1-u-qa-sigorta')!.name;
  addRecord('MS-950', { categoryId: 'fc-f1-u-qa-sigorta', partyId: 'pty-s-03' });
  await renameParty('pty-s-03', `${supplier} (yeni ad)`);
  await renameCategory('fc-f1-u-qa-sigorta', `${category} (yeni)`);

  // Party first, then the category (P:8199, joined «, »).
  expect(formerOf(await listed('EXPENSE'), 'MS-950')).toEqual([supplier, category]);
  signInAs(SAHIB);
  renderApp(`${MODULE_PATHS.finance}?tab=opex`);
  expect((await rowOf('MS-950')).textContent).toContain(oldText(`${supplier}, ${category}`));
  cleanup();

  // B3-6: the Kassa journal carries today's names, no old-name text.
  renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await screen.findAllByText(/MS-001/);
  expect(document.body.textContent).not.toContain(oldText(''));
});

test('T3 B3-7: a mock registry rename leaves the old records their written names', async () => {
  const supplier = partyOf('pty-s-03').name;
  await renameParty('pty-s-03', `${supplier} (yeni ad)`);
  // A record written after the rename carries today's name.
  addRecord('MS-951', { partyId: 'pty-s-03' });
  let rows = await listed('EXPENSE');
  expect(formerOf(rows, 'MS-002')).toEqual([supplier]);
  expect(formerOf(rows, 'MS-951')).toEqual([]);
  expect(formerOf(rows, 'MS-004')).toEqual([]);

  // A second rename keeps the first written name; a rename back to it clears the text (AM3-8).
  await renameParty('pty-s-03', `${supplier} (üçüncü ad)`);
  rows = await listed('EXPENSE');
  expect(formerOf(rows, 'MS-002')).toEqual([supplier]);
  expect(formerOf(rows, 'MS-951')).toEqual([`${supplier} (yeni ad)`]);
  await renameParty('pty-s-03', supplier);
  rows = await listed('EXPENSE');
  expect(formerOf(rows, 'MS-002')).toEqual([]);
  expect(formerOf(rows, 'MS-951')).toEqual([`${supplier} (yeni ad)`]);
});
