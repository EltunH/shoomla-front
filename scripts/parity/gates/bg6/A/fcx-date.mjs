// Group FC pre-gate reader check, item 1 (FC1 date fix, sahib@, Quba Bağı, one page per part): a record's date is
// fixed in its detail, then every reader of the business date outside the slice is read: Məsrəf / Gəlir / Sərmayə rows
// and the period filter, «Ümumi məsrəf» by year, the Kassa journal, party balances and their detail lines, Maya
// explain «Tarix», Göndərmələr and the load card, the wage record (its void twin MS-061, the worker balance, the
// field-work journal day), and the `fin` / `mayaiz` export rows.
// Gate BG6 checker A copy (lock launch). Usage: node scripts/parity/gates/bg6/A/fcx-date.mjs [width=1280] [expense|wage|sale] > <outside the repo>
import {
  chromium, dlg, exportRows, financeTab, fixDate, navTo, openRecord, rowsWith, search, show, start, step, wait,
} from '../../../s3-fc/fcx-lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'expense';
const browser = await launch();
const period = async (p, from, to) => {
  await p.getByLabel('Başlanğıc tarix', { exact: true }).first().fill(from);
  await p.getByLabel('Son tarix', { exact: true }).first().fill(to);
  await wait(p, 1000);
};
const mainLines = (p, rx) => p.locator('main').innerText().then((t) => t.split('\n').map((x) => x.trim()).filter((x) => rx.test(x)));
/** Kassa › «Verəcək — kənar»: the payable rows of a party (no detail dialog there: late chip, schedule, last date). */
const payable = async (p, party) => {
  await financeTab(p, width, 'Kassa');
  await p.locator('main button', { hasText: 'Verəcək — kənar' }).first().click();
  await wait(p, 1000);
  return p.locator('main div.border-t').filter({ hasText: party }).evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
};
const balanceDetail = async (p, party, rx) => {
  await financeTab(p, width, 'Kassa');
  await p.locator('main button', { hasText: 'Alacaq — kənar' }).first().click();
  await wait(p, 1000);
  const rows = await rowsWith(p, party);
  await p.getByRole('button', { name: `${party} — detallar` }).first().click();
  await wait(p, 900);
  const detail = (await dlg(p).innerText()).split('\n').map((x) => x.trim()).filter((x) => rx.test(x));
  await p.keyboard.press('Escape');
  await wait(p, 400);
  return { rows, detail };
};

try {
  const p = await start(browser, '/finance', width);
  if (part === 'expense') {
    await financeTab(p, width, 'Məsrəf');
    await step('E-0 before', async () => {
      show('E-0 summary', await mainLines(p, /Ümumi məsrəf|^20\d\d$|₼$/).then((l) => l.slice(0, 6)));
      await period(p, '2025-12-01', '2025-12-31');
      show('E-0 Dec 2025 rows', (await rowsWith(p, 'MS-')).length);
      await p.getByRole('button', { name: 'Təmizlə' }).first().click().catch(() => {});
      await wait(p, 800);
    });
    await step('E-1 MS-003 → 2025-12-20', async () => {
      await openRecord(p, 'MS-003');
      show('E-1 save', await fixDate(p, '2025-12-20'));
      await search(p, '');
      await period(p, '2025-12-01', '2025-12-31');
      show('E-1 Dec 2025 rows', await rowsWith(p, 'MS-', 120));
      await period(p, '2026-09-01', '2026-09-30');
      show('E-1 Sep 2026 has MS-003', (await rowsWith(p, 'MS-003')).length);
      await p.getByRole('button', { name: 'Təmizlə' }).first().click().catch(() => {});
      await wait(p, 800);
      show('E-1 summary', await mainLines(p, /Ümumi məsrəf|^20\d\d$|₼$/).then((l) => l.slice(0, 6)));
      const year = p.locator('main select').filter({ has: p.locator('option', { hasText: '2025' }) }).first();
      show('E-1 year options', await year.locator('option').allInnerTexts().catch(() => null));
    });
    await step('E-2 MS-001 → 2026-10-03', async () => {
      await openRecord(p, 'MS-001');
      show('E-2 save', await fixDate(p, '2026-10-03'));
      await financeTab(p, width, 'Kassa');
      show('E-2 kassa MS-001 / MS-003', [...(await rowsWith(p, 'MS-001', 120)), ...(await rowsWith(p, 'MS-003', 120))]);
      await financeTab(p, width, 'Maya');
      const q = p.getByLabel(/Qeyd axtar|axtar/).last();
      if (await q.count()) { await q.fill('MS-001'); await wait(p, 900); }
      show('E-2 maya explain MS-001', await mainLines(p, /· MS-001\b/));
      const iz = await exportRows(p, 'mayaiz');
      show('E-2 mayaiz MS-001', iz.rows?.filter((r) => r.includes('"MS-001"')).map((r) => r.split(';').slice(0, 3).join(';')));
    });
    await step('E-3 MS-004 → 2026-06-01 (Yara Azerbaijan, owed)', async () => {
      await financeTab(p, width, 'Məsrəf');
      await openRecord(p, 'MS-004');
      show('E-3 save', await fixDate(p, '2026-06-01'));
      show('E-3 payable', await payable(p, 'Yara Azerbaijan'));
    });
    await step('E-4 fin export rows', async () => {
      await financeTab(p, width, 'Məsrəf');
      const fin = await exportRows(p, 'fin');
      show('E-4 fin hint', fin.hint);
      show('E-4 fin rows', fin.rows?.length);
      show('E-4 fin MS-001/3/4', fin.rows?.filter((r) => /"MS-00[134]"/.test(r)).map((r) => r.split(';').slice(0, 3).join(';')));
    });
  }
  if (part === 'wage') {
    await financeTab(p, width, 'Məsrəf');
    await step('W-0 before', async () => {
      await search(p, 'MS-0');
      show('W-0 MS-037 / MS-061', [...(await rowsWith(p, 'MS-037', 90)), ...(await rowsWith(p, 'MS-061', 90))]);
      show('W-0 payable', await payable(p, 'Qonaqkənddən'));
      await financeTab(p, width, 'Məsrəf');
    });
    await step('W-1 MS-037 → 2026-10-01', async () => {
      await openRecord(p, 'MS-037');
      show('W-1 save', await fixDate(p, '2026-10-01'));
      await search(p, 'MS-0');
      show('W-1 MS-037 / MS-061', [...(await rowsWith(p, 'MS-037', 90)), ...(await rowsWith(p, 'MS-061', 90))]);
      show('W-1 payable', await payable(p, 'Qonaqkənddən'));
      await navTo(p, width, '/field-work');
      const jt = p.locator('main').getByRole('tab', { name: 'Jurnal', exact: true });
      await ((await jt.count()) ? jt : p.locator('main').getByRole('button', { name: 'Jurnal', exact: true })).first().click();
      await wait(p, 1000);
      await wait(p, 1500);
      const days = p.locator('main input[type="date"]');
      if ((await days.count()) >= 2) { await days.nth(0).fill('2026-10-18'); await days.nth(1).fill('2026-10-18'); await wait(p, 1200); }
      const fw =(await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
      const at = fw.findIndex((x) => /Sİ-017/.test(x));
      show('W-1 field-work Sİ-017', at < 0 ? fw.filter((x) => /Sİ-\d|\d\d\.\d\d\.\d{4}/.test(x)).slice(0, 12) : fw.slice(Math.max(0, at - 2), at + 3));
    });
  }
  if (part === 'sale') {
    await step('S-1 GS-002 → 2026-09-27 (nisyə, load)', async () => {
      await financeTab(p, width, 'Gəlir');
      await openRecord(p, 'GS-002', { find: false });
      show('S-1 save', await fixDate(p, '2026-09-27'));
      show('S-1 Gəlir row', await rowsWith(p, 'GS-002', 140));
      show('S-1 balance', await balanceDetail(p, 'Aaf Meyvə MMC', /GS-002|\d\d\.\d\d\.\d{4}|gecikib/));
      await financeTab(p, width, 'Göndərmələr');
      show('S-1 loads row', await rowsWith(p, 'GS-002', 160));
      await p.getByRole('button', { name: /GS-002/ }).first().click();
      await wait(p, 900);
      show('S-1 load card', (await dlg(p).innerText()).split('\n').filter((x) => /GS-002|\d\d\.\d\d\.\d{4}/.test(x)).slice(0, 4));
      await p.keyboard.press('Escape');
      await wait(p, 400);
    });
    await step('S-2 GS-001 → 2026-10-05 (paid)', async () => {
      await financeTab(p, width, 'Gəlir');
      await openRecord(p, 'GS-001', { find: false });
      show('S-2 save', await fixDate(p, '2026-10-05'));
      await financeTab(p, width, 'Kassa');
      show('S-2 kassa', await rowsWith(p, 'GS-001', 120));
    });
    await step('S-3 SR-001 → 2026-10-06', async () => {
      await financeTab(p, width, 'Sərmayə');
      await openRecord(p, 'SR-001', { find: false });
      show('S-3 save', await fixDate(p, '2026-10-06'));
      show('S-3 Sərmayə row', await rowsWith(p, 'SR-001', 120));
      await financeTab(p, width, 'Kassa');
      show('S-3 kassa', await rowsWith(p, 'SR-001', 120));
      const fin = await exportRows(p, 'fin');
      show('S-3 fin GS-001/2 SR-001', fin.rows?.filter((r) => /"(GS-00[12]|SR-001)"/.test(r)).map((r) => r.split(';').slice(0, 3).join(';')));
    });
  }
  show('alive', await p.evaluate(() => window.__alive === 1));
} finally {
  await browser.close();
}
