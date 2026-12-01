// Gate BG1b round 1, checker F: oa-small-slices.md OA13 S13-1 .. S13-18 on the app (Q542 b, Z-17 b, BR-76). Party
// import preview with pasted rows: counts, rows, «Yaz» state, requests, /v1 >= 400, console, overflow; İmport for
// baxis@ / menecer@ / muhasib@.
// Usage: node scripts/parity/gates/bg1b/F-oa13-app.mjs [width] > scripts/parity/gates/bg1b/out/F-oa13-app-<width>.txt
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const HEAD = 'Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd';
const runs = [
  { tab: 'customers', lang: 'az', text: [HEAD, 'C;;', 'Ab;;', `${'N'.repeat(121)};;`, `${'M'.repeat(120)};;`, `${'K'.repeat(201)};;`, ';;;;;bir qeyd', 'Tel Az;;050 1', 'Tel Herf;;abc 1234567', 'Tel Uzun;;+994 50 123 45 67 89 00 11', 'Tel Yaxşı;;+994 (12) 555-10-21', 'Tel Yaxşı2;;050 123 45 67', 'AgroKimya MMC;;', 'quba bələdiyyəsi;;', 'BAKI MARKETLƏRİ ASC;;', 'Fermer Kooperativi;;', 'F13 Yeni Alıcı;;', 'F13 Yeni Alıcı;;'].join('\n') },
  { tab: 'customers', lang: 'az', text: [HEAD, 'F13 Bir;;', 'F13 İki;;', 'BAKI MARKETLƏRİ ASC;;'].join('\n') },
  { tab: 'suppliers', lang: 'az', text: 'Ad;Növ\nBakı Marketləri ASC;\nYara Azerbaijan;Gübrə\nF13 Satıcı;Ting' },
  { tab: 'landowners', lang: 'az', text: 'Ad;Telefon\nAraz Market ASC;\nF13 Sahib;050 222 33 44' },
  { tab: 'customers', lang: 'en', text: [HEAD, 'C;;', `${'N'.repeat(121)};;`, 'Tel Az;;050 1', 'AgroKimya MMC;;', 'F13 New Buyer;;'].join('\n') },
];

const browser = await launchLocked();
try {
  for (const { tab, lang, text } of runs) {
    const page = await openApp(browser, `/registry/${tab}`, width);
    const errors = [];
    const bad = [];
    const sent = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 160)));
    page.on('request', (r) => {
      const url = new URL(r.url());
      if (r.method() === 'POST' && url.pathname.endsWith('/v1/imports/parties')) { const b = JSON.parse(r.postData() ?? '{}'); sent.push(`POST imports keys=${Object.keys(b).sort().join(',')} dryRun=${b.dryRun}`); }
      if (r.method() === 'GET' && url.pathname.endsWith('/v1/parties') && !url.searchParams.has('type')) sent.push(`GET parties ${url.search}`);
    });
    page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
    if (lang !== 'az') {
      await page.evaluate((language) => localStorage.setItem('shoomla.language', JSON.stringify({ state: { language }, version: 1 })), lang);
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
      const items = list ? [...list.querySelectorAll('li')].map((li) => [...li.children].map((c) => c.textContent).join(' ').slice(0, 170)) : [];
      const counts = [...root.querySelectorAll('*')].map((el) => el.textContent).find((v) => /^\d+ (yeni|new) · /.test(v ?? '')) ?? null;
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
  for (const email of ['baxis@shoomla.az', 'menecer@shoomla.az', 'muhasib@shoomla.az']) {
    const page = await openApp(browser, '/registry/customers', width, 900, email);
    await page.waitForTimeout(800);
    show(`role ${email} İmport`, await page.getByRole('button', { name: 'İmport' }).count());
    await page.context().close();
  }
} finally {
  await browser.close();
}
