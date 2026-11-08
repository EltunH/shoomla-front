// Gate finance-maya-wage-records on the app (MSW seed, Sahib, Quba Bağı): Maliyyə › Maya dəyəri › Xərc-izahat rows of
// the wage records «Əmək (avto — iş haqqı)»: all rows, search «avto» / «iş haqqı» / a party, a wage row's line modal and
// «Tam qeydə bax», the category bars and the «Hədəfli» tip. Also the raw /maya/explain answer for the wage records.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-mayawage/app.mjs [width]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const p = await context.newPage();
  const answers = [];
  p.on('response', async (res) => {
    if (/\/finance\/maya\/explain/.test(res.url()) && res.ok()) answers.push(await res.json().catch(() => null));
  });
  await p.goto('http://localhost:5173/finance?tab=cost-price');
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(2000);
  const card = () =>
    p.evaluate(() => {
      const c = [...document.querySelectorAll('section')].find((e) => /Xərc-izahat — qeyd-qeyd/.test(e.innerText));
      return c ? c.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : null;
    });
  const rows = () =>
    p.evaluate(() =>
      [...document.querySelectorAll('section button[title]')]
        .filter((b) => /^Ətraflı bax — ümumi|^Bölgünü aç/.test(b.title))
        .map((b) => b.innerText.replace(/\n/g, ' | ')),
    );
  const c0 = await card();
  show('A0 head', c0?.slice(0, 3));
  const all = await rows();
  show('A0 rows', all.length);
  show('A0 wage rows', all.filter((r) => /avto — iş haqqı/.test(r)));
  const last = answers.at(-1);
  show(
    'A0 raw wage records',
    last?.data?.records
      ?.filter((r) => /avto/.test(r.description))
      .map((r) => ({ doc: r.docNo, date: r.businessDate, party: r.partyName, by: r.assignedByName, paid: r.paidByName, full: r.fullAmount, amt: r.amount, lines: r.lines.map((l) => `${l.parcelName}|${l.varietyName}|${l.type}|${l.sharePercent}|${l.amount}|crew=${l.crew.length}`) })),
  );
  const q = p.getByPlaceholder('axtar: tərəf, sənəd №, təsvir');
  for (const term of ['avto', 'iş haqqı', 'Həmyəli', 'Əmək']) {
    await q.fill(term);
    await p.waitForTimeout(900);
    const c = await card();
    show(`A1 search «${term}» count`, c?.find((t) => /qeyd · .* bölgü sətri/.test(t)));
    show(`A1 search «${term}» rows`, (await rows()).slice(0, 3));
  }
  await q.fill('');
  await p.waitForTimeout(900);
  // Open the first wage row (or its first part) and read the line modal.
  const wageRow = p.locator('section button[title]').filter({ hasText: 'avto — iş haqqı' }).first();
  if (await wageRow.count()) {
    const title = await wageRow.getAttribute('title');
    await wageRow.click();
    await p.waitForTimeout(400);
    if (/^Bölgünü aç/.test(title ?? '')) {
      await p.locator('button[title="Ətraflı bax — bu hissənin bölgü qaydası"]').first().click();
      await p.waitForTimeout(400);
    }
    const dlg = p.getByRole('dialog');
    show('A2 wage line modal', (await dlg.innerText()).split('\n').map((t) => t.trim()).filter(Boolean));
    await dlg.getByRole('button', { name: 'Tam qeydə bax' }).click().catch((e) => show('A3 click err', String(e).slice(0, 80)));
    await p.waitForTimeout(1500);
    show('A3 after Tam qeydə bax', (await p.getByRole('dialog').last().innerText().catch(() => 'none')).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 30));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
  } else show('A2', 'no wage row');
  show('A4 category bars', await p.evaluate(() => [...document.querySelectorAll('button[title="Bu kateqoriyanın qeydlərini aç"]')].map((b) => b.innerText.replace(/\n/g, ' | '))));
  await context.close();
} finally {
  await browser.close();
}
