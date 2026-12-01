// Gate BG1b round 1, checker B: «Günəmuzd kateqoriyaları» per role (RS2a WL-17, WL-18): landing, columns, rows, write
// controls, banners, the first row's detail buttons. Usage: node scripts/parity/gates/bg1b/B-roles-app.mjs [width] [emails,]
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const emails = (process.argv[3] ?? 'muhasib,baxis,menecer,aqronom,operator,teskilat,bos,yeni,sezon,sezonbaxis').split(',');
const phone = width < 820;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await launchLocked();
try {
  for (const who of emails) {
    const email = `${who}@shoomla.az`;
    const page = await openApp(browser, '/registry/workers', width, 900, email);
    const bad = [];
    page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && !/refresh/.test(r.url()) && bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
    await page.waitForTimeout(1500);
    const v = await page.evaluate((isPhone) => {
      const main = document.querySelector('main');
      const rows = isPhone ? [...document.querySelectorAll('[aria-label="Siyahının qeydləri"] li')].map((li) => li.innerText.replace(/\n/g, ' | ')) : [...document.querySelectorAll('table tbody tr')].map((tr) => tr.innerText.replace(/\t/g, ' | ').replace(/\n/g, ' '));
      return {
        url: location.pathname,
        h1: main?.querySelector('h1')?.innerText,
        sub: main?.querySelector('h1')?.nextElementSibling?.innerText,
        primary: [...(main?.querySelectorAll('button') ?? [])].filter((b) => /Yeni kateqoriya/.test(b.innerText)).length,
        th: [...document.querySelectorAll('table thead th')].map((t) => t.innerText),
        rows,
        switches: document.querySelectorAll('main [role=switch]').length,
        pencils: [...document.querySelectorAll('main button')].filter((b) => /^Redaktə/.test(b.getAttribute('aria-label') || b.innerText)).length,
        callouts: [...(main?.querySelectorAll('div') ?? [])].filter((d) => /yalnız baxış|Bütün bağlar|briqada mənbələri/.test(d.innerText) && d.children.length < 4 && d.innerText.length < 400).map((d) => d.innerText.replace(/\n/g, ' ')).slice(0, 4),
        nav: [...document.querySelectorAll('aside a, aside button')].map((a) => a.innerText.trim()).filter((t) => /Reyestr|Günəmuzd|İşçilər/.test(t)),
      };
    }, phone);
    console.log(`== ${email} @${width}`);
    show('view', v);
    if (v.rows.length && v.url.includes('/registry/workers')) {
      try {
        if (phone) await page.locator('[aria-label="Siyahının qeydləri"] li').first().click();
        else await page.locator('table tbody tr td').first().click();
        await page.waitForTimeout(600);
        show('detail', await page.getByRole('dialog').last().evaluate((d) => ({ text: d.innerText.split('\n').filter(Boolean), buttons: [...d.querySelectorAll('button')].map((b) => b.innerText.trim() || b.getAttribute('aria-label')) })));
      } catch (e) { show('detail FAILED', String(e).split('\n')[0]); }
    }
    show('/v1 >= 400', [...new Set(bad)]);
    await page.context().close();
  }
} finally {
  await browser.close();
}
