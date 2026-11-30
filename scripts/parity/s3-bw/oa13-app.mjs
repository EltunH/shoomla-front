// Phase OA slice OA13 (owner Q542 b, Z-17 b, 2026-11-30): the party import preview keeps the prototype's row rules
// (name 2 .. 120, the phone, a name of another party type = XƏTA) on top of the backend's dry run (BR-76). Measured on
// http://localhost:5173 (dev server: npx vite) as the Sahib: Müştərilər, Təchizatçılar and Torpaq sahibləri › İmport
// with pasted rows (az), Müştərilər in en; the preview's counts and rows, «Yaz» state, the dry-run POST keys and the
// parties read, /v1 answers >= 400, console errors, page overflow with the dialog open.
// Usage: node scripts/parity/s3-bw/oa13-app.mjs [width] > scripts/parity/s3-bw/out/oa13-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const HEAD = 'Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd';

const runs = [
  {
    tab: 'customers',
    lang: 'az',
    text: [HEAD, 'C;;', 'Ab;;', `${'N'.repeat(121)};;`, 'Tel Az;;050 1', 'Tel Uzun;;+994 50 123 45 67 89 00 11', 'Tel Yaxşı;;+994 (12) 555-10-21', 'AgroKimya MMC;;', 'quba bələdiyyəsi;;', 'BAKI MARKETLƏRİ ASC;;', 'OA13 Yeni Alıcı;;'].join('\n'),
  },
  { tab: 'suppliers', lang: 'az', text: 'Ad;Növ\nBakı Marketləri ASC;\nYara Azerbaijan;Gübrə\nOA13 Satıcı;Ting' },
  { tab: 'landowners', lang: 'az', text: 'Ad;Telefon\nAraz Market ASC;\nOA13 Sahib;050 222 33 44' },
  { tab: 'customers', lang: 'en', text: [HEAD, 'C;;', 'Tel Az;;050 1', 'AgroKimya MMC;;', 'OA13 New Buyer;;'].join('\n') },
];

for (const { tab, lang, text } of runs) {
  const page = await openApp(browser, `/registry/${tab}`, width);
  const errors = [];
  const bad = [];
  const sent = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (r.method() === 'POST' && url.pathname.endsWith('/v1/imports/parties')) {
      const body = JSON.parse(r.postData() ?? '{}');
      sent.push(`POST imports/parties keys=${Object.keys(body).sort().join(',')} dryRun=${body.dryRun}`);
    }
    if (r.method() === 'GET' && url.pathname.endsWith('/v1/parties') && !url.searchParams.has('type')) sent.push(`GET parties ${url.search}`);
  });
  page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
  if (lang !== 'az') {
    await page.evaluate((language) => {
      localStorage.setItem('shoomla.language', JSON.stringify({ state: { language }, version: 1 }));
    }, lang);
    await page.reload();
  }
  await page.waitForLoadState('networkidle');
  console.log(`== sahib@ ${tab} ${lang} @${width}`);
  await page.getByRole('button', { name: lang === 'az' ? 'İmport' : 'Import' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await dialog.getByRole('textbox').fill(text);
  await page.waitForTimeout(2500);
  const preview = await dialog.evaluate((root) => {
    const list = root.querySelector('ul, ol');
    const items = list ? [...list.querySelectorAll('li')].map((li) => [...li.children].map((cell) => cell.textContent).join(' ')) : [];
    const counts = [...root.querySelectorAll('*')].map((el) => el.textContent).find((value) => /^\d+ (yeni|new) · /.test(value ?? '')) ?? null;
    return { counts, items };
  });
  show('counts', preview.counts);
  for (const item of preview.items) console.log(`  ${item}`);
  const save = dialog.getByRole('button', { name: /^(Yaz|Write) — / });
  show('save', { text: await save.textContent(), enabled: await save.isEnabled() });
  show('overflow (dialog open)', await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
  show('requests', [...new Set(sent)]);
  show('/v1 >= 400', [...new Set(bad)]);
  show('console errors', errors);
  await page.context().close();
}
await browser.close();
