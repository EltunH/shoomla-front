// Gate BG3 checker C: roles on /plantings for docs/inventory/drafts/bw8f-plantings.md F1-17, F4-18 and the «Bütün
// bağlar» view-only rule. Per login: the URL after opening /plantings, the nav entry «Əkmələr», the write buttons on the
// page and on the f1k1 card, the Sezonlar controls, and every /v1 plantings / seasons read (path + query) with 4xx.
// Usage: node scripts/parity/gates/bg3/C/C-roles.mjs [width] > scripts/parity/gates/bg3/C/out/C-roles-<width>.txt
import { openApp } from '../../../proto.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const WRITE = /^(Yeni əkmə|\+ Əkmə|\+ Bu kvartal üzrə əkmə|Redaktə|İtki \/ köçür|Sil|Sezonu bağla|Yenidən aç|Yığım bitdi|Avtomatik|Bu sezondan məhsuldar|Yenidən əkin)$/;

const browser = await launch();
try {
  console.log(`== width ${width} ==`);
  for (const email of ['baxis', 'menecer', 'muhasib', 'aqronom', 'operator', 'teskilat', 'bos'].map((n) => `${n}@shoomla.az`)) {
    const page = await openApp(browser, '/plantings', width, 900, email);
    const reads = [];
    page.on('request', (r) => {
      const url = new URL(r.url());
      if (/^\/v1\/(plantings|seasons)/.test(url.pathname)) reads.push(`${r.method()} ${url.pathname}${url.search}`);
    });
    page.on('response', (r) => {
      if (r.url().includes('/v1/') && r.status() >= 400) reads.push(`${r.status()} ${new URL(r.url()).pathname}`);
    });
    await page.goto('http://localhost:5173/plantings');
    await page.waitForLoadState('networkidle');
    await wait(page, 1500);
    show(`${email} url`, new URL(page.url()).pathname + new URL(page.url()).search);
    show(`${email} nav Əkmələr`, await page.getByRole('link', { name: /Əkmələr/ }).count());
    show(`${email} farm button`, await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().innerText().catch(() => '-'));
    show(`${email} headings`, await page.getByRole('heading').allInnerTexts());
    const buttons = async () =>
      (await page.getByRole('button').allInnerTexts()).map((t) => t.trim()).filter((t) => WRITE.test(t));
    show(`${email} write buttons (page)`, await buttons());
    const fuji = page.getByRole('button', { name: /^Fuji/ }).first();
    if (await fuji.count()) {
      await fuji.click();
      await wait(page, 1000);
      show(`${email} write buttons (card open)`, await buttons());
    }
    const manage = page.getByRole('button', { name: 'İdarə et ›' });
    if (await manage.count()) {
      await manage.first().click();
      await wait(page, 1500);
      show(`${email} write buttons (Sezonlar)`, await buttons());
      show(`${email} year inputs enabled`, await page.getByRole('spinbutton').evaluateAll((els) => els.filter((e) => !e.disabled).length));
    }
    show(`${email} reads`, [...new Set(reads)].slice(0, 20));
    await page.context().close();
  }
} finally {
  await browser.close();
}
