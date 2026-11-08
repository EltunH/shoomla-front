// Gate finance-crew-pay-names, app side (MSW mock, one page, no reload so the mock db keeps the completion).
// Modes:
//   base   the seed as is;
//   day    Sİ-011 (Budama, f1k4, Həmyəli 2) completed «Veriləcək» → a wage record MS-n;
//   capex  Sİ-011 completed «Veriləcək» + «Bağ salınma işidir → Sərmayə» → SR-n;
//   piece  Sİ-015 (piece pay 20 ₼ per tree, Həmyəli 3) completed in crew mode «Veriləcək», rows 1-3;
//   each   Sİ-015 completed «Hər işçiyə ayrıca» (Rauf Hüseynov 1200, Elşən Quliyev 7,5) «Veriləcək».
// Then Kassa › Verəcək › «Ödə — Həmyəlidən gələnlər»: breakdown rows (doc, date, desc text, title, overflow), the
// Məsrəf list rows of the new doc, «Bu gün», and with `adv` an overpay to the crew and its Alacaq detail.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-crewpay/app.mjs [width] [mode] [adv]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const mode = process.argv[3] ?? 'base';
const adv = process.argv[4] === 'adv';
const APP = 'http://localhost:5173';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const CREW = 'Həmyəlidən gələnlər';

const go = (p, path) =>
  p.evaluate((path) => {
    history.pushState({}, '', path);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);

async function complete(p, no) {
  await p.locator('tr', { hasText: no }).first().getByRole('button', { name: 'Tamamla' }).click();
  await p.waitForTimeout(900);
  const d = p.getByRole('dialog').last();
  if (mode === 'piece' || mode === 'each') {
    await d.getByPlaceholder('məs. 250').fill('3');
    await d.locator('#work-complete-piece-rows').fill('1-3');
    await p.waitForTimeout(400);
    if (mode === 'each') {
      await d.getByRole('button', { name: 'Hər işçiyə ayrıca', exact: true }).click();
      await p.waitForTimeout(300);
      const names = d.getByPlaceholder('işçinin adı');
      while ((await names.count()) < 2) {
        await d.getByRole('button', { name: '+ işçi əlavə et' }).click();
        await p.waitForTimeout(200);
      }
      await names.nth(0).fill('Rauf Hüseynov');
      await names.nth(1).fill('Elşən Quliyev');
      await d.getByLabel('Miqdar').nth(0).fill('1200');
      await d.getByLabel('Miqdar').nth(1).fill('7.5');
    }
  } else {
    const num = d.locator('input[inputmode="decimal"], input[type="number"]').first();
    await num.fill('10');
  }
  await p.waitForTimeout(400);
  const why = d.getByPlaceholder(/^Səbəb \* — məs\. yağış/);
  if (await why.count()) await why.fill('Gate yoxlaması');
  await d.getByRole('button', { name: /^Veriləcək — işçi borcu/ }).click();
  await p.waitForTimeout(200);
  if (mode === 'capex') await d.getByText('Bağ salınma işidir → Sərmayə.').click();
  const persons = d.getByPlaceholder('işçi axtar…');
  for (let i = 0; i < (await persons.count()); i++) {
    await persons.nth(i).click();
    await p.waitForTimeout(300);
    await p.getByRole('option').first().click();
    await p.waitForTimeout(300);
  }
  await d.getByRole('button', { name: 'İşi tamamla' }).click();
  await p.waitForTimeout(1500);
  const still = await p.getByRole('dialog').count();
  if (still) show('complete dialog still open', (await p.getByRole('dialog').last().innerText()).split('\n').filter(Boolean).slice(0, 60));
}

const rows = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[role="dialog"] li')].map((li) => {
      const s = [...li.children];
      const desc = s[2];
      const c = getComputedStyle(desc);
      return {
        doc: s[0].innerText,
        date: s[1].innerText,
        desc: desc.innerText,
        title: desc.title,
        descLen: desc.innerText.length,
        w: Math.round(desc.getBoundingClientRect().width),
        cut: desc.scrollWidth > desc.clientWidth,
        css: `${c.fontSize} ${c.color} ${c.textOverflow} ${c.whiteSpace}`,
        rest: s.slice(3).map((x) => x.innerText).join(' | '),
      };
    }),
  );

const browser = await chromium.launch();
try {
  const p = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  await p.goto(`${APP}/field-work`);
  await p.getByLabel('E-poçt').fill(process.env.EMAIL ?? 'sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  const clear = p.getByRole('button', { name: 'Təmizlə', exact: true });
  if (await clear.count()) await clear.first().click();
  await p.waitForTimeout(500);
  if (mode === 'day' || mode === 'capex') await complete(p, 'Sİ-011');
  if (mode === 'piece' || mode === 'each') await complete(p, 'Sİ-015');

  await go(p, '/finance?tab=cash&section=payable');
  await p.waitForTimeout(1800);
  await p.getByRole('button', { name: `Ödə — ${CREW}` }).first().click();
  await p.waitForTimeout(1500);
  const r = await rows(p);
  show('B1 breakdown', r);
  const box = await p.evaluate(() => {
    const d = document.querySelector('[role="dialog"]');
    const b = d.getBoundingClientRect();
    return `${Math.round(b.width)}x${Math.round(b.height)}`;
  });
  show('B1 dialog box', box);
  const fresh = r.find((x) => /^(MS|SR)-/.test(x.doc));
  // Hover the description: the native tooltip is the title attribute.
  if (fresh) show('B2 new wage row', fresh);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);

  // Məsrəf / Sərmayə list rows of the new doc and of the seed Sİ-001.
  const doc = fresh?.doc ?? 'Sİ-001';
  for (const [tab, label] of [['opex', 'Məsrəf'], ['capex', 'Sərmayə']]) {
    await go(p, `/finance?tab=${tab}`);
    await p.waitForTimeout(1500);
    // The list opens on a date range: widen it so the October lines are listed.
    const from = p.locator('main input[type="date"]').first();
    if (await from.count()) await from.fill('2026-01-01');
    await p.waitForTimeout(1200);
    const lines = (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
    const at = lines.findIndex((x) => x.includes(doc));
    if (process.env.DEBUG_M) show(`M ${label} head`, { url: p.url(), lines: lines.slice(0, 40), hits: lines.filter((x) => /(MS|Sİ|SR)-[0-9]/.test(x)) });
    show(`M ${label} lines around ${doc}`, at >= 0 ? lines.slice(Math.max(0, at - 3), at + 6) : 'not listed');
  }

  await go(p, '/finance?tab=cash&section=today');
  await p.waitForTimeout(1500);
  const today = (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
  const i = today.findIndex((x) => x.includes(CREW));
  show('T «Bu gün» around the crew', i >= 0 ? today.slice(Math.max(0, i - 2), i + 6) : 'crew not listed');

  if (adv) {
    await go(p, '/finance?tab=cash&section=payable');
    await p.waitForTimeout(1500);
    await p.getByRole('button', { name: `Ödə — ${CREW}` }).first().click();
    await p.waitForTimeout(1200);
    const d = p.getByRole('dialog').last();
    const amount = d.locator('input[inputmode="decimal"]').first();
    await amount.fill('5000');
    const persons = d.getByPlaceholder('işçi axtar…');
    for (let k = 0; k < (await persons.count()); k++) {
      await persons.nth(k).click();
      await p.waitForTimeout(300);
      await p.getByRole('option').first().click();
      await p.waitForTimeout(300);
    }
    await p.waitForTimeout(800);
    await d.getByRole('button', { name: 'Ödənişi qeyd et' }).click();
    await p.waitForTimeout(1500);
    // The section is read once per mount: switch with its own button.
    await p.locator('main').getByRole('button', { name: /Alacaq — kənar/ }).first().click();
    await p.waitForTimeout(1500);
    const rl = (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
    const ri = rl.findIndex((x) => x.includes(CREW));
    show('A Alacaq list around the crew', ri >= 0 ? rl.slice(Math.max(0, ri - 2), ri + 6) : 'not listed');
    show('A buttons', await p.locator('main button').evaluateAll((b) => b.map((x) => x.getAttribute('aria-label') || x.innerText.trim()).filter((x) => /Həmyəli/.test(x))));
    await p.locator('main').getByRole('button', { name: new RegExp(`^${CREW}`) }).first().click();
    await p.waitForTimeout(1200);
    const det = await p.getByRole('dialog').last().innerText().catch(() => null);
    show('A Alacaq detail', det?.split('\n').map((x) => x.trim()).filter(Boolean));
  }
} finally {
  await browser.close();
}
