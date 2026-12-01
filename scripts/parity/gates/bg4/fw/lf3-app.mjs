// S3 group LF slice LF3, app side (docs/inventory/drafts/fieldwork-staff-complete-lf3.md B-1 .. B-12): the staff sheet
// with the driver days (owner Q395 a), the staff month modal (560 / 880 width, coloured legend) and the «Tamamla» footer
// on http://localhost:5173 (MSW mock), Sahib and Operator, month 2026-10 (the seed's completed lines). Nothing saved.
// Usage: node scripts/parity/s3-lf/lf3-app.mjs [width]
import { chromium, openApp } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 600) => p.waitForTimeout(ms);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const lines = (p, n = 300) => p.evaluate((n) => (document.querySelector('main') ?? document.body).innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n), n);
const dialog = (p) => p.evaluate(() => {
  const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
  if (!d) return null;
  const r = d.getBoundingClientRect();
  return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean) };
});

async function october(p) {
  await p.getByRole('button', { name: 'Davamiyyət tabeli' }).first().click();
  await wait(p, 800);
  await p.locator('main input[type=month]').first().fill('2026-10');
  await wait(p, 1200);
}

async function staffModal(p, name) {
  await p.locator('main button[title="İştirak etdiyi iş qeydləri"]').filter({ hasText: name }).first().click();
  await wait(p, 700);
  const d = await dialog(p);
  show(`B-3/B-4 «${name}» dialog`, { box: d?.box, text: d?.text?.filter((t) => !/^\d+$/.test(t)) });
  show(`«${name}» cells`, await p.evaluate(() => [...document.querySelectorAll('[role=dialog] [role=img]')]
    .filter((c) => c.title !== '—').map((c) => `${c.innerText} ${c.title} ${getComputedStyle(c).backgroundColor} ${getComputedStyle(c).color}`)));
  show(`«${name}» empty cell title`, await p.evaluate(() => document.querySelector('[role=dialog] [role=img][title="—"]')?.getAttribute('aria-label') ?? null));
  show(`«${name}» legend`, await p.evaluate(() => {
    const legend = [...document.querySelectorAll('[role=dialog] p')].find((e) => /boş — qeyd yox/.test(e.innerText));
    if (!legend) return null;
    const c = getComputedStyle(legend);
    return {
      text: legend.innerText,
      style: `${c.fontSize} ${c.lineHeight} ${c.color} mb ${c.marginBottom}`,
      squares: [...legend.querySelectorAll('span')].map((s) => `${s.innerText} ${getComputedStyle(s).color} ${getComputedStyle(s).fontWeight}`),
    };
  }));
  await p.keyboard.press('Escape');
  await wait(p, 400);
  show(`«${name}» after Escape open`, Boolean(await dialog(p)));
}

const p = await openApp(browser, '/field-work', width);
try {
  await step('B-1 staff sheet', async () => {
    await october(p);
    const l = await lines(p);
    show('A-1 staff note', l.filter((t) => /^İşdə-günlər/.test(t)));
    const i = l.findIndex((t) => /^Daimi işçilər/.test(t));
    const j = l.findIndex((t) => /^Günəmuzd —/.test(t));
    show('A-2 .. A-5 staff rows', l.slice(i + 2, j));
    const k = l.findIndex((t) => t === '20.10.2026');
    show('Q404 day 20.10', l.slice(k, k + 5));
    show('row style', await p.evaluate(() => {
      const row = [...document.querySelectorAll('main button[title="İştirak etdiyi iş qeydləri"]')].find((b) => /Elnur/.test(b.innerText));
      const pos = row && [...row.querySelectorAll('span')][1];
      return row ? { row: `${Math.round(row.getBoundingClientRect().width)}x${Math.round(row.getBoundingClientRect().height)}`, pos: pos && `${pos.innerText} ${getComputedStyle(pos).fontSize} ${getComputedStyle(pos).color}` } : null;
    }));
  });
  await step('B-4 Elnur', () => staffModal(p, 'Elnur Məmmədov'));
  await step('B-3 Elşən', () => staffModal(p, 'Elşən Quliyev'));
  await step('B-9 entry click', async () => {
    await p.locator('main button[title="İştirak etdiyi iş qeydləri"]').filter({ hasText: 'Elnur Məmmədov' }).first().click();
    await wait(p, 600);
    await p.locator('[role=dialog] button').filter({ hasText: 'Sİ-007' }).first().click();
    await wait(p, 900);
    show('B-9 opened', (await dialog(p))?.text?.slice(0, 3));
    await p.keyboard.press('Escape');
    await wait(p, 400);
  });
  await step('B-10 complete footer', async () => {
    await p.getByRole('button', { name: 'Jurnal' }).first().click();
    await wait(p, 800);
    const clear = p.getByRole('button', { name: 'Təmizlə' });
    if (await clear.count()) { await clear.first().click(); await wait(p, 900); }
    await p.getByRole('button', { name: 'Tamamla' }).first().click();
    await wait(p, 900);
    show('C-1 C-2 footer', await p.evaluate(() => {
      const note = [...document.querySelectorAll('[role=dialog] p')].find((e) => /^Fakt yalnız/.test(e.innerText.trim()));
      if (!note) return null;
      const c = getComputedStyle(note), svg = note.querySelector('svg');
      return { text: note.innerText.trim(), style: `${c.fontSize} ${c.color} gap ${c.columnGap}`, icon: svg ? `${svg.getAttribute('class')} ${Math.round(svg.getBoundingClientRect().width)}` : null };
    }));
    await p.keyboard.press('Escape');
    await wait(p, 400);
  });
} finally {
  await p.context().close();
}

const op = await openApp(browser, '/field-work', width, 900, 'operator@shoomla.az');
try {
  await step('B-11 operator', async () => {
    await october(op);
    const l = await lines(op);
    show('B-11 operator note', l.filter((t) => /^İşdə-günlər/.test(t)));
    const i = l.findIndex((t) => /^Daimi işçilər/.test(t));
    const j = l.findIndex((t) => /^Günəmuzd —/.test(t));
    show('B-11 operator rows', l.slice(i + 2, j));
  });
} finally {
  await op.context().close();
  await browser.close();
}
