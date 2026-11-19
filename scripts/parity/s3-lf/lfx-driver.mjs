// Group LF pre-gate reader check, item 3 (LF3 driver days, sahib@, one page): a plan of today on Quba with the MTZ-82
// and Elnur Məmmədov as driver, then «Tamamla», then today's attendance without Elnur (a completed line has no cancel:
// only a pending plan is cancelled, and a pending plan counts nothing, S-1).
// After each step the November staff sheet (rows, today's day row, Elnur's month modal), the tabel CSV rows of today,
// and the money readers that do not take the driver's days (Kassa rows of the line, Məsrəf «Aylıq maaşlar» and
// «Maaş hesabla»). Then the Operator's sheet (a new page: the seed, read only).
// Usage: node scripts/parity/s3-lf/lfx-driver.mjs [width=1280] > <outside the repo>
import { chromium, closeAll, dlg, exportRows, financeTab, mainLines, show, spa, start, step, toasts, wait } from './lfx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const TODAY = '19.11.2026';
let docNo = '';

async function attendanceTab(p) {
  await spa(p, '/field-work');
  await p.getByRole('button', { name: 'Davamiyyət tabeli' }).first().click();
  await wait(p, 1300);
}
async function sheet(p, tag) {
  await attendanceTab(p);
  const l = await mainLines(p);
  const i = l.findIndex((t) => /^Daimi işçilər/.test(t));
  const j = l.findIndex((t) => /^Günəmuzd —/.test(t));
  show(`${tag} staff rows`, l.slice(i + 2, j).join(' ¦ '));
  const k = l.findIndex((t) => t === TODAY);
  show(`${tag} day ${TODAY}`, k < 0 ? null : l.slice(k, k + 5));
  const driver = p.locator('main button[title="İştirak etdiyi iş qeydləri"]').filter({ hasText: 'Elnur Məmmədov' }).first();
  if (await driver.count()) {
    await driver.click();
    await wait(p, 700);
    show(`${tag} Elnur modal`, (await mainLines(p, 'dialog')).filter((t) => /Sİ-|\.2026/.test(t)));
    show(`${tag} Elnur cells`, await p.evaluate(() => [...document.querySelectorAll('[role=dialog] [role=img]')].filter((c) => c.title !== '—').map((c) => `${c.innerText} ${c.title}`)));
    await closeAll(p);
  }
}
async function readers(p, tag) {
  await step(`${tag} sheet`, () => sheet(p, tag));
  await step(`${tag} tabel csv`, async () => {
    await attendanceTab(p);
    const r = await exportRows(p, 'tabel');
    show(`${tag} tabel today`, (r.rows ?? []).filter((x) => x.includes(TODAY)));
    await closeAll(p);
  });
  await step(`${tag} kassa`, async () => {
    await financeTab(p, width, 'Kassa');
    show(`${tag} kassa line`, docNo ? (await mainLines(p)).filter((t) => t.includes(docNo)).slice(0, 4) : null);
  });
  await step(`${tag} salary`, async () => {
    await financeTab(p, width, 'Məsrəf');
    show(`${tag} Aylıq maaşlar`, (await mainLines(p)).filter((t) => /aylıq işçi ·/.test(t)));
    await p.getByRole('button', { name: 'Maaş hesabla' }).first().click();
    await wait(p, 1200);
    show(`${tag} Maaş hesabla`, (await mainLines(p, 'dialog')).filter((t) => /Elnur|gün|ay/.test(t)).slice(0, 8));
    await closeAll(p);
  });
}
const pickFirst = async (p, input) => {
  await input.click();
  await wait(p, 300);
  await p.locator('[role="listbox"] > [role="option"]:visible').first().click();
  await wait(p, 300);
};

try {
  const p = await start(browser, '/field-work', width);
  await readers(p, 'S-0');
  await step('W-1 plan today with driver', async () => {
    await spa(p, '/field-work');
    await p.getByRole('button', { name: 'Yeni iş qeydi' }).first().click();
    await wait(p, 1500);
    await dlg(p).getByLabel(/^Texnika/).selectOption({ label: 'Belarus MTZ-82 (Traktor)' });
    await wait(p, 800);
    const driver = dlg(p).getByLabel(/^Sürücü/).first();
    show('W-1 driver options', await driver.evaluate((s) => (s.options ? [...s.options].map((o) => o.text) : s.value)).catch(() => 'no driver select'));
    if (await driver.count()) await driver.selectOption({ label: 'Elnur Məmmədov' }).catch(() => {});
    await dlg(p).getByPlaceholder('iş növü axtar…').first().fill('Budama');
    await wait(p, 400);
    await p.getByRole('option', { name: /^Budama/ }).first().click();
    await wait(p, 400);
    await dlg(p).getByLabel('Gündəlik qiymət, ₼').first().fill('25');
    await wait(p, 1200);
    await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(p, 1800);
    const shown = await toasts(p);
    docNo = /Sİ-\d+/.exec(shown.join(' '))?.[0] ?? '';
    show('W-1 toasts', shown);
    if (await dlg(p).count()) show('W-1 left open', (await mainLines(p, 'dialog')).filter((t) => /məcburi|seçin|yazın|olmaz|xəta|Sürücü/i.test(t)).slice(0, 8));
  });
  await closeAll(p);
  await step('W-1 docNo', async () => {
    if (docNo) return;
    await spa(p, '/field-work');
    await p.getByRole('button', { name: 'Jurnal' }).first().click();
    await wait(p, 900);
    docNo = (await mainLines(p)).map((t) => /Sİ-\d+/.exec(t)?.[0]).filter(Boolean).sort().at(-1) ?? '';
    show('W-1 newest doc', docNo);
  });
  await readers(p, 'S-1 planned');
  await step('W-2 complete', async () => {
    await spa(p, '/field-work');
    await p.getByRole('button', { name: 'Jurnal' }).first().click();
    await wait(p, 900);
    const row = p.locator('main tr, main li').filter({ hasText: docNo }).first();
    await row.getByRole('button', { name: 'Tamamla' }).first().click();
    await wait(p, 1500);
    show('W-2 head', (await mainLines(p, 'dialog')).slice(0, 2));
    await dlg(p).getByLabel(/^Axşam: faktiki kəmiyyət/).fill('10');
    await pickFirst(p, dlg(p).getByLabel(/^Tapşırıq verən/));
    await pickFirst(p, dlg(p).getByLabel(/^Ödəyən/));
    const hours = dlg(p).getByLabel(/^Motor-saat/);
    if (await hours.count()) await hours.fill('6');
    await wait(p, 1200);
    show('W-2 driver lines', (await mainLines(p, 'dialog')).filter((t) => /Elnur|Sürücü|sürücü/.test(t)).slice(0, 6));
    await dlg(p).getByRole('button', { name: 'İşi tamamla' }).click();
    await wait(p, 2000);
    // A fact below the norm asks for a reason first (R-07f).
    const reason = dlg(p).locator('[name="belowNormReason"]');
    if (await reason.count()) {
      await reason.fill('yoxlama üçün');
      await dlg(p).getByRole('button', { name: 'İşi tamamla' }).click();
      await wait(p, 2000);
    }
    show('W-2 toasts', await toasts(p));
    if (await dlg(p).count()) show('W-2 left open', (await mainLines(p, 'dialog')).filter((t) => /məcburi|seçin|yazın|olmaz|xəta/i.test(t)).slice(0, 8));
  });
  await closeAll(p);
  await readers(p, 'S-2 completed');
  await step('W-3 attendance without Elnur', async () => {
    await attendanceTab(p);
    await p.getByRole('button', { name: 'Davamiyyət yaz' }).first().click();
    await wait(p, 1300);
    await dlg(p).getByLabel(/^işçi axtar və seç/).fill('Elnur');
    await wait(p, 500);
    const elnur = dlg(p).locator('button[aria-pressed]').filter({ hasText: 'Elnur Məmmədov' }).first();
    show('W-3 Elnur pressed before', await elnur.getAttribute('aria-pressed'));
    await elnur.click();
    await wait(p, 500);
    show('W-3 Elnur pressed after', await elnur.getAttribute('aria-pressed').catch(() => 'gone'));
    await dlg(p).getByRole('button', { name: 'Saxla', exact: true }).last().click();
    await wait(p, 1800);
    show('W-3 toasts', await toasts(p));
    if (await dlg(p).count()) show('W-3 left open', (await mainLines(p, 'dialog')).slice(-8));
  });
  await closeAll(p);
  await readers(p, 'S-3 attendance');
  await step('W-4 completed line actions', async () => {
    await spa(p, '/field-work');
    await p.getByRole('button', { name: 'Jurnal' }).first().click();
    await wait(p, 900);
    const row = p.locator('main tr, main li').filter({ hasText: docNo }).first();
    show('W-4 row buttons', await row.locator('button').evaluateAll((b) => b.map((x) => x.getAttribute('aria-label') ?? x.innerText)));
    // Only a pending plan has «ləğv et» (fieldWork.cancel «Səhər planını ləğv et?»): a completed line keeps its days.
    show('W-4 completed row has a cancel', await row.getByRole('button', { name: /ləğv et$/ }).count());
  });
  show('alive', await p.evaluate(() => window.__alive === 1));
  await p.context().close();
  const op = await start(browser, '/field-work', width, 'operator@shoomla.az');
  await step('O-1 operator', () => sheet(op, 'O-1 operator'));
} finally {
  await browser.close();
}
