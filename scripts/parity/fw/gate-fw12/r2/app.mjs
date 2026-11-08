// Gate FW-12 round 2, app side: the round 1 fixes and the controls that read the changed data. Same seed as round 1
// (record today on f1: 3 «Həmyəlidən gələnlər», staff Elşən Quliyev; pending Sİ-990 today with 2 of them).
// Scenarios:
//   dialog  G-2 through the real attendance dialog: plan 4 refused (4 > 3) → close → «Davamiyyət yaz» today 3 → 5,
//           Saxla → reopen, same task → box? (prototype «2 + 4 = 6, 5»); today card and sheet lines after it
//   resave  plan 1 saved (2 + 1 = 3, no day-over) → reopen, same task and 1 head (prototype box «3 + 1 = 4, 3»)
//   quick   box at 2 with a reason typed, head count 2 → 3 and save at once (inside the 300 ms debounce); then a
//           double click on save while N2 refuses (4 > 3)
//   lock    lock date today: box at 2, save → lock toast, box still there?
//   warn    box + busy machine (MTZ-82) + wage footer from one preview; re-entry banner on 24.10 (3-cü kvartal, Budama)
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-fw12/r2/app.mjs [width] [scenario]
import { chromium, openApp, show } from '../../../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const scenario = process.argv[3] ?? 'dialog';
const browser = await chromium.launch();
const iso = (d) => {
  const t = new Date(Date.now() - d * 864e5);
  return new Date(t.getTime() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
const TODAY = iso(0);

const mod = (p, part, body, arg) =>
  p.evaluate(
    async ({ part, body, arg }) => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes(part));
      const m = await import(url);
      return new Function('m', 'arg', body)(m, arg);
    },
    { part, body, arg },
  );
const seedDb = (p, body, arg) => mod(p, '/src/mocks/db.ts', body, arg);
const SEED = `
  const db = m.db; const today = arg;
  db.attendanceDays = db.attendanceDays.filter((a) => !(a.farmId === 'f1' && a.day === today));
  db.attendanceDays.push({ id: 'att-gate', farmId: 'f1', day: today, staffIds: ['emp-f1-1'],
    crews: [{ categoryId: 'wc-f1-hemyeli', gender: 'MALE', count: 3 }], note: null, status: 'CONFIRMED',
    updatedByName: 'Elçin Şəfa', updatedAt: today + 'T07:00:00.000Z', approvedByName: null, approvedAt: null });
  const base = db.workEntries.find((e) => e.farmId === 'f1' && e.crew.length > 0);
  db.workEntries.push({ ...base, id: 'we-x', planId: 'wp-x', docNo: 'Sİ-990', businessDate: today, status: 'PENDING',
    machineId: null, implementId: null,
    crew: [{ categoryId: 'wc-f1-hemyeli', headcount: 2, gender: 'MALE', rate: 2500, total: 5000 }], staffIds: [] });
  return db.attendanceDays.filter((a) => a.farmId === 'f1' && a.day === today).map((a) => a.id + ' ' + JSON.stringify(a.crews));`;

const dialog = (p) => p.getByRole('dialog', { name: 'Yeni əməliyyat' });
const boxText = (p) =>
  p.evaluate(() => {
    const title = [...document.querySelectorAll('[role="dialog"] p')].find((e) => e.innerText.startsWith('Günün adam-günü'));
    if (!title) return null;
    const b = title.parentElement;
    return { text: b.children[1].innerText, reason: b.querySelector('textarea').value };
  });
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[role="status"], [role="alert"]')]
      .filter((e) => e.getClientRects().length && !e.closest('[role="dialog"]') && e.innerText.trim())
      .map((e) => {
        const r = e.getBoundingClientRect();
        return `${e.getAttribute('role')} ${e.innerText.replace(/\n/g, ' ').replace(/^[✓!]\s*/, '').replace(/\s*×$/, '')} [${getComputedStyle(e).borderLeftColor}, top ${Math.round(r.top)}]`;
      }),
  );
const clearToasts = (p) =>
  p.evaluate(() => {
    for (const e of document.querySelectorAll('[data-toaster] [role="status"], [data-toaster] [role="alert"]')) e.click();
  });
const save = async (p, wait = 900) => {
  await clearToasts(p);
  await p.waitForTimeout(200);
  await dialog(p).getByRole('button', { name: 'Yadda saxla' }).click();
  await p.waitForTimeout(wait);
  return toasts(p);
};
const headcount = (p, i = 0) => dialog(p).getByLabel('Nəfər sayı').nth(i);
async function pickTask(p, name = 'Ot biçini') {
  const combo = dialog(p).getByRole('combobox', { name: 'iş növü seçin' });
  await combo.click();
  await p.getByRole('option', { name }).first().click();
  await p.waitForTimeout(200);
}
async function openDrawer(p) {
  await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click();
  await dialog(p).waitFor();
  await p.waitForTimeout(1200);
}
const cancel = async (p) => {
  await dialog(p).getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(500);
};
const entries = (p) =>
  seedDb(p, `return m.db.workEntries.filter((e) => e.farmId === 'f1' && e.businessDate === arg).map((e) => e.docNo + ' ' + e.status + ' ' + JSON.stringify(e.crew.map((c) => c.categoryId + ':' + c.headcount)) + ' reason=' + e.dayOverReason);`, TODAY);
const lines = (p) => p.evaluate(() => document.body.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
const postCount = (p) => p.evaluate(() => window.__posts ?? 0);

try {
  const email = 'sahib@shoomla.az';
  const p = await openApp(browser, width, email, '/field-work');
  await p.waitForTimeout(1200);
  await p.evaluate(() => {
    const real = window.fetch;
    window.__posts = 0;
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = init?.method ?? (typeof input === 'string' ? 'GET' : input.method);
      if (method === 'POST' && /\/v1\/work-entries$/.test(url)) window.__posts += 1;
      return real(input, init);
    };
  });
  show('0 seed', await seedDb(p, SEED, TODAY));
  // Every preview answer's dayOver, with the head counts sent (G-2: what the backend said versus the box).
  p.on('response', async (r) => {
    if (!r.url().endsWith('/work-entries/preview')) return;
    try {
      const b = await r.json();
      const sent = r.request().postDataJSON();
      show('   net preview', `${sent?.entries?.[0]?.taskTypeId || '-'} ${sent?.workers?.map((w) => w.headcount).join('+')} dayOver=${JSON.stringify((b.data ?? b).dayOver)}`);
    } catch {}
  });
  if (scenario === 'lock') {
    await mod(p, '/src/mocks/fixtures.ts', 'm.FARM_SETTINGS.f1.lockDate = arg; return m.FARM_SETTINGS.f1;', TODAY);
  }

  if (scenario === 'dialog') {
    await openDrawer(p);
    await pickTask(p);
    await p.waitForTimeout(1200);
    show('D1 plan 4 (came 3, used 2): box', await boxText(p));
    show('D1 save', await save(p));
    await cancel(p);
    await p.getByRole('button', { name: /Davamiyyət tabeli/ }).first().click();
    await p.waitForTimeout(900);
    const all = await lines(p);
    show('D2 today card before', all.filter((t) => /Bu gün/.test(t)));
    await p.getByRole('button', { name: /Davamiyyət yaz/ }).first().click();
    await p.waitForTimeout(900);
    const counts = p.getByPlaceholder('say');
    show('D2 dialog counts', await counts.evaluateAll((els) => els.map((e) => e.value)));
    await counts.first().fill('5');
    await counts.first().dispatchEvent('change');
    await p.waitForTimeout(300);
    await clearToasts(p);
    await p.getByRole('button', { name: /^Saxla$/ }).last().click();
    await p.waitForTimeout(1200);
    show('D2 attendance save toasts', await toasts(p));
    show('D2 db record', await seedDb(p, `return m.db.attendanceDays.filter((a) => a.farmId === 'f1' && a.day === arg).map((a) => JSON.stringify(a.crews));`, TODAY));
    if (await p.getByRole('dialog').count()) {
      await p.keyboard.press('Escape');
      await p.waitForTimeout(400);
    }
    show('D2 today card after', (await lines(p)).filter((t) => /Bu gün/.test(t)));
    await openDrawer(p);
    show('D3 reopen, default (4, no task): box', await boxText(p));
    await pickTask(p);
    await p.waitForTimeout(1500);
    show('D3 same task, 4 heads (prototype «2 + 4 = 6, 5»): box', await boxText(p));
    show('D3 save', await save(p));
    await headcount(p).fill('3');
    await p.waitForTimeout(1500);
    show('D4 3 heads (prototype «2 + 3 = 5, 5» → none): box', await boxText(p));
    await headcount(p).fill('4');
    await p.waitForTimeout(1500);
    show('D5 4 again: box', await boxText(p));
    await p.waitForTimeout(3000);
    show('D5 4 again, 3 s later: box', await boxText(p));
    process.exit(0);
  }

  if (scenario === 'resave') {
    await openDrawer(p);
    await pickTask(p);
    await headcount(p).fill('1');
    await p.waitForTimeout(1500);
    show('R1 plan 1 (2 + 1 = 3, came 3): box', await boxText(p));
    show('R1 save', await save(p, 1200));
    show('R1 drawer open', await dialog(p).count());
    show('R1 entries today', await entries(p));
    await openDrawer(p);
    show('R2 reopen default 4 heads (4 > 3, over): box', await boxText(p));
    await pickTask(p);
    await headcount(p).fill('1');
    await p.waitForTimeout(1500);
    show('R2 same task, 1 head (prototype «3 + 1 = 4, 3»): box', await boxText(p));
    await p.waitForTimeout(3000);
    show('R2 3 s later: box', await boxText(p));
    show('R2 save', await save(p));
    await headcount(p).fill('2');
    await p.waitForTimeout(1500);
    show('R3 2 heads (prototype «3 + 2 = 5, 3»): box', await boxText(p));
    await headcount(p).fill('1');
    await p.waitForTimeout(1500);
    show('R4 back to 1: box', await boxText(p));
    process.exit(0);
  }

  if (scenario === 'quick') {
    await openDrawer(p);
    await pickTask(p);
    await headcount(p).fill('2');
    await p.waitForTimeout(1500);
    show('Q1 plan 2: box', await boxText(p));
    await dialog(p).getByPlaceholder('səbəb (ən azı 5 hərf)').fill('günorta keçdi');
    await headcount(p).fill('3');
    show('Q2 right after 2 → 3: box', await boxText(p));
    await clearToasts(p);
    await dialog(p).getByRole('button', { name: 'Yadda saxla' }).click();
    await p.waitForTimeout(1200);
    show('Q2 save at once (prototype: saved, reason kept)', await toasts(p));
    show('Q2 drawer open', await dialog(p).count());
    show('Q2 box after', await boxText(p));
    show('Q2 entries today', await entries(p));
    if (await dialog(p).count()) {
      await headcount(p).fill('4');
      await p.waitForTimeout(1500);
      await clearToasts(p);
      const before = await postCount(p);
      await dialog(p).getByRole('button', { name: 'Yadda saxla' }).dblclick();
      await p.waitForTimeout(1200);
      show('Q3 double click while N2 refuses (4 > 3)', { toasts: await toasts(p), posts: (await postCount(p)) - before });
    }
    process.exit(0);
  }

  if (scenario === 'lock') {
    await openDrawer(p);
    await pickTask(p);
    await headcount(p).fill('2');
    await p.waitForTimeout(1500);
    show('L1 lock today, plan 2: box', await boxText(p));
    show('L1 save', await save(p));
    show('L1 box after the lock answer', await boxText(p));
    await dialog(p).getByPlaceholder('səbəb (ən azı 5 hərf)').fill('günorta keçdi');
    show('L2 save with reason', await save(p));
    show('L2 box', await boxText(p));
    process.exit(0);
  }

  if (scenario === 'warn') {
    await openDrawer(p);
    await pickTask(p);
    await headcount(p).fill('2');
    await p.waitForTimeout(1500);
    const footer = () =>
      p.evaluate(() => [...document.querySelectorAll('[role="dialog"] *')].filter((e) => e.children.length === 0 && /Günəmuzd haqqı|₼$|bitməmiş|SAHƏYƏ/.test(e.innerText?.trim() ?? '')).map((e) => e.innerText.trim()).slice(0, 8));
    show('W1 plan 2: box / wage', { box: await boxText(p), wage: await footer() });
    const machine = dialog(p).locator('select').filter({ has: p.locator('option[value="mc-f1-mtz82"]') }).first();
    await machine.selectOption('mc-f1-mtz82');
    await p.waitForTimeout(1500);
    show('W2 + MTZ-82: box / busy / wage', { box: await boxText(p), wage: await footer() });
    await headcount(p).fill('');
    await p.waitForTimeout(1500);
    show('W3 heads emptied, machine kept: box / busy', { box: await boxText(p), wage: await footer() });
    await cancel(p);
    await openDrawer(p);
    await dialog(p).getByLabel('Tarix', { exact: false }).first().fill('2026-10-24');
    const parcel = dialog(p).getByRole('combobox', { name: /kvartal/ }).first();
    await parcel.click();
    await p.getByRole('option', { name: /3-cü kvartal/ }).first().click();
    await pickTask(p, 'Budama');
    await p.waitForTimeout(1500);
    show('W4 24.10, 3-cü kvartal, Budama: re-entry / box', { box: await boxText(p), warn: await footer() });
    show('W4 save', await save(p, 1200));
    show('W4 drawer open', await dialog(p).count());
    process.exit(0);
  }
} finally {
  await browser.close();
}
