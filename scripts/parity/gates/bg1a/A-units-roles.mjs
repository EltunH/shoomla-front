// Gate BG1a round 1, checker A: «Reyestr › Vahidlər» per role at one width: sidebar «Kataloq» items, heading, columns,
// banners, primary, switch / pencil counts, the «test» detail buttons, the pencil modal's «Sil»; the Manager's create
// (FORBIDDEN_SCOPE?); «Bütün bağlar» (teskilat); English (Sahib).
// Usage: node scripts/parity/gates/bg1a/A-units-roles.mjs [width=1280]
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const browser = await chromium.launch();

const state = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.getClientRects().length > 0;
    const main = document.querySelector('main');
    const nav = [...document.querySelectorAll('nav a, aside a')].filter(vis).map((a) => a.innerText.trim()).filter(Boolean);
    const sel = [...document.querySelectorAll('main select')].filter(vis).map((s) => [...s.options].map((o) => o.text));
    return {
      url: location.pathname,
      nav: nav.join(' / '),
      phoneSelect: sel,
      h1: main?.querySelector('h1')?.innerText ?? null,
      sub: main?.querySelector('h1')?.nextElementSibling?.innerText ?? null,
      th: [...(main?.querySelectorAll('th') ?? [])].filter(vis).map((t) => t.innerText.trim()),
      notes: [...(main?.querySelectorAll('[role=note], [role=status]') ?? [])].filter(vis).map((n) => n.innerText.trim().slice(0, 140)),
      buttons: [...(main?.querySelectorAll('header button, h1 ~ * button') ?? [])].filter(vis).map((b) => b.innerText.trim()).filter(Boolean).slice(0, 4),
      primary: [...(main?.querySelectorAll('button') ?? [])].filter(vis).some((b) => /Yeni vahid|New unit/.test(b.innerText)),
      switches: [...(main?.querySelectorAll('[role=switch]') ?? [])].filter(vis).length,
      pencils: [...(main?.querySelectorAll('button[title="Redaktə et"], button[title="Edit"]') ?? [])].filter(vis).length,
      cardEdits: [...(main?.querySelectorAll('ul > li button') ?? [])].filter((b) => vis(b) && /^(Redaktə|Edit)$/.test(b.innerText.trim())).length,
      rows: [...(main?.querySelectorAll('tbody tr') ?? [])].filter(vis).map((tr) => [...tr.querySelectorAll('td')].map((td) => td.innerText.trim()).join('|')).slice(8, 16),
      cards: [...(main?.querySelectorAll('ul > li') ?? [])].filter(vis).map((li) => li.innerText.replace(/\n+/g, ' | ')).slice(8, 12),
      hScroll: document.documentElement.scrollWidth > innerWidth,
    };
  });
const dlgInfo = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].filter((e) => e.getClientRects().length).at(-1);
    if (!d) return null;
    const r = d.getBoundingClientRect();
    return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, text: d.innerText.replace(/\s+/g, ' ').slice(0, 220), buttons: [...d.querySelectorAll('button')].map((b) => b.innerText.trim() || b.getAttribute('aria-label')) };
  });
const openRow = async (p, name) => {
  const b = p.getByRole('button', { name, exact: true }).locator('visible=true');
  if (await b.count()) return b.first().click();
  return p.locator('main ul > li', { has: p.getByText(name, { exact: true }) }).first().getByRole('button').first().click();
};

const ROLES = ['muhasib', 'baxis', 'menecer', 'operator', 'aqronom', 'teskilat', 'yeni', 'sezonbaxis'];
try {
  for (const who of ROLES) {
    const p = await openApp(browser, '/registry/units', width, 900, `${who}@shoomla.az`);
    const bad = [];
    p.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
    if (!p.url().includes('/registry/units')) { await p.goto('http://localhost:5173/registry/units'); await p.waitForLoadState('networkidle'); }
    await wait(p, 1200);
    console.log(`== ${who} @${width}`);
    show('state', await state(p));
    if (await p.getByText('test', { exact: true }).locator('visible=true').count()) {
      await openRow(p, 'test'); await wait(p, 900);
      show('detail test', await dlgInfo(p));
      await p.keyboard.press('Escape'); await wait(p);
      await openRow(p, 'Kiloqram'); await wait(p, 900);
      show('detail Kiloqram', await dlgInfo(p));
      await p.keyboard.press('Escape'); await wait(p);
      const pencil = p.locator('main button[title="Redaktə et"]').locator('visible=true').first();
      const cardEdit = p.locator('main ul > li').locator('visible=true').getByRole('button', { name: 'Redaktə', exact: true }).first();
      const edit = (await pencil.count()) ? pencil : cardEdit;
      if (await edit.count()) {
        await edit.click(); await wait(p, 700);
        show('pencil modal', await dlgInfo(p));
        await p.keyboard.press('Escape'); await wait(p);
      }
      if (await p.getByRole('button', { name: 'Yeni vahid' }).count()) {
        await p.getByRole('button', { name: 'Yeni vahid' }).click(); await wait(p, 500);
        const d = p.locator('[role=dialog]').last();
        await d.locator('input').nth(0).fill(`Rol ${who}`); await d.locator('input').nth(1).fill('rl');
        await d.getByRole('button', { name: 'Əlavə et' }).click(); await wait(p, 1000);
        show('create', { open: (await dlgInfo(p)) !== null, toasts: await p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast]')].map((t) => t.innerText.trim())) });
        await p.keyboard.press('Escape'); await wait(p);
      }
    }
    show('/v1 >= 400', bad);
    await p.context().close();
  }
  // English, Sahib.
  const p = await openApp(browser, '/registry/units', width);
  await p.evaluate(() => localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'en' }, version: 1 })));
  await p.reload(); await p.waitForLoadState('networkidle'); await wait(p, 1200);
  console.log(`== sahib en @${width}`);
  const s = await state(p);
  show('en state', { ...s, rows: await p.evaluate(() => [...document.querySelectorAll('main tbody tr, main ul > li')].filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 60)).slice(0, 10)) });
  await p.context().close();
} finally {
  await browser.close();
}
