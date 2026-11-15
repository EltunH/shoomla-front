// S3 F1c inventory draft / own live run: which orchards the Ziyan journal and the materials stock reads cover, per demo
// user. Opens «Maliyyə › Ziyan» and «Materiallar & Anbar» on the app and logs every mock read of those screens
// (`/finance/write-offs`, `/materials/stock`, `/materials/field`, `/materials/stock-summary`, `/materials/batches`,
// `/stock-disposals`): status, farmId asked, row count, farm ids / names in the rows. Plus the visible empty texts.
// Read-only. Usage: node scripts/parity/s3-f1/scope-app.mjs [width] [email ...]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const emails = process.argv.slice(3).length
  ? process.argv.slice(3)
  : ['sahib@shoomla.az', 'sezon@shoomla.az', 'teskilat@shoomla.az', 'sezonbaxis@shoomla.az'];
const RX = /\/(finance\/write-offs|materials\/(stock|field|stock-summary|batches)|stock-disposals)(\?|$)/;
const browser = await chromium.launch();

const summary = (body) => {
  const data = body?.data;
  const rows = Array.isArray(data) ? data : (data?.rows ?? data?.items ?? null);
  if (data?.stats) return { rowCount: data.stats.rowCount, value: data.stats.value, months: data.months?.length };
  if (!Array.isArray(rows)) return { keys: data ? Object.keys(data).slice(0, 8) : null };
  const farms = [...new Set(rows.map((r) => r.farmId ?? r.farmName ?? '-'))];
  return { rows: rows.length, farms };
};

for (const email of emails) {
  const p = await openApp(browser, '/', width, 900, email);
  const log = [];
  p.on('response', async (res) => {
    const url = new URL(res.url());
    if (!RX.test(url.pathname + (url.search ? '?' : ''))) return;
    let body = null;
    try { body = await res.json(); } catch { /* not json */ }
    log.push(`${res.status()} ${url.pathname} farmId=${url.searchParams.get('farmId') ?? '(all)'} ${JSON.stringify(summary(body))}`);
  });
  for (const path of ['/finance?tab=write-offs', '/materials']) {
    await p.goto(`http://localhost:5173${path}`);
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(1200);
    const head = await p.evaluate(() => document.querySelector('header')?.innerText.replace(/\s+/g, ' ').slice(0, 40));
    console.log(`== ${email} ${path} header: ${head}`);
    // «Bütün bağlar» when the user has it (teskilat@ / bos@): the same reads without a farmId.
    const switcher = p.getByRole('button', { name: /(Quba Bağı|Şamaxı Bağı|Sezon Bağı|Böyük Bağ|Test Bağı)/ }).first();
    if (await switcher.count()) {
      await switcher.click();
      const all = p.getByText('Bütün bağlar', { exact: true }).last();
      if (await all.isVisible().catch(() => false)) {
        await all.click();
        await p.waitForLoadState('networkidle');
        await p.waitForTimeout(1200);
        console.log(`== ${email} ${path} «Bütün bağlar» picked (kept for the next path)`);
      } else await p.keyboard.press('Escape');
    }
  }
  for (const l of log) console.log(l);
  await p.context().close();
}
await browser.close();
