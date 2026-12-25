// Live run of slice C2 (tara) through the UI against the local real backend, re-runnable: every run makes its own
// records (tag). After each write the value is read back from the API. Exit 1 on a failed check, a CONTRACT or page error,
// or an API answer >= 400 that the step did not expect. Needs `SHOOMLA_TRACK=c node scripts/parity/backend/seed-users.mjs` once.
// Usage: node scripts/parity/backend/live-c2.mjs [appUrl]
import { randomUUID as uuid } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5193';
const API = process.env.SHOOMLA_API ?? 'http://localhost:5000';
const TAG = Date.now().toString(36).slice(-5);
const az = JSON.parse(readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'));
const plain = (s) => (s ?? '').replace(/[\u00a0\u202f]/g, ' ');
const rx = (s) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);

let failed = 0;
const check = (name, ok, got) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'pass' : 'FAIL'}  ${name}${ok ? '' : `  got: ${JSON.stringify(got)}`}`);
};
const same = (name, got, want) => check(name, JSON.stringify(got) === JSON.stringify(want), got);

// ---- API ----
async function login(email) {
  for (;;) {
    const r = await fetch(`${API}/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5180' },
      body: JSON.stringify({ email, password: 'demo1234' }),
    });
    if (r.status !== 429) return (await r.json()).data.accessToken;
    await new Promise((done) => setTimeout(done, Number(r.headers.get('Retry-After') ?? 60) * 1000));
  }
}
const owner = await login('sahib.c@shoomla.az');
async function api(method, path, body, token = owner) {
  const r = await fetch(`${API}/v1${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const j = await r.json().catch(() => null);
  return { status: r.status, data: j?.data, meta: j?.meta, error: j?.error };
}
async function must(method, path, body, token) {
  const r = await api(method, path, body, token);
  if (r.status >= 400) throw new Error(`${method} ${path} -> ${r.status} ${JSON.stringify(r.error)}`);
  return r.data;
}
const day = (shift = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + shift);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const farms = await must('GET', '/farms?limit=100');
const F = farms.find((f) => f.name === 'Demo Bağı');
const G = farms.find((f) => f.name === 'Demo Bağı 2');
const piece = (await must('GET', '/units?limit=100')).find((u) => ['pcs', 'ədəd', 'əd'].includes(u.shortName)) ?? (await must('GET', '/units?limit=100'))[0];
const typeApi = (farmId, name, extra = {}) => must('POST', '/tara-types', { clientUuid: uuid(), farmId, name, unitId: piece.id, price: 300, lifeYears: 5, ...extra });
const BOX = `C2 Yeşik ${TAG}`;
// The same name in another unit: a transfer between them is refused.
const MIX = `C2 Vahid ${TAG}`;
await typeApi(F.id, MIX, { openingMilli: 5_000 });
await typeApi(G.id, MIX, { unitId: (await must('GET', '/units?limit=100')).find((u) => u.id !== piece.id).id });
const off = await typeApi(F.id, `C2 Silinən ${TAG}`);
const A = await must('POST', '/employees', { clientUuid: uuid(), farmId: F.id, name: `C2 İşçi ${TAG}`, gender: 'MALE', salary: 50_000 });
const S = await must('POST', '/parties', { clientUuid: uuid(), farmId: F.id, name: `C2 Satıcı ${TAG}`, type: 'SUPPLIER' });
const K = await must('POST', '/parties', { clientUuid: uuid(), farmId: F.id, name: `C2 Alıcı ${TAG}`, type: 'CUSTOMER' });
const user = (await must('GET', `/users/cash-persons?farmId=${F.id}&direction=OUT`))[0];
await must('POST', '/cash-operations', { clientUuid: uuid(), farmId: F.id, op: 'CASH_IN', businessDate: day(), amount: 100_000, receivedById: user.id, note: `C2 ${TAG}` });
const kassa = async () => (await must('GET', '/accounts/cash')).find((x) => x.farmId === F.id).balance;
const typeOf = async (farmId, name) => (await must('GET', `/tara-types?farmId=${farmId}&limit=100`)).find((x) => x.name === name);
const inFarm = async (farmId = F.id) => (await typeOf(farmId, BOX)).inFarmMilli;
const movesOf = async (typeId, farmId = F.id) => must('GET', `/tara-moves?farmId=${farmId}&typeId=${typeId}&limit=100`);
const last = async (typeId, farmId) => (await movesOf(typeId, farmId))[0];
const pad = (n) => n * 1_000;

// ---- browser ----
const browser = await chromium.launch();
let expected = [];
let step = '';
try {
async function session(email, farmId, language = 'az') {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: language });
  const page = await context.newPage();
  pages.push(page);
  page.setDefaultTimeout(12_000);
  page.on('response', async (res) => {
    if (!res.url().startsWith(`${APP}/v1/`) || res.status() < 400) return;
    const path = res.url().slice(APP.length + 3).split('?')[0];
    if (expected.some(([status, part]) => res.status() === status && path.includes(part))) return;
    if (path === '/auth/refresh') return;
    const body = await res.json().catch(() => null);
    check(`${step}: unexpected ${res.request().method()} ${path} ${res.status()}`, false, body?.error);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error' && msg.text().includes('does not match the contract'))
      check(`${step}: CONTRACT`, false, msg.text().slice(0, 400));
  });
  page.on('pageerror', (e) => check(`${step}: page error`, false, String(e).slice(0, 300)));
  await page.addInitScript(
    ([farm, lang]) => {
      if (!sessionStorage.getItem('c2')) {
        localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: farm }, version: 1 }));
        sessionStorage.setItem('c2', '1');
        localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: lang }, version: 1 }));
      }
    },
    [farmId, language],
  );
  await page.goto(`${APP}/login`);
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill('demo1234');
  await page.locator('button[type=submit]').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 60_000 });
  const go = async (path) => {
    await page.evaluate((to) => {
      window.history.pushState({}, '', to);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);
  };
  const farm = async (id) => {
    await page.evaluate((selection) => {
      localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection }, version: 1 }));
    }, id);
    await page.reload();
  };
  const dialog = page.getByRole('dialog').last();
  const pick = async (label, text) => {
    const box = dialog.getByRole('combobox', { name: rx(label) });
    await box.click();
    await box.fill(text);
    await dialog.getByRole('option', { name: rx(text) }).first().click();
  };
  const fill = (label, text) => dialog.getByLabel(rx(label)).fill(text);
  const button = (name) => dialog.getByRole('button', { name, exact: true });
  const see = async (name, text) => {
    const ok = await page.getByText(text).first().waitFor({ timeout: 12_000 }).then(() => true, () => false);
    check(name, ok, ok ? null : plain(await page.locator('body').innerText()).slice(-500));
  };
  return { page, context, go, farm, dialog, pick, fill, button, see };
}
const closed = (ui) => ui.dialog.waitFor({ state: 'hidden', timeout: 15_000 }).catch(() => check(`${step}: dialog closed`, false));
const pages = [];
const run = async (name, body) => {
  step = name;
  expected = [];
  try {
    await body();
  } catch (error) {
    const open = pages.findLast((page) => !page.isClosed());
    if (process.env.SHOOMLA_SHOTS && open)
      await open.screenshot({ path: `${process.env.SHOOMLA_SHOTS}/${name.replace(/\W+/g, '-')}.png` });
    check(`${name}: step`, false, String(error).split('\n').slice(0, 4).join(' '));
  }
};

const m = az.materials.tara;
const mv = m.move;
const tf = m.typeForm;
const O = await session('sahib.c@shoomla.az', F.id);
/** The Tara tab, read afresh. */
const tara = async (ui) => {
  await ui.page.getByRole('link', { name: az.shell.nav.materials }).first().waitFor({ timeout: 30_000 });
  await ui.go('/');
  await ui.go('/materials');
  await ui.page.getByRole('button', { name: 'Tara', exact: true }).click();
  await ui.page.getByRole('heading', { name: m.blocks.journal.title }).waitFor({ timeout: 30_000 });
};
const receipt = async (ui, kind, qty, type = BOX) => {
  await tara(ui);
  await ui.page.getByRole('button', { name: m.newReceipt }).click();
  await ui.dialog.getByTestId('tara-balance').waitFor();
  await ui.dialog.getByLabel(rx(mv.kind)).selectOption(kind);
  await chooseType(ui, type);
  await ui.dialog.getByRole('spinbutton', { name: /^Say/ }).fill(qty);
};
const chooseType = async (ui, name) => {
  const select = ui.dialog.getByLabel(rx(m.count.type));
  const option = select.locator('option', { hasText: name }).first();
  await option.waitFor({ state: 'attached' });
  await select.selectOption(await option.getAttribute('value'));
};
/** «Haradan» / «Hara»: `Hara` alone would also match «Haradan». */
const place = async (ui, label, text) => {
  const box = ui.dialog.getByRole('combobox', { name: label });
  await box.click();
  await box.fill(text);
  await ui.dialog.getByRole('option', { name: rx(text) }).first().click();
};
const FROM = /^Haradan/;
const TO = /^Hara(?!dan)/;
const note = (ui, label, text) => ui.dialog.getByRole('textbox', { name: rx(label) }).fill(text);
const submit = (ui) => ui.button(mv.submit).click();

await run('new type with a new unit', async () => {
  await tara(O);
  await O.page.getByRole('button', { name: m.newType, exact: true }).click();
  await O.dialog.getByRole('textbox', { name: /^Ad/ }).fill(BOX);
  await O.dialog.getByLabel(rx(tf.unit)).selectOption({ label: tf.unitNew });
  await O.dialog.getByPlaceholder(tf.unitNewPlaceholder).fill(`c2${TAG}`);
  await O.dialog.getByRole('spinbutton', { name: rx(tf.price) }).fill('3');
  await O.dialog.getByRole('spinbutton', { name: rx(tf.init) }).fill('40');
  await O.button(tf.save).click();
  await closed(O);
  const row = await typeOf(F.id, BOX);
  same('type stored', [row.price, row.inFarmMilli, row.lifeYears], [300, pad(40), 5]);
  const units = await must('GET', '/units?limit=100');
  same('its unit was written with it', units.find((u) => u.id === row.unitId)?.name, `c2${TAG}`);
});
const box = await typeOf(F.id, BOX);
const boxG = await typeApi(G.id, BOX, { unitId: box.unitId, openingMilli: 7_000 });
await run('type edit', async () => {
  await tara(O);
  await O.page.getByRole('button', { name: `${m.types.edit} · ${BOX}` }).click();
  await O.dialog.getByRole('textbox', { name: tf.note }).fill(`q ${TAG}`);
  await O.button(tf.save).click();
  await closed(O);
  const row = await typeOf(F.id, BOX);
  same('note stored, price kept', [row.note, row.price], [`q ${TAG}`, 300]);
});
await run('type delete', async () => {
  await tara(O);
  await O.page.getByRole('button', { name: `${m.types.delete} · ${off.name}` }).click();
  await O.dialog.getByRole('textbox').fill(`səhv ${TAG}`);
  await O.button(m.types.deleteConfirm).click();
  await closed(O);
  same('deleted', await typeOf(F.id, off.name), undefined);
});
let bought;
await run('purchase in cash', async () => {
  const before = await kassa();
  await receipt(O, 'alis', '10');
  const supplier = O.dialog.getByRole('combobox', { name: rx(m.money.supplier) });
  await supplier.click();
  await supplier.fill(K.name);
  same('a customer is not offered', await O.dialog.getByRole('option', { name: rx(K.name) }).count(), 0);
  await place(O, rx(m.money.supplier), S.name);
  await place(O, rx(m.money.assignedBy), A.name);
  await place(O, rx(m.money.paidBy), user.name);
  await submit(O);
  await closed(O);
  bought = await last(box.id);
  same('stored', [bought.kind, bought.quantityMilli, bought.partyId], ['PURCHASE', pad(10), S.id]);
  same('stock and kassa', [await inFarm(), before - (await kassa())], [pad(50), 3_000]);
});
await run('refused: a day before the last move', async () => {
  expected = [[422, '/tara-moves/ships']];
  await receipt(O, 'gonder', '1');
  await place(O, TO, K.name);
  await O.dialog.getByLabel(rx(mv.date)).fill(day(-1));
  await submit(O);
  await O.see('backdate text', mv.errors.backdate);
  same('nothing moved', await inFarm(), pad(50));
  await O.dialog.getByLabel(rx(mv.date)).fill(day(1));
  await submit(O);
  await O.see('future day text', mv.errors.futureDate);
  await O.page.reload();
});
await run('ship with a deposit', async () => {
  const before = await kassa();
  await receipt(O, 'gonder', '8');
  await place(O, TO, K.name);
  await O.dialog.getByRole('textbox', { name: /^Depozit/ }).fill('20');
  await place(O, rx(mv.depositReceiver), user.name);
  await submit(O);
  await closed(O);
  same('ship', [(await last(box.id)).depositQepik, await inFarm(), (await kassa()) - before], [2_000, pad(42), 2_000]);
});
await run('return with a payback', async () => {
  const before = await kassa();
  await receipt(O, 'qayit', '3');
  await place(O, FROM, K.name);
  const deposit = O.dialog.getByRole('textbox', { name: /^Depozit/ });
  await deposit.fill('500');
  await O.see('over the open deposit: text', /açıq depozit cəmi 20/);
  await deposit.fill('5');
  await place(O, rx(mv.depositPayer), user.name);
  await submit(O);
  await closed(O);
  same('return', [await inFarm(), before - (await kassa())], [pad(45), 500]);
});
await run('sale, loss and left', async () => {
  await receipt(O, 'satis', '2');
  await place(O, TO, K.name);
  await submit(O);
  await closed(O);
  same('sale', [(await last(box.id)).kind, await inFarm()], ['SALE', pad(43)]);
  await receipt(O, 'itki', '1');
  await place(O, FROM, F.name);
  await note(O, mv.lossNote, `sındı ${TAG}`);
  await submit(O);
  await closed(O);
  same('loss', [(await last(box.id)).kind, await inFarm()], ['LOSS', pad(42)]);
  await receipt(O, 'qaldi', '1');
  await place(O, FROM, K.name);
  await O.dialog.getByRole('switch').click();
  await submit(O);
  await closed(O);
  const row = await typeOf(F.id, BOX);
  same('left with the customer', [row.inFarmMilli, row.outMilli], [pad(42), pad(4)]);
});
await run('refused transfer: the other farm’s type has another unit', async () => {
  expected = [[422, '/tara-moves/transfers']];
  await receipt(O, 'kocur', '1', MIX);
  await place(O, TO, G.name);
  await submit(O);
  await O.see('its text', mv.errors.otherUnit);
  same('nothing moved', (await typeOf(F.id, MIX)).inFarmMilli, 5_000);
  await O.page.reload();
});
await run('transfer to another farm', async () => {
  await receipt(O, 'kocur', '6');
  await place(O, TO, G.name);
  await submit(O);
  await closed(O);
  same('both farms', [await inFarm(), await inFarm(G.id)], [pad(36), pad(13)]);
});
await run('a transfer out of another farm takes its type', async () => {
  await receipt(O, 'kocur', '1');
  await place(O, FROM, G.name);
  const select = O.dialog.getByLabel(rx(m.count.type));
  const ok = await O.page.waitForFunction(([el, id]) => el.value === id, [await select.elementHandle(), boxG.id], { timeout: 12_000 }).then(() => true, () => false);
  check('the other farm’s same-name type', ok, await select.inputValue());
  await place(O, TO, F.name);
  await submit(O);
  await closed(O);
  same('both farms', [await inFarm(), await inFarm(G.id)], [pad(37), pad(12)]);
});
await run('count here and in another farm', async () => {
  const count = async (total, farm) => {
    await tara(O);
    await O.page.getByRole('button', { name: m.count.button, exact: true }).click();
    await O.dialog.getByTestId('tara-count-system').waitFor();
    await chooseType(O, BOX);
    if (farm) await O.dialog.getByLabel(rx(m.count.place)).selectOption(`f:${farm}`);
    const select = O.dialog.getByLabel(rx(m.count.type));
    const want = farm ? boxG.id : box.id;
    await O.page.waitForFunction(([el, id]) => el.value === id, [await select.elementHandle(), want], { timeout: 12_000 });
    await O.dialog.getByRole('spinbutton').fill(total);
    await note(O, m.count.reason, `sayım ${TAG}`);
    await O.button(m.count.save).click();
    await closed(O);
  };
  await count('36');
  same('short by one', [(await last(box.id)).quantityMilli, await inFarm()], [-1_000, pad(36)]);
  await count('14', G.id);
  same('over by two in the other farm', [(await last(boxG.id, G.id)).quantityMilli, await inFarm(G.id)], [2_000, pad(14)]);
});
await run('another farm without that type name: the type stays empty until a pick (Q762 a)', async () => {
  const here = `C2 Tək ${TAG}`;
  await typeApi(F.id, here, { openingMilli: 5_000 });
  const other = await typeApi(G.id, `C2 Başqa ${TAG}`);
  const select = O.dialog.getByLabel(rx(m.count.type));
  const error = O.dialog.getByText(mv.errors.type, { exact: true });
  await receipt(O, 'alis', '50', here);
  await O.dialog.getByRole('switch').click();
  await place(O, TO, G.name);
  await error.waitFor();
  same('receipt: empty type, the count kept, no save', [await select.inputValue(), await O.dialog.getByRole('spinbutton', { name: /^Say/ }).inputValue(), await O.button(mv.submit).isDisabled()], ['', '50', true]);
  await chooseType(O, other.name);
  await submit(O);
  await closed(O);
  same('receipt: written to the picked type', (await typeOf(G.id, other.name)).inFarmMilli, pad(50));
  await tara(O);
  await O.page.getByRole('button', { name: m.count.button, exact: true }).click();
  await O.dialog.getByTestId('tara-count-system').waitFor();
  await chooseType(O, here);
  await O.dialog.getByText(/^5 /).waitFor();
  await O.dialog.getByRole('spinbutton').fill('49');
  await O.dialog.getByLabel(rx(m.count.place)).selectOption(`f:${G.id}`);
  await error.waitFor();
  same('count: empty type, no figure, no save', [await select.inputValue(), await O.dialog.getByTestId('tara-count-system').innerText(), await O.button(m.count.save).isDisabled()], ['', '—', true]);
  await chooseType(O, other.name);
  await note(O, m.count.reason, `sayım ${TAG}`);
  await O.button(m.count.save).click();
  await closed(O);
  same('count: written to the picked type', (await typeOf(G.id, other.name)).inFarmMilli, pad(49));
});
await run('«Qaytar» between farms, also of a switched-off type', async () => {
  const back = async (qty) => {
    await tara(O);
    const line = O.page.getByRole('listitem').filter({ hasText: BOX }).filter({ has: O.page.getByRole('button', { name: m.transfer.return, exact: true }) }).first();
    await line.getByRole('button', { name: m.transfer.return, exact: true }).click();
    await O.dialog.getByRole('spinbutton', { name: /^Say/ }).fill(qty);
    await submit(O);
    await closed(O);
  };
  await O.farm(G.id);
  try {
    await back('2');
    same('two came back', [await inFarm(), await inFarm(G.id)], [pad(38), pad(12)]);
    const row = await typeOf(G.id, BOX);
    await must('PATCH', `/tara-types/${boxG.id}`, { farmId: G.id, updatedAt: row.updatedAt, active: false });
    // The preview refuses the switched-off type first (backend issue 1 of c2.md); the form asks again without it.
    expected = [[422, '/tara/receipts/preview']];
    await O.page.reload();
    await back('1');
    same('a switched-off type came back too', [await inFarm(), await inFarm(G.id)], [pad(39), pad(11)]);
  } finally {
    await O.farm(F.id);
  }
});
await run('journal: search, filter, second page, detail', async () => {
  const have = (await movesOf(box.id)).length;
  for (let i = have; i < 33; i += 1)
    await must('POST', '/tara-moves/ships', { clientUuid: uuid(), farmId: F.id, typeId: box.id, businessDate: day(), quantityMilli: 100, partyId: K.id });
  await tara(O);
  await O.page.getByLabel(m.journal.search).fill(BOX);
  const journal = O.page.getByRole('region', { name: m.blocks.journal.title });
  const rows = journal.locator('tbody tr');
  await journal.getByRole('button', { name: /^Daha çox göstər \(3 / }).waitFor();
  same('first page', await rows.count(), 30);
  await O.page.getByRole('button', { name: /^Daha çox göstər/ }).click();
  await rows.nth(32).waitFor();
  same('second page', await rows.count(), 33);
  await journal.getByLabel(m.journal.allKinds).selectOption('sayim');
  // The opening of the type and the count.
  await journal.getByText(m.kinds.gonder, { exact: true }).last().waitFor({ state: 'hidden' }).catch(() => {});
  await rows.nth(1).waitFor();
  same('the counts only', await rows.count(), 2);
  await rows.first().click();
  await O.see('count detail: the counted figure', /^36 /);
  await O.button(m.close).click();
});
await run('void of a tara purchase from its row', async () => {
  const cash = await kassa();
  const stock = await inFarm();
  await O.go('/finance?tab=capex');
  await O.page.getByRole('button', { name: az.finance.expenses.voidOf.replace('{{docNo}}', bought.docNo) }).first().click();
  await O.dialog.getByRole('textbox').fill(`C2 ləğv ${TAG}`);
  await O.button(az.finance.voidPayment.confirm).click();
  await O.see('«Say balansı köhnə qaldı»', az.finance.voidExpense.taraStale.title);
  await O.button(az.finance.voidExpense.taraStale.ok).click();
  const event = (await must('GET', `/finance/events?farmId=${F.id}&kind=CAPEX&limit=100`)).find((e) => e.docNo === bought.docNo);
  same('money record', [event?.status, event?.sourceModule], ['VOID', 'tara']);
  same('kassa back, tara kept', [(await kassa()) - cash, (await inFarm()) - stock], [3_000, 0]);
});
await run('read-only role', async () => {
  const R = await session('baxis.c@shoomla.az', F.id);
  await tara(R);
  await R.see('the type is listed', BOX);
  same('no write buttons', await R.page.getByRole('button', { name: new RegExp(`^(${m.newReceipt}|${m.newType}|${m.count.button}|${m.types.edit} · .*|Sil .*)$`) }).count(), 0);
  await R.context.close();
});
await run('the Menecer: deposit, and nothing erased without money', async () => {
  const rowOf = async () => (await must('GET', `/roles?farmId=${F.id}`)).find((r) => r.role === 'MANAGER');
  const money = async (on) => must('PUT', '/roles/MANAGER/modules/finance/toggles/SEE_MONEY', { farmId: F.id, on, updatedAt: (await rowOf()).updatedAt });
  const seesNow = async () => (await rowOf()).toggles.find((x) => x.key === 'SEE_MONEY').on;
  const was = await seesNow();
  const shipOne = async (ui, name) => {
    const before = await kassa();
    await receipt(ui, 'gonder', '1');
    await place(ui, TO, K.name);
    await ui.dialog.getByRole('textbox', { name: /^Depozit/ }).fill('4');
    await place(ui, rx(mv.depositReceiver), user.name);
    await submit(ui);
    await closed(ui);
    same(name, (await kassa()) - before, 400);
  };
  try {
    if (!was) await money(true);
    const W = await session('menecer.c@shoomla.az', F.id);
    await shipOne(W, 'deposit by the Menecer');
    await receipt(W, 'alis', '1');
    same('no purchase money for the Menecer', await W.dialog.getByRole('switch').count(), 0);
    await W.context.close();
    await money(false);
    // Not this slice: the dashboard the login lands on asks money reads the role may not make (named in c1.md).
    expected = [[403, '/finance/payroll-today'], [403, '/balances/summary']];
    const B = await session('menecer.c@shoomla.az', F.id);
    await shipOne(B, 'deposit taken without the money');
    await receipt(B, 'qayit', '1');
    await place(B, FROM, K.name);
    await B.dialog.getByRole('button', { name: mv.submit }).waitFor();
    same('no payback without the money', await B.dialog.getByRole('textbox', { name: /^Depozit/ }).count(), 0);
    await submit(B);
    await closed(B);
    await tara(B);
    await B.page.getByRole('button', { name: `${m.types.edit} · ${BOX}` }).click();
    const price = B.dialog.getByRole('spinbutton', { name: rx(tf.price) });
    same('the price is named hidden', await price.getAttribute('placeholder'), az.materials.moneyHidden);
    await B.dialog.getByRole('textbox', { name: tf.note }).fill(`gizli ${TAG}`);
    await B.button(tf.save).click();
    await closed(B);
    const row = await typeOf(F.id, BOX);
    same('edited without the money: the price stays', [row.note, row.price], [`gizli ${TAG}`, 300]);
    await B.context.close();
  } finally {
    if ((await seesNow()) !== was) await money(was);
  }
  same('the role is as it was', await seesNow(), was);
});

} finally {
  await browser.close();
}
console.log(failed ? `\n${failed} check(s) FAILED` : '\nall checks passed');
process.exit(failed ? 1 : 0);
