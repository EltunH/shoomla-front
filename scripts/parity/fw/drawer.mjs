// M2 Sahə işləri: the plan drawer «Yeni iş qeydi» (opForm) on the prototype, driven through its fields and gates.
// Map: wiki/prototype/Field Work Drawer Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fw/drawer.mjs proto [width] [sahib|operator|aqronom] [save]
// Saves a valid entry only with the last argument `save` (step D18, last, in the throwaway browser context).
import { readFileSync } from 'node:fs';
import { chromium, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[3] ?? 1280);
const role = process.argv[4] ?? 'sahib';
const EMAIL = { sahib: 'sahib@agroshefa.az', operator: 'resad@agroshefa.az', aqronom: 'aqronom@agroshefa.az' }[role];
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

/** Same seeding as proto.mjs openProto, but logs in with the chosen demo e-mail. */
async function openAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const path = process.env.SHOOMLA_OWNER_DATA;
  if (path) {
    const data = JSON.parse(readFileSync(path, 'utf8'));
    const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
    await context.addInitScript((seed) => {
      if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
      sessionStorage.setItem('__seeded', '1');
    }, seed);
  }
  const p = await context.newPage();
  await p.goto('http://127.0.0.1:8090/agri%20FMS.dc.html');
  await p.locator('input').first().fill(email);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  return p;
}

/** The drawer panel: size, title, subtitle, every visible text line, controls, buttons. */
const drawer = (p) =>
  p.evaluate(() => {
    const head = document.querySelector('.agri-drawer-head');
    if (!head) return null;
    const panel = head.parentElement;
    const r = panel.getBoundingClientRect();
    const vis = (e) => e.offsetParent !== null;
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      head: head.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      text: panel.querySelector('.agri-drawer-body').innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      selects: [...panel.querySelectorAll('select')].filter(vis).map((s) => `${s.value} | ${[...s.options].map((o) => o.text).join(' / ')}`),
      inputs: [...panel.querySelectorAll('input, textarea')].filter(vis).map((i) => `${i.type || 'textarea'}=${i.value}|${i.placeholder}`),
      buttons: [...panel.querySelectorAll('button')].filter(vis).map((b) => {
        const c = getComputedStyle(b);
        return `${b.innerText.trim() || '(icon)'} ${c.backgroundColor} ${c.color} ${c.cursor}`;
      }),
    };
  });
const body = (p) => p.evaluate(() => document.body.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
/** Lines that appear in the body after `fn` (toasts, warnings). */
async function newLines(p, fn) {
  const before = new Set(await body(p));
  await fn();
  await p.waitForTimeout(500);
  return (await body(p)).filter((t) => !before.has(t));
}
const saveBtn = (p) => p.locator('.agri-drawer-body + div button').last();
const iso = (d) => new Date(Date.now() - d * 864e5 + 6 * 36e5).toISOString().slice(0, 10);
async function pickTask(p, i, name) {
  await p.getByPlaceholder('iş növü axtar…').nth(i).click();
  await p.waitForTimeout(300);
  show(`task list ${i}`, await p.evaluate(() => [...document.querySelectorAll('[data-selbox] div[style*="absolute"] div')].map((d) => d.innerText.trim()).filter(Boolean)));
  await p.locator('[data-selbox] div[style*="absolute"] div', { hasText: new RegExp(`^${name}$`) }).first().click();
  await p.waitForTimeout(300);
}

try {
  const p = await openAs(EMAIL);
  show('role', role);
  show('nav', await p.locator('.agri-nav').allInnerTexts());
  await protoNav(p, width, 'Sahə işləri');
  const create = p.getByRole('button', { name: /Yeni iş qeydi/ });
  show('D0 «Yeni iş qeydi» buttons', await create.count());
  show('D0 read-only banner', (await body(p)).filter((t) => /yalnız bax|YALNIZ BAXIR/i.test(t)));
  if (!(await create.count())) process.exit(0);
  await create.first().click();
  await p.waitForTimeout(700);
  show('D1 drawer open', await drawer(p));
  show('D1 save', (await drawer(p))?.buttons.slice(-2));
  // Escape and a click on the dark overlay.
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('D2 after Escape open', Boolean(await drawer(p)));
  await p.mouse.click(5, 450);
  await p.waitForTimeout(300);
  show('D2 after outside click open', Boolean(await drawer(p)));
  // Save with no task.
  show('D3 save, no task', await newLines(p, () => saveBtn(p).click()));
  await pickTask(p, 0, 'Budama');
  show('D4 task Budama', (await drawer(p))?.text);
  show('D4 save style', (await drawer(p))?.buttons.at(-1));
  const rows = p.getByPlaceholder('cərgə — məs. 1-10 (boş = bütün kvartal)').first();
  for (const v of ['10-5', '9999', '1-2, 4-6', '0', '5', '1–3', '']) {
    await rows.fill(v);
    await p.waitForTimeout(300);
    show(`D5 rows «${v}»`, { errs: (await drawer(p))?.text.filter((t) => /Cərgə intervalı|yoxdur:/.test(t)), save: (await drawer(p))?.buttons.at(-1) });
  }
  await rows.fill('10-5');
  show('D5 save, reversed rows', await newLines(p, () => saveBtn(p).click()));
  await rows.fill('');
  // Heads 0, negative, decimal rate.
  const count = p.locator('.agri-drawer-body input[type="number"]').first();
  await count.fill('0');
  await p.waitForTimeout(300);
  show('D6 heads 0', { foot: (await drawer(p))?.text.filter((t) => /nəfər|₼/.test(t)), save: (await drawer(p))?.buttons.at(-1) });
  show('D6 save, heads 0', await newLines(p, () => saveBtn(p).click()));
  await count.fill('3');
  const rate = p.locator('.agri-drawer-body input[inputmode="decimal"]').first();
  for (const v of ['25,5', '-5', 'abc', '']) {
    await rate.fill(v);
    await p.waitForTimeout(300);
    show(`D7 rate «${v}»`, (await drawer(p))?.text.filter((t) => /₼|nəfər/.test(t)));
  }
  await rate.fill('25');
  // Gender toggle off / on.
  await p.getByRole('button', { name: /^Qadın$/ }).first().click();
  await p.waitForTimeout(300);
  show('D8 Qadın', (await drawer(p))?.inputs);
  await p.getByRole('button', { name: /^Qadın$/ }).first().click();
  await p.waitForTimeout(300);
  show('D8 Qadın again (off)', (await drawer(p))?.buttons.filter((b) => /^(Kişi|Qadın) /.test(b)));
  // Monthly line.
  await p.getByRole('button', { name: /^Aylıq maaşlı$/ }).first().click();
  await p.waitForTimeout(300);
  show('D9 monthly line', (await drawer(p))?.text);
  await p.getByRole('button', { name: /işçiləri adbaad seç|, / }).first().click().catch(() => {});
  await p.waitForTimeout(300);
  show('D9 names list', (await drawer(p))?.text.slice(0, 40));
  await p.getByRole('button', { name: /^Bağla$/ }).first().click().catch(() => {});
  await p.getByRole('button', { name: /^Günəmuzd$/ }).nth(1).click();
  await p.waitForTimeout(300);
  // Second worker line and second kvartal.
  await p.getByRole('button', { name: /İşçi sətri əlavə et/ }).click();
  await p.waitForTimeout(300);
  show('D10 two worker lines', (await drawer(p))?.text.filter((t) => /₼|nəfər|İşçilər/.test(t)));
  await p.getByRole('button', { name: /Kvartal əlavə et/ }).click();
  await p.waitForTimeout(300);
  show('D11 two kvartals', (await drawer(p))?.text.filter((t) => /Eyni briqada|kvartal|Başlanğıc/i.test(t)));
  show('D11 save style (2nd task empty)', (await drawer(p))?.buttons.at(-1));
  await pickTask(p, 1, 'Ot biçini');
  // Piece pay.
  await p.getByRole('button', { name: /^İşə görə$/ }).click();
  await p.waitForTimeout(300);
  show('D12 piece', (await drawer(p))?.text);
  const prices = p.getByPlaceholder('qiymət');
  show('D12 piece prices (remembered)', await prices.evaluateAll((els) => els.map((e) => e.value)));
  for (let i = 0; i < (await prices.count()); i++) await prices.nth(i).fill('');
  await p.waitForTimeout(300);
  show('D12 piece, prices cleared', { errs: (await drawer(p))?.text.filter((t) => /qiymət yazın/.test(t)), save: (await drawer(p))?.buttons.at(-1) });
  show('D12 save, piece without price', await newLines(p, () => saveBtn(p).click()));
  await pickTask(p, 1, 'Scouting');
  show('D12b piece + Scouting', (await drawer(p))?.text.filter((t) => /Scouting|qiymət|Müşahidə/.test(t)));
  show('D12b save', await newLines(p, () => saveBtn(p).click()));
  await pickTask(p, 1, 'Ot biçini');
  await p.getByRole('button', { name: /^Günəmuzd$/ }).first().click();
  await p.waitForTimeout(300);
  // Aqreqat without a tractor.
  if ((await p.locator('.agri-drawer-body select').count()) > 3) {
    await p.locator('.agri-drawer-body select').nth(2).selectOption({ index: 1 });
    await p.waitForTimeout(300);
    show('D13a aqreqat only', (await drawer(p))?.text.filter((t) => /Aqreqat seçilib|bitməmiş/.test(t)));
    await p.locator('.agri-drawer-body select').nth(2).selectOption({ index: 0 });
  }
  // Machine block, if the farm has machines.
  const mach = p.locator('.agri-drawer-body select').nth(1);
  if ((await p.locator('.agri-drawer-body select').count()) > 2) {
    const opts = await mach.locator('option').allInnerTexts();
    show('D13 machine options', opts);
    if (opts.length > 1) {
      await mach.selectOption({ index: 1 });
      await p.waitForTimeout(400);
      show('D13 machine picked', { selects: (await drawer(p))?.selects, warn: (await drawer(p))?.text.filter((t) => /bitməmiş|Aqreqat seçilib|Sürücü/.test(t)) });
    }
  }
  // Dates: past (retro chip), future, then the attendance gate probes (99 heads so a real attendance record also stops it).
  const date = p.locator('.agri-drawer-body input[type="date"]').first();
  await count.fill('99');
  for (const d of [1, 10, -5]) {
    await date.fill(iso(d));
    await p.waitForTimeout(300);
    show(`D14 date ${iso(d)}`, (await drawer(p))?.text.filter((t) => /Keçmiş tarix|davamiyyət/i.test(t)));
  }
  for (const d of [0, 1]) {
    await date.fill(iso(d));
    await p.waitForTimeout(300);
    show(`D15 save 99 heads on ${iso(d)}`, await newLines(p, () => saveBtn(p).click()));
    show(`D15 drawer still open`, Boolean(await drawer(p)));
  }
  if (process.argv[5] === 'save') {
    // Last: a real save outside the attendance window (10 days ago, 2 heads), to read the success toast.
    await count.fill('2');
    await date.fill(iso(10));
    await p.waitForTimeout(300);
    show('D18 save valid (10 days ago)', await newLines(p, () => saveBtn(p).click()));
    show('D18 drawer open', Boolean(await drawer(p)));
    show('D18 journal top rows', (await body(p)).filter((t) => /^Sİ-\d+/.test(t)).slice(0, 4));
    process.exit(0);
  }
  // Cancel resets; reopen.
  await p.getByRole('button', { name: /^Ləğv et$/ }).click();
  await p.waitForTimeout(400);
  show('D16 after Ləğv et open', Boolean(await drawer(p)));
  await create.first().click();
  await p.waitForTimeout(600);
  show('D16 reopen', { inputs: (await drawer(p))?.inputs, selects: (await drawer(p))?.selects });
  if (width < 820) show('D17 390 columns', await p.evaluate(() => [...document.querySelectorAll('.agri-drawer-body .agri-2col > div')].map((d) => Math.round(d.getBoundingClientRect().width))));
  else show('D17 columns', await p.evaluate(() => [...document.querySelectorAll('.agri-drawer-body .agri-2col > div')].map((d) => Math.round(d.getBoundingClientRect().width))));
} finally {
  await browser.close();
}
