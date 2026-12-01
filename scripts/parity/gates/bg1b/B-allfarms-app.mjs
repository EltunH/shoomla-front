// Gate BG1b round 1, checker B: «Günəmuzd kateqoriyaları» under «Bütün bağlar» (RS2a WL-18) for each given login,
// then the delete flows on Quba Bağı for the Sahib (free row double click, used row, balance row).
// Usage: node scripts/parity/gates/bg1b/B-allfarms-app.mjs [width] [emails,] [del]
import { openApp } from '../../proto.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const emails = (process.argv[3] ?? 'teskilat,sahib').split(',');
const doDel = process.argv[4] === 'del';
const phone = width < 820;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await launchLocked();
try {
  for (const who of emails) {
    const page = await openApp(browser, '/registry/workers', width, 900, `${who}@shoomla.az`);
    const writes = []; const bad = [];
    page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/v1/') && r.method() !== 'GET') writes.push(`${r.method()} ${u.pathname}${u.search} ${r.postData() ?? ''}`); if (u.pathname === '/v1/worker-categories') writes.push(`GET ${u.search}`); });
    page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && !/refresh/.test(r.url()) && bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
    const wait = (ms = 700) => page.waitForTimeout(ms);
    const toasts = () => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
    const dinfo = () => page.evaluate(() => { const d = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((e) => e.getClientRects().length).at(-1); return d ? { text: d.innerText.split('\n').filter(Boolean), buttons: [...d.querySelectorAll('button')].map((b) => `${b.innerText.trim() || b.getAttribute('aria-label')}${b.disabled ? ' (disabled)' : ''}`) } : null; });
    await wait(1000);
    console.log(`== ${who} @${width}`);
    show('farm button', await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().innerText().catch(() => null));
    await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
    await page.getByText('Bütün bağlar', { exact: true }).last().click();
    await wait(1500);
    show('view', await page.evaluate((isPhone) => ({
      h1: document.querySelector('main h1')?.innerText,
      sub: document.querySelector('main h1')?.nextElementSibling?.innerText,
      th: [...document.querySelectorAll('table thead th')].map((t) => t.innerText),
      rows: isPhone ? [...document.querySelectorAll('[aria-label="Siyahının qeydləri"] li')].map((li) => li.innerText.replace(/\n/g, ' | ')) : [...document.querySelectorAll('table tbody tr')].map((tr) => tr.innerText.replace(/\t/g, ' | ').replace(/\n/g, ' ')),
      switches: document.querySelectorAll('main [role=switch]').length,
      buttons: [...document.querySelectorAll('main button')].map((b) => b.getAttribute('aria-label') || b.innerText.trim()).filter((x) => /Yeni|Redaktə|Sil/.test(x)),
      banners: [...document.querySelectorAll('main p, main div')].filter((d) => /Bütün bağlar —/.test(d.innerText) && d.innerText.length < 300).map((d) => d.innerText).slice(-1),
    }), phone));
    show('gets', writes.splice(0));
    try {
      const rowsLoc = phone ? page.locator('[aria-label="Siyahının qeydləri"] li') : page.locator('table tbody tr td:first-child');
      const n = await rowsLoc.count();
      for (const i of [0, Math.max(0, n - 4)]) {
        if (!n) break;
        await rowsLoc.nth(i).click(); await wait(600);
        show(`detail row ${i}`, await dinfo());
        await page.keyboard.press('Escape'); await wait(300);
      }
    } catch (e) { show('detail FAILED', String(e).split('\n')[0]); }
    show('/v1 >= 400', [...new Set(bad)]);
    if (doDel && who === 'sahib') {
      await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
      await page.getByText('Quba Bağı', { exact: true }).last().click();
      await wait(1500);
      const holder = (name) => (phone ? page.locator('[aria-label="Siyahının qeydləri"] li') : page.locator('table tbody tr')).filter({ hasText: name }).first();
      const openEdit = async (name) => { await holder(name).getByRole('button', { name: /Redaktə/ }).click(); await wait(600); };
      for (const name of (process.argv[5] ? process.argv[5].split(',') : ['Yığım fəhləsi', 'Göylərdən', 'Həmyəlidən gələnlər'])) {
        try {
          await openEdit(name);
          await page.getByRole('dialog').last().getByRole('button', { name: 'Sil', exact: true }).click(); await wait(900);
          show(`ask ${name}`, await dinfo());
          await page.keyboard.press('Escape'); await wait(400);
          show(`ask ${name} after Escape`, (await dinfo())?.text?.[0] ?? null);
          if (name === 'Yığım fəhləsi') {
            if (!(await dinfo())) { await openEdit(name); await page.getByRole('dialog').last().getByRole('button', { name: 'Sil', exact: true }).click(); await wait(900); }
            writes.splice(0);
            await page.locator('[role=dialog], [role=alertdialog]').last().getByRole('button', { name: 'Sil', exact: true }).dblclick(); await wait(1500);
            show('delete free dblclick', { writes: writes.filter((w) => !w.startsWith('GET')), toasts: await toasts(), dialog: (await dinfo())?.text?.[0] ?? null });
          }
          for (let k = 0; k < 3 && (await dinfo()); k++) { const c = page.locator('[role=dialog], [role=alertdialog]').last().getByRole('button', { name: 'Ləğv et' }); if (await c.count()) await c.first().click(); else await page.keyboard.press('Escape'); await wait(400); }
        } catch (e) { show(`delete ${name} FAILED`, String(e).split('\n')[0]); for (let k = 0; k < 3 && (await dinfo()); k++) { const c = page.locator('[role=dialog], [role=alertdialog]').last().getByRole('button', { name: 'Ləğv et' }); if (await c.count()) await c.first().click(); else await page.keyboard.press('Escape'); await wait(400); } }
      }
    }
    await page.context().close();
  }
} finally {
  await browser.close();
}
