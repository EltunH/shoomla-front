// S3 B7 gate round 1, app side (dev server 5173 + MSW; a page load resets the mock DB, so each part moves inside the
// app). Parts: main (head / attention / Xərc-izahat / requests before and after «Mayaya bax», the Əkmələr › Sezonlar
// block while a view is on, «Cari sezona qayıt», reload), close (a close and a reopen while views are on, two views),
// role (Baxış / Menecer reach and use «Mayaya bax»).
// Usage: node scripts/parity/s3-b7/gate-app.mjs [width] [main|close|role|all] [email for role]
import { chromium, login, show, pickFarm } from '../s3-b4/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (k) => part === 'all' || part === k;
const browser = await chromium.launch();

const head = (p) =>
  p.evaluate(() => {
    const h = [...document.querySelectorAll('h2')].find((e) => /Maya dəyəri/.test(e.innerText));
    return h?.parentElement ? h.parentElement.innerText.split('\n').map((x) => x.trim()).filter(Boolean) : null;
  });
const chips = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[role="group"]')]
      .filter((e) => /ARXİV/.test(e.innerText))
      .map((e) => {
        const r = e.getBoundingClientRect();
        return `${e.innerText.replace(/\s+/g, ' ')} [${Math.round(r.width)}x${Math.round(r.height)} @${Math.round(r.x)},${Math.round(r.y)}]`;
      }),
  );
const attention = async (p) => {
  const h = p.getByRole('button', { name: /Maya hesabında diqqət tələb edən/ });
  if (!(await h.count())) return null;
  if ((await h.first().getAttribute('aria-expanded')) === 'false') { await h.first().click(); await p.waitForTimeout(300); }
  return h.first().evaluate((b) => b.parentElement.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
};
const explain = (p) =>
  p.evaluate(() => [...document.querySelectorAll('div, span, p')].filter((e) => e.offsetParent && /qeyd · \d+ bölgü sətri/.test(e.innerText) && e.children.length === 0).map((e) => e.innerText).at(-1) ?? null);
const fruits = (p) =>
  p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /sort/.test(b.innerText) && /kq/.test(b.innerText) && /₼/.test(b.innerText)).map((b) => b.innerText.replace(/\s+/g, ' ')));
const blocks = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('button[aria-expanded]')]
      .filter((b) => b.offsetParent && / · /.test(b.innerText) && b.closest('.overflow-hidden'))
      .map((b) => b.closest('.overflow-hidden').innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 22).join(' | ')),
  );
const docScroll = (p) => p.evaluate(() => `${document.documentElement.scrollWidth}/${innerWidth}`);

async function toSeasons(p) {
  await p.getByRole('link', { name: 'Sezonları idarə et' }).click();
  await p.waitForTimeout(900);
  const idare = p.getByRole('button', { name: 'İdarə et ›' });
  if (await idare.count()) { await idare.first().click(); await p.waitForTimeout(700); }
}
async function openArchives(p) {
  const arch = p.getByRole('button', { name: /Arxiv: \d+ bağlı sezon/ });
  for (let i = 0; i < (await arch.count()); i++) {
    if ((await arch.nth(i).getAttribute('aria-expanded')) === 'false') { await arch.nth(i).click(); await p.waitForTimeout(300); }
  }
  return p.getByRole('link', { name: 'Mayaya bax' });
}
const mayaRequests = [];
const watch = (p) => p.on('request', (r) => { if (/\/finance\/maya\//.test(r.url())) mayaRequests.push(r.url().replace(/^.*\/v1/, '')); });
const takeRequests = () => mayaRequests.splice(0).map((u) => decodeURIComponent(u));

try {
  if (on('main')) {
    const p = await login(browser, { width, path: '/finance?tab=cost-price' });
    watch(p);
    await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
    await p.waitForTimeout(800);
    show('M0 head', await head(p));
    show('M0 attention', await attention(p));
    show('M0 explain', await explain(p));
    show('M0 fruits', await fruits(p));
    takeRequests();
    await toSeasons(p);
    show('M1 blocks before', await blocks(p));
    const views = await openArchives(p);
    show('M1 Mayaya bax', await views.evaluateAll((ls) => ls.map((l) => `${l.innerText} ${l.getAttribute('href')} ${Math.round(l.getBoundingClientRect().width)}x${Math.round(l.getBoundingClientRect().height)}`)));
    await views.first().dblclick();
    await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
    await p.waitForTimeout(1200);
    show('M2 url', p.url());
    show('M2 head', await head(p));
    show('M2 chips', await chips(p));
    show('M2 attention', await attention(p));
    show('M2 explain', await explain(p));
    show('M2 fruits', await fruits(p));
    show('M2 requests', [...new Set(takeRequests())]);
    show('M2 scroll', await docScroll(p));
    await toSeasons(p);
    show('M3 blocks while viewing', await blocks(p));
    // Close dialog of the viewed orchard · product while the view is on.
    const close = p.getByRole('button', { name: 'Sezonu bağla' });
    if (await close.count()) {
      await close.first().click();
      await p.waitForTimeout(800);
      show('M3 close dialog', await p.evaluate(() => document.querySelector('[role="dialog"]')?.innerText.split('\n').filter(Boolean).slice(0, 14)));
      await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
      const cancel = p.getByRole('button', { name: 'Ləğv' });
      if (await cancel.count()) await cancel.first().click().catch(() => {});
    }
    await p.goBack();
    await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
    await p.waitForTimeout(800);
    show('M4 back on Maya', { head: await head(p), chips: await chips(p) });
    // «Cari sezona qayıt»: does the card fall back to a skeleton while the new answer loads?
    const back = p.getByRole('button', { name: 'Cari sezona qayıt' });
    await back.click();
    const flash = await p.evaluate(() => new Promise((res) => {
      let seen = false;
      const t0 = performance.now();
      const tick = () => {
        if (!document.querySelector('h2') || ![...document.querySelectorAll('h2')].some((h) => /Maya dəyəri/.test(h.innerText))) seen = true;
        if (performance.now() - t0 < 600) requestAnimationFrame(tick); else res(seen);
      };
      tick();
    }));
    await p.waitForTimeout(800);
    show('M5 after back', { headGoneDuringLoad: flash, head: await head(p), chips: await chips(p), fruits: await fruits(p), explain: await explain(p) });
    show('M5 requests', [...new Set(takeRequests())]);
    // A reload starts current (I-20): view again, then reload.
    await toSeasons(p);
    await (await openArchives(p)).first().click();
    await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
    await p.waitForTimeout(800);
    show('M6 viewed again', await chips(p));
    await p.reload();
    await p.waitForTimeout(2500);
    show('M6 after reload', { url: p.url(), head: await head(p), chips: await chips(p) });
    await p.context().close();
  }

  if (on('close')) {
    const p = await login(browser, { width, path: '/finance?tab=cost-price' });
    watch(p);
    await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
    // Close Quba Şaftalı (a second closed season, another key), then view both closed seasons.
    await toSeasons(p);
    show('X0 blocks', await blocks(p));
    const closeBtns = p.getByRole('button', { name: 'Sezonu bağla' });
    let closed = false;
    for (let i = 0; i < (await closeBtns.count()); i++) {
      const lbl = await closeBtns.nth(i).evaluate((b) => b.closest('.overflow-hidden')?.innerText.slice(0, 40));
      if (!/Şaftalı/.test(lbl ?? '')) continue;
      await closeBtns.nth(i).click();
      await p.waitForTimeout(800);
      const dlg = p.getByRole('dialog');
      const reason = dlg.locator('textarea');
      if (await reason.count()) await reason.fill('gate b7');
      await dlg.getByRole('button', { name: 'Sezonu bağla' }).click();
      await p.waitForTimeout(1500);
      closed = true;
      break;
    }
    show('X1 closed Şaftalı', closed);
    const views = await openArchives(p);
    show('X1 Mayaya bax count', await views.count());
    await views.nth(0).click();
    await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
    await p.waitForTimeout(900);
    await toSeasons(p);
    const views2 = await openArchives(p);
    await views2.nth((await views2.count()) - 1).click();
    await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
    await p.waitForTimeout(1200);
    show('X2 two views', { head: await head(p), chips: await chips(p), fruits: await fruits(p) });
    show('X2 requests', [...new Set(takeRequests())].slice(-3));
    // «Cari sezona qayıt» on the first chip leaves the other.
    await p.getByRole('button', { name: 'Cari sezona qayıt' }).first().click();
    await p.waitForTimeout(900);
    show('X3 one back', { head: await head(p), chips: await chips(p) });
    // View it again, then close Quba Alma (the key of the Alma view): only that view goes (P:7313).
    await toSeasons(p);
    const v3 = await openArchives(p);
    show('X4 archive rows', await v3.evaluateAll((ls) => ls.map((l) => l.parentElement.innerText.replace(/\s+/g, ' ').slice(0, 70))));
    await v3.first().click();
    await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
    await p.waitForTimeout(900);
    show('X4 both again', await chips(p));
    await toSeasons(p);
    const cb = p.getByRole('button', { name: 'Sezonu bağla' });
    for (let i = 0; i < (await cb.count()); i++) {
      const lbl = await cb.nth(i).evaluate((b) => b.closest('.overflow-hidden')?.innerText.slice(0, 40));
      if (!/Alma/.test(lbl ?? '')) continue;
      await cb.nth(i).click();
      await p.waitForTimeout(800);
      const dlg = p.getByRole('dialog');
      if (await dlg.locator('textarea').count()) await dlg.locator('textarea').fill('gate b7 alma');
      await dlg.getByRole('button', { name: 'Sezonu bağla' }).click();
      await p.waitForTimeout(1500);
      break;
    }
    show('X5 toast / blocks', await blocks(p));
    await p.goBack();
    await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
    await p.waitForTimeout(1200);
    show('X5 after Alma close', { url: p.url(), head: await head(p), chips: await chips(p) });
    // Reopen the last closed Alma season: every view goes (P:7327).
    await toSeasons(p);
    await openArchives(p);
    const re = p.getByRole('button', { name: 'Yenidən aç' });
    show('X6 reopen buttons', await re.count());
    if (await re.count()) {
      await re.first().click();
      await p.waitForTimeout(600);
      const dlg = p.getByRole('dialog');
      await dlg.locator('textarea').fill('gate b7 reopen');
      await dlg.getByRole('button', { name: 'Yenidən aç' }).click();
      await p.waitForTimeout(1500);
    }
    await p.goBack();
    await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
    await p.waitForTimeout(1200);
    show('X6 after reopen', { head: await head(p), chips: await chips(p) });
    await p.context().close();
  }

  if (on('role')) {
    const email = process.argv[4] ?? 'baxis@shoomla.az';
    const p = await login(browser, { width, email, path: '/plantings' });
    await p.waitForTimeout(800);
    const idare = p.getByRole('button', { name: 'İdarə et ›' });
    show('R0 İdarə et', await idare.count());
    if (await idare.count()) { await idare.first().click(); await p.waitForTimeout(700); }
    const views = await openArchives(p);
    show('R1 Mayaya bax', await views.count());
    if (await views.count()) {
      await views.first().click();
      await p.waitForTimeout(2000);
      show('R2', { url: p.url(), head: await head(p), chips: await chips(p) });
    }
    await p.context().close();
  }
} finally {
  await browser.close();
}
