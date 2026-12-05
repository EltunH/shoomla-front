// AV gate round 1 on the real backend app (http://localhost:5180, API :5000): ONE Sahib login, in-app navigation only
// (BR-02), 1280 then 390 in the same page (viewport change, no reload). Opens only: field-work journal + «Tamamla»,
// Ziyan «Yeni» → Texnika, Məsrəf / Gəlir drawers, a record detail, Maya, Saxlama lotları. Never saves.
// Usage: node scripts/parity/gates/av/r1-backend.mjs
import { launch } from '../bg5/lock.mjs';

const APP = 'http://localhost:5180';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const bad = [];
const errors = [];
page.on('response', (r) => {
  const u = new URL(r.url());
  if (u.port === '5000' || u.pathname.startsWith('/v1')) {
    if (r.status() >= 400) bad.push(`${r.request().method()} ${u.pathname}${u.search.slice(0, 40)} ${r.status()}`);
  }
});
page.on('console', (m) => { if (m.type() === 'error' || /zod|contract/i.test(m.text())) errors.push(m.text().slice(0, 220)); });
const W = () => page.viewportSize()?.width ?? 1280;
const openMenu = async () => {
  if (W() >= 820) return;
  await page.locator('header button:visible').first().click();
  await wait(page, 700);
};
const go = async (name) => {
  await openMenu();
  await page.getByRole('navigation').getByRole('link', { name }).first().click();
  await wait(page, 1800);
};
const tab = async (re) => {
  const strip = page.locator('main [aria-pressed]:visible').filter({ hasText: re });
  if (await strip.count()) await strip.first().click();
  else {
    await page.locator('main button[aria-expanded]:visible').first().click();
    await wait(page, 500);
    await page.locator('button:visible').filter({ hasText: re }).first().click();
  }
  await wait(page, 1800);
};
const dlg = () => page.locator('[role="dialog"]').last();
const escape = async () => {
  await page.keyboard.press('Escape');
  await wait(page, 600);
  if (await page.getByRole('dialog').count()) {
    await page.locator('[role="dialog"] button:visible').filter({ hasText: /^İmtina$|^Bağla$|^Ləğv et$/ }).last().click().catch(() => {});
    await wait(page, 500);
  }
};
const geo = async (loc) => {
  if (!(await loc.count())) return 'none';
  return loc.first().evaluate((e) => {
    const r = e.getBoundingClientRect();
    const c = getComputedStyle(e);
    const n = (v) => Math.round(v * 10) / 10;
    return `${e.tagName} @${n(r.x)},${n(r.y)} ${n(r.width)}x${n(r.height)} ${c.fontSize}/${c.fontWeight} pad ${c.padding} ${c.color} pos ${c.position}`;
  });
};
const lines = async () => (await dlg().innerText()).split('\n').map((x) => x.trim()).filter(Boolean);

async function pass() {
  const w = W();
  await step(`FW ${w}`, async () => {
    await go('Sahə işləri');
    show(`FW ${w} th`, await geo(page.locator('th').filter({ hasText: 'Əməliyyat' })));
    const t = page.getByRole('button', { name: 'Tamamla' });
    show(`FW ${w} Tamamla buttons`, await t.count());
    if (await t.count()) {
      await t.first().click();
      await wait(page, 2000);
      show(`FW ${w} dialog`, (await lines()).filter((x) => /hədd ±|DOZA|tövsiyəsi olmadan|Tövsiyədən/.test(x)));
      await escape();
    }
  });
  await step(`ZY ${w}`, async () => {
    await go('Maliyyə');
    await tab(/^Ziyan/);
    const y = page.locator('main button:visible').filter({ hasText: /^Yeni/ });
    if (!(await y.count())) { show(`ZY ${w}`, 'no Yeni'); return; }
    await y.first().click();
    await wait(page, 1000);
    const cat = dlg().locator('select').filter({ has: page.locator('option', { hasText: 'Texnika' }) }).first();
    await cat.selectOption({ label: 'Texnika' });
    await wait(page, 1500);
    const mach = dlg().locator('select').filter({ has: page.locator('option', { hasText: /maşın seçin/ }) }).first();
    show(`ZY ${w} options`, await mach.evaluate((s) => [...s.options].map((o) => o.text)));
    if ((await mach.locator('option').count()) > 1) {
      await mach.selectOption({ index: 1 });
      await wait(page, 600);
      show(`ZY ${w} hint`, await dlg().locator('p').filter({ hasText: /Reyestr toxunulmur/ }).first().innerText().catch(() => 'none'));
    }
    await escape();
  });
  await step(`REC ${w}`, async () => {
    await tab(/^Məsrəf/);
    const v = page.locator('main button[title="Ətraflı bax"]:visible, main button[aria-label$="ətraflı bax"]:visible');
    show(`REC ${w} openers`, await v.count());
    if (!(await v.count())) return;
    await v.first().click();
    await wait(page, 1500);
    show(`REC ${w} head buttons`, await page.evaluate(() => {
      const d = [...document.querySelectorAll('[role="dialog"]')].at(-1);
      return d ? [...d.firstElementChild.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || b.innerText) : null;
    }));
    show(`REC ${w} lines`, (await lines()).slice(0, 14));
    await escape();
  });
  await step(`EXPDRAWER ${w}`, async () => {
    const y = page.locator('main button:visible').filter({ hasText: /Yeni məsrəf|^Yeni$|Məsrəf əlavə/ });
    if (!(await y.count())) { show(`EXPDRAWER ${w}`, 'no opener'); return; }
    await y.first().click();
    await wait(page, 1500);
    show(`EXPDRAWER ${w} note label`, (await lines()).filter((x) => /^Qeyd/.test(x)));
    show(`EXPDRAWER ${w} save`, await geo(dlg().getByRole('button', { name: /^Məsrəfi qeyd et$/ })));
    await escape();
  });
  await step(`INC ${w}`, async () => {
    await tab(/^Gəlir/);
    const y = page.locator('main button:visible').filter({ hasText: /Yeni gəlir|^Yeni$|Satış/ });
    if (!(await y.count())) { show(`INC ${w}`, 'no opener'); return; }
    await y.first().click();
    await wait(page, 1500);
    show(`INC ${w} Yerli`, await geo(dlg().getByRole('button', { name: /^Yerli$/ })));
    show(`INC ${w} İxrac`, await geo(dlg().getByRole('button', { name: /^İxrac$/ })));
    await escape();
  });
  await step(`LOTS ${w}`, async () => {
    await tab(/^Saxlama lotları/);
    show(`LOTS ${w} main`, (await page.locator('main').innerText()).split('\n').filter(Boolean).slice(0, 12));
  });
  await step(`MAYA ${w}`, async () => {
    await tab(/^Maya/);
    show(`MAYA ${w} seasons link`, await geo(page.locator('main a').filter({ hasText: 'Sezonları idarə et' })));
  });
}

try {
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await wait(page, 2000);
  show('landing', page.url());
  await pass();
  await page.setViewportSize({ width: 390, height: 900 });
  await wait(page, 1000);
  await pass();
  show('still logged in', !page.url().includes('/login'));
} finally {
  show('HTTP >= 400', [...new Set(bad)]);
  show('console errors', [...new Set(errors)].slice(0, 20));
  await browser.close();
}
