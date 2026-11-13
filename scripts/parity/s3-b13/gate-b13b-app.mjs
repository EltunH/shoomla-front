// Gate S3 B13b round 1: what one login sees on a kvartal URL at one width, under «Bütün bağlar» and under one orchard.
// Read only (no write). Prints the header scope, notes / banners with their style, breadcrumb items with style, the
// title, buttons in main, cards, lakes, the scroll width.
// Usage: node scripts/parity/s3-b13/gate-b13b-app.mjs <login> <width> <parcelId> <scope: all | orchard name> [more scopes ...]
import { chromium, openApp } from '../proto.mjs';

const [login = 'sahib@shoomla.az', w = '1280', parcelId = 'f1k1', ...scopes] = process.argv.slice(2);
const width = Number(w);
const browser = await chromium.launch();
const go = (p, path) => p.evaluate((u) => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate')); }, path);
const pick = async (p, name) => {
  if (name === 'none') return 'not touched';
  const item = p.locator('[role=menuitemradio]').filter({ hasText: name }).first();
  const btn = p.locator('header button[aria-label*=":"]').first();
  if (!(await btn.count())) return `no switcher`;
  await btn.click();
  await p.waitForTimeout(600);
  if (!(await item.isVisible())) {
    const items = await p.locator('[role=menuitemradio]').allInnerTexts();
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    return `no item ${name}; items ${JSON.stringify(items)}`;
  }
  await item.click();
  await p.waitForTimeout(1200);
  return 'ok';
};
const dump = (p) => p.evaluate(() => {
  const main = document.querySelector('main');
  if (!main) return { main: null, path: location.pathname };
  const vis = (e) => e.offsetParent !== null;
  const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
  const sty = (e) => { const s = getComputedStyle(e); return `${s.fontSize}/${s.fontWeight} ${s.color} bg ${s.backgroundColor} bd ${s.borderTopWidth} ${s.borderTopColor} r ${s.borderTopLeftRadius} pad ${s.padding} mb ${s.marginBottom}`; };
  const nav = main.querySelector('nav');
  const crumb = nav ? [...nav.querySelectorAll('li')].map((li) => {
    const a = li.querySelector('a');
    const s = getComputedStyle(a ?? li);
    return `«${li.innerText.replace('›', '').trim()}» ${a ? 'A href=' + a.getAttribute('href') : 'LI ' + (li.getAttribute('aria-current') ?? '')} ${s.fontSize}/${s.fontWeight} ${s.color} cursor ${s.cursor}`;
  }) : null;
  const callouts = [...main.querySelectorAll('[role=status], [role=note], div, p')].filter((e) => vis(e) && /^(Bütün bağlar seçilib|Bu modulda rolunuz)/.test(e.innerText.trim()) && ![...e.children].some((c) => /^(Bütün bağlar seçilib|Bu modulda rolunuz)/.test((c.innerText ?? '').trim()))).map((e) => { const o = e.closest('[class*=border]') ?? e; return `«${e.innerText.trim().slice(0, 60)}…» ${box(o)} ${sty(o)}`; });
  const h2 = [...main.querySelectorAll('h1, h2')].filter(vis).map((e) => e.innerText.trim());
  const buttons = [...main.querySelectorAll('button, a')].filter(vis).map((e) => `${e.tagName} «${(e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40)}» ${box(e)} disabled=${e.disabled === true}`);
  const cards = [...main.querySelectorAll('div, section')].filter((e) => vis(e) && parseFloat(getComputedStyle(e).borderTopWidth) >= 1 && parseFloat(getComputedStyle(e).borderTopLeftRadius) >= 12 && e.getBoundingClientRect().height > 60).map((e) => `${box(e)} | ${e.innerText.trim().split('\n')[0].slice(0, 40)}`);
  const text = main.innerText.split('\n').map((t) => t.trim()).filter(Boolean);
  return {
    path: location.pathname,
    crumb, callouts, h2, buttons, cards,
    detailNote: text.filter((t) => /detalını açmaq/.test(t)),
    errors: text.filter((t) => /Yenidən cəhd et|xəta|alınmadı/i.test(t)),
    head: text.slice(0, 30).join(' | '),
    scrollW: `${document.documentElement.scrollWidth} / ${innerWidth}`,
  };
});
try {
  const p = await openApp(browser, '/orchards', width, 900, login);
  await p.waitForTimeout(1200);
  console.log('login', login, 'width', width, 'landed', new URL(p.url()).pathname);
  for (const scope of scopes.length ? scopes : ['all']) {
    const r = await pick(p, scope === 'all' ? 'Bütün bağlar' : scope);
    await go(p, `/orchards/${parcelId}`);
    await p.waitForTimeout(1800);
    const hdr = await p.evaluate(() => (document.querySelector('header')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 3).join(' | '));
    console.log(`== scope ${scope} (${r}) header: ${hdr}`);
    console.log(JSON.stringify(await dump(p), null, 1));
  }
} finally {
  await browser.close();
}
