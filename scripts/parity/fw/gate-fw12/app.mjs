// Gate FW-12 round 1, app side: the plan drawer's attendance gate (N2) and the day-over box. Seeds the page's own MSW
// db (record today on f1: 3 «Həmyəlidən gələnlər», staff Elşən Quliyev; a pending entry today with 2 of them), the
// same state as proto.mjs. Scenarios: main | stale | lock | operator | sheet.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-fw12/app.mjs [width] [scenario]
import { chromium, openApp, show } from '../../a3-sz/gate-s1/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const scenario = process.argv[3] ?? 'main';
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
    crew: [{ categoryId: 'wc-f1-hemyeli', headcount: 2, gender: 'MALE', rate: 2500, total: 5000 }], staffIds: [] });
  return db.workEntries.filter((e) => e.farmId === 'f1' && e.businessDate === today).map((e) => e.docNo + ' ' + e.status + ' ' + JSON.stringify(e.crew.map((c) => c.categoryId + ':' + c.headcount)));`;

const dialog = (p) => p.getByRole('dialog', { name: 'Yeni əməliyyat' });
const box = (p) =>
  p.evaluate(() => {
    const title = [...document.querySelectorAll('[role="dialog"] p')].find((e) => e.innerText.startsWith('Günün adam-günü'));
    if (!title) return null;
    const b = title.parentElement;
    const s = getComputedStyle(b);
    const ts = getComputedStyle(title);
    const tx = b.children[1];
    const xs = getComputedStyle(tx);
    const ta = b.querySelector('textarea');
    const as = getComputedStyle(ta);
    const r = b.getBoundingClientRect();
    return {
      rect: `${Math.round(r.width)}x${Math.round(r.height)}`,
      box: `${s.backgroundColor} ${s.borderTopColor} ${s.borderTopWidth} r${s.borderRadius} ${s.padding} gap ${s.rowGap}`,
      title: `${title.innerText} ${ts.fontSize}/${ts.fontWeight} ${ts.color} lh ${ts.lineHeight}`,
      text: `${tx.innerText} ${xs.fontSize} ${xs.lineHeight} ${xs.color}`,
      textarea: `${ta.placeholder} rows ${ta.rows} ${as.borderTopColor} r${as.borderRadius} ${as.padding} ${as.fontSize} h${Math.round(ta.getBoundingClientRect().height)} w${Math.round(ta.getBoundingClientRect().width)} resize ${as.resize} bg ${as.backgroundColor} color ${as.color} outline ${as.outlineStyle} value «${ta.value}»`,
      prev: b.previousElementSibling?.innerText.slice(0, 40),
      next: b.nextElementSibling?.innerText.slice(0, 40),
    };
  });
const boxText = async (p) => (await box(p))?.text.replace(/ 11\.5px.*$/, '') ?? null;
/** The form error callout (or a toast) after a save, with its colours and whether it is in view. */
const errorOf = (p) =>
  p.evaluate(() => {
    const re = /adam-gün olur|davamiyyətində|davamiyyət yazılmayıb|Dövr bağlıdır|kilid|yaradıldı|davamiyyət/;
    const toasts = [...document.querySelectorAll('[data-sonner-toast], [role="status"], [role="alert"]')]
      .filter((e) => re.test(e.innerText))
      .map((e) => `${e.getAttribute('role') ?? 'toast'} ${e.innerText.replace(/\n/g, ' ')} | ${getComputedStyle(e).backgroundColor}`);
    const form = document.getElementById('work-plan');
    const callout = form?.firstElementChild;
    const c = callout && !callout.className.includes('grid') ? callout : null;
    let cal = null;
    if (c) {
      const r = c.getBoundingClientRect();
      const s = getComputedStyle(c);
      cal = { text: c.innerText, style: `${s.backgroundColor} ${s.color} ${s.borderTopColor}`, top: Math.round(r.top), bottom: Math.round(r.bottom), inView: r.bottom > 0 && r.top < innerHeight };
    }
    return { callout: cal, toasts };
  });
const save = async (p) => {
  await dialog(p).getByRole('button', { name: 'Yadda saxla' }).click();
  await p.waitForTimeout(900);
  return errorOf(p);
};
const headcount = (p, i) => dialog(p).getByLabel('Nəfər sayı').nth(i);
async function pickTask(p) {
  const combo = dialog(p).getByRole('combobox', { name: 'iş növü seçin' });
  await combo.click();
  await p.getByRole('option', { name: 'Ot biçini' }).first().click();
  await p.waitForTimeout(200);
  await dialog(p).getByLabel('Səhər planı — nə görüləcək (təsvir)').fill('Tam sahə');
}
async function openDrawer(p) {
  await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click();
  await dialog(p).waitFor();
  await p.waitForTimeout(1200);
}
const lastEntry = (p) =>
  seedDb(p, `const e = m.db.workEntries.at(-1); return e.docNo + ' ' + e.businessDate + ' ' + JSON.stringify(e.crew.map((c) => c.categoryId + ':' + c.headcount + ':' + c.gender)) + ' reason=' + e.dayOverReason;`);

try {
  const email = scenario === 'operator' ? 'operator@shoomla.az' : 'sahib@shoomla.az';
  const p = await openApp(browser, width, email, '/field-work');
  await p.waitForTimeout(1200);

  if (scenario === 'sheet') {
    // Side effects of the seeded today record on the field work page (today card, sheet).
    const lines = await p.evaluate(() => document.body.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
    show('S1 today card lines', lines.filter((t) => /Bu gün|Günlük davamiyyət|təsdiq gözləyir|Davamiyyət/.test(t)));
    show('S1 records', await seedDb(p, 'return m.db.attendanceDays.map((a) => a.farmId + " " + a.day + " " + a.status + " staff " + a.staffIds.length + " crews " + JSON.stringify(a.crews.map((c) => c.categoryId + ":" + c.count)));'));
    await openDrawer(p);
    show('S2 default drawer on the seed: box', await boxText(p));
    await pickTask(p);
    show('S2 default plan save on the seed', await save(p));
    process.exit(0);
  }

  if (scenario === 'stale') {
    // The flow the I-5 text asks for: no record → save refused → write attendance → reopen with the same plan.
    show('T0 seed', await seedDb(p, SEED, TODAY));
    await seedDb(p, `m.db.attendanceDays = m.db.attendanceDays.filter((a) => !(a.farmId === 'f1' && a.day === arg));`, TODAY);
    await openDrawer(p);
    await pickTask(p);
    await p.waitForTimeout(800);
    show('T1 no record: box', await boxText(p));
    show('T1 save', await save(p));
    await dialog(p).getByRole('button', { name: 'Ləğv et' }).click();
    await p.waitForTimeout(500);
    // The attendance write (the dialog's mutation refreshes only attendance-days / attendance-report).
    await seedDb(p, `m.db.attendanceDays.push({ id: 'att-gate', farmId: 'f1', day: arg, staffIds: ['emp-f1-1'], crews: [{ categoryId: 'wc-f1-hemyeli', gender: 'MALE', count: 5 }], note: null, status: 'CONFIRMED', updatedByName: 'x', updatedAt: arg + 'T07:00:00.000Z', approvedByName: null, approvedAt: null });`, TODAY);
    await openDrawer(p);
    await pickTask(p);
    await p.waitForTimeout(1500);
    show('T2 record 5, used 2, plan 4 (prototype box «2 + 4 = 6, 5»): box', await boxText(p));
    show('T2 save', await save(p));
    await headcount(p, 0).fill('3');
    await p.waitForTimeout(1200);
    show('T3 plan 3: box', await boxText(p));
    await headcount(p, 0).fill('4');
    await p.waitForTimeout(1200);
    show('T4 plan 4 again: box', await boxText(p));
    // Box with no task and the brigade emptied (the preview request becomes null).
    await dialog(p).getByRole('button', { name: 'Ləğv et' }).click();
    await p.waitForTimeout(400);
    await openDrawer(p);
    await headcount(p, 0).fill('5');
    await p.waitForTimeout(1200);
    show('T5 no task, plan 5: box', await boxText(p));
    await headcount(p, 0).fill('');
    await p.waitForTimeout(1500);
    show('T6 no task, headcount emptied (prototype: none): box', await boxText(p));
    process.exit(0);
  }

  show('A0 seed', await seedDb(p, SEED, TODAY));
  if (scenario === 'lock') {
    await mod(p, '/src/mocks/fixtures.ts', 'm.FARM_SETTINGS.f1.lockDate = arg; return m.FARM_SETTINGS.f1;', TODAY);
  }
  await openDrawer(p);
  await pickTask(p);
  await p.waitForTimeout(800);
  show('A1 plan 4 (came 3, used 2): box', await boxText(p));
  show('A1 save 4 > 3', await save(p));
  await headcount(p, 0).fill('2');
  await p.waitForTimeout(1200);
  show('A2 plan 2: box', await box(p));
  show('A3 save, no reason', await save(p));
  await dialog(p).getByPlaceholder('səbəb (ən azı 5 hərf)').fill('abcd ');
  show('A4 save «abcd »', await save(p));
  if (scenario === 'lock' || scenario === 'operator') {
    await dialog(p).getByLabel('Tarix', { exact: false }).first().fill(iso(1));
    await p.waitForTimeout(1200);
    show('A9 yesterday: box', await boxText(p));
    show('A9 save yesterday', await save(p));
    await dialog(p).getByLabel('Tarix', { exact: false }).first().fill(iso(4));
    await p.waitForTimeout(1200);
    show('A10 save 4 days back', await save(p));
    if (await dialog(p).count()) show('A10 still open', true);
    else show('A10 saved', await lastEntry(p));
    process.exit(0);
  }
  // Day-over without a reason AND a monthly name not in the record: prototype gives the day-over toast first.
  await dialog(p).getByPlaceholder('səbəb (ən azı 5 hərf)').fill('');
  await dialog(p).getByRole('button', { name: 'İşçi sətri əlavə et' }).click();
  await p.waitForTimeout(300);
  await dialog(p).getByRole('button', { name: 'Aylıq maaşlı' }).nth(1).click();
  await p.waitForTimeout(300);
  await dialog(p).getByRole('button', { name: 'işçiləri adbaad seç…' }).click();
  await dialog(p).getByRole('button', { name: 'Rauf Hüseynov' }).click();
  await dialog(p).getByRole('button', { name: 'Bağla' }).last().click();
  await p.waitForTimeout(1200);
  show('A5 monthly Rauf + plan 2: box', await boxText(p));
  show('A5 save: day-over w/o reason + absent monthly', await save(p));
  await dialog(p).getByPlaceholder('səbəb (ən azı 5 hərf)').fill('günorta keçdi');
  show('A6 save: reason + absent monthly', await save(p));
  await dialog(p).getByRole('button', { name: 'İşçi sətrini sil' }).nth(1).click();
  await p.waitForTimeout(300);
  show('A7 headcounts after remove', await dialog(p).getByLabel('Nəfər sayı').evaluateAll((els) => els.map((e) => e.value)));
  // Female + male of one category.
  await headcount(p, 0).fill('1');
  await dialog(p).getByRole('button', { name: 'İşçi sətri əlavə et' }).click();
  await p.waitForTimeout(300);
  show('A8 second line default', await dialog(p).getByLabel('Nəfər sayı').evaluateAll((els) => els.map((e) => e.value)));
  await headcount(p, 1).fill('1');
  await dialog(p).getByRole('button', { name: 'Qadın' }).nth(1).click();
  await p.waitForTimeout(1200);
  show('A8 1 Kişi + 1 Qadın: box', await boxText(p));
  await headcount(p, 0).fill('2');
  await headcount(p, 1).fill('2');
  await p.waitForTimeout(1200);
  show('A8b 2 + 2: box', await boxText(p));
  show('A8b save', await save(p));
  await headcount(p, 1).fill('1');
  await headcount(p, 0).fill('');
  await p.waitForTimeout(1200);
  show('A8c empty + 1: box', await boxText(p));
  await headcount(p, 0).fill('1');
  await p.waitForTimeout(1200);
  show('A8d 1 + 1: box', await boxText(p));
  // The box leaving as the date changes.
  await dialog(p).getByLabel('Tarix', { exact: false }).first().fill(iso(1));
  const seen = [];
  for (const ms of [100, 300, 600, 1000, 1500]) {
    await p.waitForTimeout(ms - (seen.at(-1)?.[0] ?? 0));
    seen.push([ms, Boolean(await box(p))]);
  }
  show('A9 yesterday: box visible at ms', seen);
  show('A9 save yesterday', await save(p));
  await dialog(p).getByLabel('Tarix', { exact: false }).first().fill(iso(3));
  await p.waitForTimeout(1200);
  show('A9b save 3 days back', await save(p));
  await dialog(p).getByLabel('Tarix', { exact: false }).first().fill(TODAY);
  await p.waitForTimeout(1500);
  show('A10 today again: box', await box(p));
  await dialog(p).getByPlaceholder('səbəb (ən azı 5 hərf)').fill('  ab cd  ');
  if (scenario === 'noover') {
    await dialog(p).getByRole('button', { name: 'İşçi sətrini sil' }).nth(1).click();
    await p.waitForTimeout(1500);
    show('A11 noover: lines, box', { lines: await dialog(p).getByLabel('Nəfər sayı').evaluateAll((els) => els.map((e) => e.value)), box: await boxText(p) });
  }
  show(`A11 save «  ab cd  » ${scenario}`, await save(p));
  show('A11 dialog open', await dialog(p).count());
  show('A11 last entry', await lastEntry(p));
} finally {
  await browser.close();
}
