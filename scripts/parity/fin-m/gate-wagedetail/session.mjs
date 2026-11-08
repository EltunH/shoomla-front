// Gate finance-wage-record-detail, app in-session states (one page, no reload, so the MSW db keeps what was done):
//   day     Sİ-011 completed «Veriləcək» → a new MS wage record; its detail from the Məsrəf list;
//   piece   Sİ-015 (piece pay per tree) completed in crew mode, rows 1-3 «Veriləcək» → MS-n; its detail;
//   capex   Sİ-011 completed «Veriləcək» + «Bağ salınma işidir → Sərmayə» → SR-n; its detail from the Sərmayə list;
//   party   Kassa › Verəcək › «Həmyəlidən gələnlər» party breakdown → MS-021 item → its detail;
//   salary  «Maaş hesabla» one employee «Veriləcək» → MW-001; its detail.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-wagedetail/session.mjs
//          <width> <mode> [email]
import { chromium } from '@playwright/test';
import { readDetail } from './read.mjs';

const width = Number(process.argv[2] ?? 1280);
const mode = process.argv[3] ?? 'day';
const email = process.argv[4] ?? 'sahib@shoomla.az';
const APP = 'http://localhost:5173';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const go = (p, path) =>
  p.evaluate((path) => {
    history.pushState({}, '', path);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);

async function complete(p, no) {
  await p.locator('tr', { hasText: no }).first().getByRole('button', { name: 'Tamamla' }).click();
  await p.waitForTimeout(900);
  const d = p.getByRole('dialog').last();
  if (mode === 'piece') {
    await d.getByPlaceholder('məs. 250').fill('3');
    await d.locator('#work-complete-piece-rows').fill('1-3');
  } else await d.locator('input[inputmode="decimal"], input[type="number"]').first().fill('10');
  await p.waitForTimeout(400);
  const why = d.getByPlaceholder(/^Səbəb \* — məs\. yağış/);
  if (await why.count()) await why.fill('Gate yoxlaması');
  // The Operator gets no wage choice (it stays «Veriləcək»).
  const owed = d.getByRole('button', { name: /^Veriləcək — işçi borcu/ });
  if (await owed.count()) await owed.click();
  await p.waitForTimeout(200);
  if (mode === 'capex') await d.getByText('Bağ salınma işidir → Sərmayə.').click();
  const persons = d.getByPlaceholder('işçi axtar…');
  for (let i = 0; i < (await persons.count()); i++) {
    await persons.nth(i).click();
    await p.waitForTimeout(300);
    await p.getByRole('option').first().click();
    await p.waitForTimeout(300);
  }
  show('complete dialog before save', (await d.innerText()).split('\n').filter(Boolean).slice(0, 6));
  await d.getByRole('button', { name: 'İşi tamamla' }).click();
  await p.waitForTimeout(1500);
  show('row after complete', await p.locator('tr', { hasText: no }).first().innerText().catch(() => null));
  if (await p.getByRole('dialog').count()) show('complete dialog still open', (await p.getByRole('dialog').last().innerText()).split('\n').filter(Boolean).slice(0, 40));
}

async function openDoc(p, doc) {
  const btn = p.getByRole('button', { name: `${doc} — ətraflı bax` }).first();
  if (!(await btn.count())) return show(`${doc} row`, 'not found');
  await btn.click();
  await p.waitForTimeout(900);
  show(`${doc} detail`, await readDetail(p));
  await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).last().click();
  await p.waitForTimeout(400);
}

const browser = await chromium.launch();
try {
  const p = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  await p.goto(`${APP}/field-work`);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  if (mode === 'day' || mode === 'capex' || mode === 'piece') {
    const tabKey = mode === 'capex' ? 'capex' : 'opex';
    // The seed's docs (opening the list before the completion would cache it).
    const before = ['MS-001', 'MS-002', 'MS-003', 'MS-004', 'MS-005', 'MS-006', 'MS-007', 'MS-021', 'MS-022', 'MS-023', 'MS-024', 'MS-025', 'MS-027', 'MS-037', 'MS-038', 'SR-001'];
    const clear = p.getByRole('button', { name: 'Təmizlə', exact: true });
    if (await clear.count()) await clear.first().click();
    await p.waitForTimeout(500);
    await complete(p, mode === 'piece' ? 'Sİ-015' : 'Sİ-011');
    // The field-work detail's wage line (P:4538): text only on both sides.
    await go(p, `/finance?tab=${tabKey}`);
    await p.waitForTimeout(1800);
    // Each group lists its first rows: open every «Daha N göstər».
    for (let i = 0; i < 6; i++) {
      const more = p.locator('main').getByRole('button', { name: /^Daha \d+ göstər/ });
      if (!(await more.count())) break;
      await more.first().click();
      await p.waitForTimeout(1000);
    }
    const docs = await p.locator('main').evaluate((m) => [...new Set(m.innerText.match(/(MS|SR)-\d{3}/g) ?? [])]);
    show('docs', docs);
    const mainLines = (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
    show('lines 26-27.10 / more', mainLines.filter((x) => /2[67]\.10\.2026|Daha çox|Növbəti|səhifə/.test(x)).slice(0, 20));
    const fresh = docs.filter((d) => !before.includes(d));
    show('fresh', fresh);
    const src = mode === 'piece' ? 'Sİ-015' : 'Sİ-011';
    const rows = await p.locator('main tr', { hasText: src }).evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 160)));
    show(`rows of ${src}`, rows);
    for (const r of rows) {
      const doc = r.match(/(MS|SR)-\d{3}/)?.[0];
      if (doc && !fresh.includes(doc)) fresh.push(doc);
    }
    for (const doc of fresh) await openDoc(p, doc);
  }
  if (mode === 'party') {
    await go(p, '/finance?tab=cash&section=payable');
    await p.waitForTimeout(1800);
    await p.locator('main').getByRole('button', { name: /^Həmyəlidən gələnlər/ }).first().click();
    await p.waitForTimeout(1500);
    const dlg = p.getByRole('dialog').last();
    show('party dialog', (await dlg.innerText()).split('\n').filter(Boolean).slice(0, 30));
    const item = dlg.getByRole('button', { name: /MS-021/ }).first();
    if (await item.count()) {
      await item.click();
      await p.waitForTimeout(1000);
      show('MS-021 from party', await readDetail(p));
    } else show('party item MS-021', 'no button');
  }
  if (mode === 'salary') {
    await go(p, '/finance?tab=opex');
    await p.waitForTimeout(1800);
    await p.getByRole('button', { name: 'Maaş hesabla' }).or(p.getByRole('button', { name: /maaş/i })).first().click();
    await p.waitForTimeout(1200);
    const d = p.getByRole('dialog').last();
    const boxes = d.getByRole('checkbox');
    for (let i = (await boxes.count()) - 1; i >= 1; i--) await boxes.nth(i).click();
    await d.getByRole('button', { name: 'Veriləcək', exact: true }).click();
    await p.waitForTimeout(300);
    const early = d.getByRole('textbox', { name: 'Səbəb (məcburi)' });
    if (await early.count()) await early.fill('tez yazılır');
    const person = d.getByPlaceholder('işçi axtar…');
    if (await person.count()) {
      await person.first().click();
      await p.waitForTimeout(300);
      await p.getByRole('option').first().click();
    }
    await p.waitForTimeout(1200);
    show('salary save enabled', await d.getByRole('button', { name: 'Təsdiqlə' }).isEnabled());
    await d.getByRole('button', { name: 'Təsdiqlə' }).click();
    await p.waitForTimeout(1500);
    show('after salary save', (await p.locator('body').innerText()).split('\n').filter((x) => /maaş qeydi|MW-|xəta|Xəta/.test(x)).slice(0, 6));
    if (await p.getByRole('dialog').count()) await p.keyboard.press('Escape');
    await p.waitForTimeout(500);
    for (let i = 0; i < 6; i++) {
      const more = p.locator('main').getByRole('button', { name: /^Daha \d+ göstər/ });
      if (!(await more.count())) break;
      await more.first().click();
      await p.waitForTimeout(1000);
    }
    await openDoc(p, 'MW-001');
  }
} finally {
  await browser.close();
}
