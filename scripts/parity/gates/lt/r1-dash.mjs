// LT gate round 1: dashboard layout (1280 / 960 / 390), InfoTip keyboard / mouse / hit area / viewport, signals, roles.
// Usage: node scripts/parity/gates/lt/r1-dash.mjs   (app on http://localhost:5173, MSW). Prints JSON lines.
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const log = (k, v) => console.log(k, JSON.stringify(v));
const browser = await chromium.launch();

const layout = (p) =>
  p.evaluate(() => {
    const box = (el) => {
      const r = el.getBoundingClientRect();
      return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
    };
    const region = (name) =>
      [...document.querySelectorAll('section')].find(
        (s) => document.getElementById(s.getAttribute('aria-labelledby') ?? '')?.textContent === name,
      );
    const labelLines = (a) => {
      const l = a.querySelector('span');
      if (!l) return null;
      const range = document.createRange();
      range.selectNodeContents(l);
      return new Set([...range.getClientRects()].map((r) => Math.round(r.y))).size;
    };
    const cards = (sec) => (sec ? [...sec.querySelectorAll('a')] : []);
    const hero = [...document.querySelectorAll('main a')].slice(0, 3);
    const tips = [...document.querySelectorAll('main button[aria-label="İzah"]')];
    const strip = document.querySelector('section[aria-label="Siqnallar"]');
    return {
      hero: hero.map(box),
      heroLabelLines: hero.map(labelLines),
      heroPad: hero.map((a) => getComputedStyle(a).paddingInlineEnd),
      debts: cards(region('Borclar')).map(box),
      years: cards(region('Gəlir–xərc · Sərmayə · Ziyan')).map(box),
      yearLabels: cards(region('Gəlir–xərc · Sərmayə · Ziyan')).map((a) => [a.querySelector('span').textContent, labelLines(a)]),
      debtLabelLines: cards(region('Borclar')).map(labelLines),
      tips: tips.length,
      tipInsideLink: tips.filter((b) => b.closest('a')).length,
      subtitle: document.querySelector('main header p, main h1 + p')?.textContent ?? null,
      strip: strip?.innerText.replace(/\n/g, ' | '),
      stripChips: strip ? [...strip.querySelectorAll('a')].map((a) => [a.getAttribute('href'), a.dataset.signal ?? a.dataset.info ?? '', a.innerText.replace(/\n/g, ' / ')]) : null,
      clear: strip?.querySelector('[data-clear]')?.textContent ?? null,
      overflow: document.documentElement.scrollWidth > innerWidth,
    };
  });

try {
  for (const [w, h] of [[1280, 1000], [960, 1000], [390, 844]]) {
    const p = await openApp(browser, '/', w, h);
    await p.waitForTimeout(900);
    log(`layout ${w}`, await layout(p));
    await p.screenshot({ path: `${OUT}dash-${w}.png`, fullPage: true });
    if (w === 390) {
      // Every «i» opens inside the viewport.
      const n = await p.locator('main button[aria-label="İzah"]').count();
      const res = [];
      for (let i = 0; i < n; i++) {
        const b = p.locator('main button[aria-label="İzah"]').nth(i);
        await b.scrollIntoViewIfNeeded();
        await b.click();
        const d = p.getByRole('dialog');
        await d.waitFor();
        const r = await d.boundingBox();
        const txt = (await d.innerText()).replace(/\n/g, ' / ');
        res.push({ i, x: Math.round(r.x), right: Math.round(r.x + r.width), inside: r.x >= 0 && r.x + r.width <= 390, txt });
        await p.keyboard.press('Escape');
        await d.waitFor({ state: 'detached' });
      }
      log('390 tips', res);
    }
  }

  // InfoTip keyboard, mouse, hit area (1280).
  const p = await openApp(browser, '/', 1280, 1000);
  await p.waitForTimeout(900);
  const home = p.url();
  const hero1 = p.locator('main a').first();
  await hero1.focus();
  await p.keyboard.press('Tab');
  const focused = await p.evaluate(() => document.activeElement?.getAttribute('aria-label'));
  await p.keyboard.press('Enter');
  const openEnter = await p.getByRole('dialog').isVisible().catch(() => false);
  const panelStyle = await p.getByRole('dialog').evaluate((d) => {
    const s = getComputedStyle(d);
    return [s.borderRadius, s.boxShadow, s.backgroundColor, s.borderColor, s.fontSize, s.fontWeight, s.color].join(' | ');
  });
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
  const afterEsc = await p.evaluate(() => [document.querySelectorAll('[role=dialog]').length, document.activeElement?.getAttribute('aria-label')]);
  await p.keyboard.press(' ');
  const openSpace = await p.getByRole('dialog').isVisible().catch(() => false);
  await p.mouse.click(1200, 960);
  await p.waitForTimeout(250);
  const afterOutside = await p.locator('[role=dialog]').count();
  log('keyboard', { focused, openEnter, afterEsc, openSpace, afterOutside, url: p.url() === home, panelStyle });

  // Mouse: click on «i» of each hero / year / debt card; URL must stay. Then a point of the card outside «i» navigates.
  const tipBtn = p.locator('main button[aria-label="İzah"]');
  const n = await tipBtn.count();
  const clicks = [];
  for (let i = 0; i < n; i++) {
    const bb = await tipBtn.nth(i).boundingBox();
    await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
    await p.waitForTimeout(250);
    const opened = await p.locator('[role=dialog]').count();
    const stayed = p.url() === home;
    clicks.push([i, opened, stayed]);
    await p.keyboard.press('Escape');
    await p.waitForTimeout(150);
    if (!stayed) await p.goto(home);
  }
  log('click «i» [index, dialogs, url stayed]', clicks);
  // Card hit areas: hero 1 / 2 / 3 bottom-start corner, the point beside the «i» (left of it), the year card's top end
  // corner below the «i».
  const targets = [];
  const cardLinks = await p.evaluate(() =>
    [...document.querySelectorAll('main div.relative > a')].map((a) => {
      const r = a.getBoundingClientRect();
      return { href: a.getAttribute('href'), x: r.x, y: r.y, w: r.width, h: r.height };
    }),
  );
  const points = (c) => [[c.x + 12, c.y + c.h - 8], [c.x + c.w - 50, c.y + 14], [c.x + c.w - 10, c.y + c.h - 8], [c.x + c.w - 6, c.y + 6]];
  // Hit test of every point (topmost element), then a real mouse click on one point per card with in-app back.
  const hits = await p.evaluate(
    (list) =>
      list.map(([href, pts]) => [
        href,
        pts.map(([x, y]) => {
          const el = document.elementFromPoint(x, y);
          return el?.closest('button[aria-label="İzah"]') ? 'i' : (el?.closest('a')?.getAttribute('href') === href ? 'link' : `other:${el?.tagName}`);
        }),
      ]),
    cardLinks.map((c) => [c.href, points(c)]),
  );
  log('card hit test [href, [start-bottom, beside-i, end-bottom, end-top corner]]', hits);
  for (const c of cardLinks) {
    const [px, py] = points(c)[1];
    await p.mouse.click(px, py);
    await p.waitForURL((u) => u.pathname + u.search !== '/', { timeout: 3000 }).catch(() => undefined);
    const url = new URL(p.url());
    targets.push([c.href, url.pathname + url.search]);
    if (url.pathname !== '/') {
      await p.goBack();
      await p.locator('main button[aria-label="İzah"]').first().waitFor();
      await p.waitForTimeout(400);
    }
  }
  log('real click beside «i» [href, landed]', targets);

  // Signals: the empty orchard.
  const y = await openApp(browser, '/', 1280, 1000, 'yeni@shoomla.az');
  await y.waitForTimeout(900);
  const yl = await layout(y);
  log('yeni strip', { strip: yl.strip, clear: yl.clear, chips: yl.stripChips });

  // Roles without money.
  for (const email of ['aqronom@shoomla.az', 'operator@shoomla.az', 'baxis@shoomla.az']) {
    const r = await openApp(browser, '/', 1280, 1000, email);
    await r.waitForTimeout(900);
    const l = await layout(r);
    const texts = [];
    const tb = r.locator('main button[aria-label="İzah"]');
    for (let i = 0; i < (await tb.count()); i++) {
      await tb.nth(i).click();
      texts.push((await r.getByRole('dialog').innerText()).trim().length);
      await r.keyboard.press('Escape');
      await r.waitForTimeout(150);
    }
    const main = (await r.locator('main').innerText()).replace(/\n+/g, ' | ').slice(0, 700);
    log(`role ${email} url=${r.url()}`, { tips: l.tips, tipTextLengths: texts, hero: l.hero.length, strip: l.strip, main });
    await r.screenshot({ path: `${OUT}role-${email.split('@')[0]}.png`, fullPage: true });
  }
} finally {
  await browser.close();
}
