// Group gate land-b16-b17 ROUND 2 (docs/process/PARITY_GATE.md «Round limit» 2): re-checks only the round 1 fixes of
// commit 2d5d964 (G-1 grid, G-3 select, G-2 seed) and the controls that read the changed code or data.
// Usage: node scripts/parity/land-b16-b17-gate/r2.mjs [section,...]   sections: grid, select, mats, archive, list
import { writeFileSync, mkdirSync } from 'node:fs';
import { chromium, openApp } from '../proto.mjs';

const only = (process.argv[2] ?? 'grid,select,mats,archive,list').split(',');
const browser = await chromium.launch();
const log = [];
const say = (t, v) => {
  const line = `${t}: ${typeof v === 'string' ? v : JSON.stringify(v)}`;
  log.push(line);
  console.log(line);
};
const step = async (name, fn) => {
  try {
    await fn();
  } catch (error) {
    say(`ERROR ${name}`, String(error).slice(0, 300));
  }
};
const go = async (p, path, wait = 1500) => {
  await p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await p.waitForTimeout(wait);
};
const farm = async (p, re, name) => {
  await p.getByRole('button', { name: re }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await p.waitForTimeout(1500);
};
const grid = (p) =>
  p.evaluate(() => {
    const line = document.querySelector('[data-testid="row-line"]');
    if (!line) return 'no rows';
    const g = line.closest('.grid');
    const c = getComputedStyle(g);
    const kids = [...g.children].map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; });
    const l = line.closest('ul').parentElement;
    const lr = l.getBoundingClientRect();
    const rows = [...document.querySelectorAll('[data-testid="row-line"]')].filter((e) => { const r = e.getBoundingClientRect(); return r.top >= lr.top && r.bottom <= lr.bottom + 1; }).length;
    return `rows ${c.gridTemplateRows} | ${kids.join(' ; ')} | list ${Math.round(lr.width)}x${Math.round(lr.height)} scrollH ${l.scrollHeight} rows fully visible ${rows} | overflowX ${document.documentElement.scrollWidth > window.innerWidth}`;
  });
const rowCard = (p) =>
  p.evaluate(() => document.querySelector('[data-testid="row-card"]')?.innerText.split('\n').map((t) => t.trim()).filter(Boolean) ?? null);
const matsOfCard = (p) =>
  p.evaluate(() => {
    const card = document.querySelector('[data-testid="row-card"]');
    if (!card) return null;
    const h = [...card.querySelectorAll('*')].find((e) => /^MATERİAL|^Material/i.test(e.innerText?.trim() ?? '') && e.children.length === 0);
    const txt = card.innerText;
    const i = txt.search(/MATERİAL/i);
    return i < 0 ? `no material block | ${txt.replace(/\n+/g, ' | ').slice(-300)}` : txt.slice(i).replace(/\n+/g, ' | ');
  });
const memoStyle = (p) =>
  p.evaluate(() => {
    const card = document.querySelector('[data-testid="row-card"]');
    const el = [...card.querySelectorAll('*')].find((e) => e.children.length <= 1 && e.innerText?.trim() === '#metr derinliye');
    if (!el) return 'memo missing';
    const c = getComputedStyle(el);
    const svg = el.querySelector('svg') ?? el.parentElement.querySelector('svg');
    const sc = svg ? getComputedStyle(svg) : null;
    return `${el.tagName} ${c.fontSize} ${c.color} lh ${c.lineHeight} | svg ${svg?.getAttribute('class')} ${sc?.width} ${sc?.color}`;
  });

// ---------------- G-1 grid ----------------
if (only.includes('grid'))
  for (const width of [1280, 390])
    for (const [email, path, sw] of [
      ['sahib@shoomla.az', '/orchards/f1k1'],
      ['sahib@shoomla.az', '/orchards/f1k1?row=1'],
      ['sahib@shoomla.az', '/orchards/f1k2'],
      ['sahib@shoomla.az', '/orchards/f1k2?row=3'],
      ['sezon@shoomla.az', '/orchards/f4k1'],
      ['sezon@shoomla.az', '/orchards/f4k1?row=17'],
      ['sezonbaxis@shoomla.az', '/orchards/f4k1'],
      ['sezonbaxis@shoomla.az', '/orchards/f4k10'],
      ['sahib@shoomla.az', '/orchards/f2k4', 'Şamaxı Bağı'],
      ['sahib@shoomla.az', '/orchards/f2k4?row=9', 'Şamaxı Bağı'],
    ])
      await step(`grid ${width} ${path}`, async () => {
        const p = await openApp(browser, sw ? '/orchards' : path, width, 900, email);
        if (sw) {
          await p.waitForTimeout(1200);
          await farm(p, /Quba Bağı|Şamaxı Bağı/, sw);
          await go(p, path);
        }
        await p.getByTestId('row-line').first().waitFor();
        await p.waitForTimeout(1200);
        say(`A ${width} ${email.split('@')[0]} ${path}`, await grid(p));
        if (path.includes('row=') && width === 1280) say(`A ${width} ${path} card box`, await p.evaluate(() => { const r = document.querySelector('[data-testid="row-card"]')?.getBoundingClientRect(); return r ? `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}` : 'none'; }));
        await p.context().close();
      });

// ---------------- G-3 select ----------------
if (only.includes('select'))
  for (const width of [1280, 390])
    await step(`select ${width}`, async () => {
      const p = await openApp(browser, '/orchards/f1k1', width, 900);
      await p.getByTestId('row-line').first().waitFor();
      await p.waitForTimeout(800);
      const h = () => p.evaluate(() => history.length);
      const url = () => { const u = new URL(p.url()); return u.pathname + u.search; };
      const card = async () => (await rowCard(p))?.slice(0, 2).join(' / ') ?? 'none';
      const line = (n) => p.locator(`[data-testid="row-line"][data-row="${n}"]`);
      let h0 = await h();
      await line(3).click();
      await p.waitForTimeout(400);
      say(`B ${width} single click r3`, `delta ${(await h()) - h0} url ${url()} card ${await card()}`);
      h0 = await h();
      await line(5).dblclick();
      await p.waitForTimeout(400);
      say(`B ${width} dblclick r5`, `delta ${(await h()) - h0} url ${url()} card ${await card()}`);
      h0 = await h();
      await line(5).dblclick();
      await p.waitForTimeout(400);
      say(`B ${width} dblclick open r5 again`, `delta ${(await h()) - h0} url ${url()}`);
      // Three very fast clicks on row 7 (no wait), then row 8 once.
      h0 = await h();
      await line(7).click({ clickCount: 3 });
      await p.waitForTimeout(400);
      say(`B ${width} triple click r7`, `delta ${(await h()) - h0} url ${url()}`);
      await p.goBack();
      await p.waitForTimeout(400);
      say(`B ${width} back 1`, `url ${url()} card ${await card()}`);
      await p.goBack();
      await p.waitForTimeout(400);
      say(`B ${width} back 2`, `url ${url()} card ${await card()}`);
      await p.goBack();
      await p.waitForTimeout(400);
      say(`B ${width} back 3`, `url ${url()} card ${await card()}`);
      // After Back the ref must follow: clicking row 3 again (the row Back left) and row 5 (Back closed) must work.
      h0 = await h();
      await line(5).click();
      await p.waitForTimeout(400);
      say(`B ${width} click r5 after backs`, `delta ${(await h()) - h0} url ${url()} card ${await card()}`);
      await p.goForward().catch(() => {});
      await p.goBack();
      await p.waitForTimeout(400);
      say(`B ${width} back to r3 then click r3`, `url ${url()}`);
      h0 = await h();
      await line(3).click();
      await p.waitForTimeout(400);
      say(`B ${width} click open r3`, `delta ${(await h()) - h0} url ${url()}`);
      // Another row switches.
      await line(9).click();
      await p.waitForTimeout(400);
      say(`B ${width} switch r9`, `url ${url()} card ${await card()} sel ${await line(9).evaluate((e) => `${getComputedStyle(e).backgroundColor} ${e.getAttribute('aria-current')}`)} r3 ${await line(3).evaluate((e) => `${getComputedStyle(e).backgroundColor} ${e.getAttribute('aria-current')}`)}`);
      // Breadcrumb label closes, then the same row reopens.
      const crumb = p.locator('[data-testid="row-card"]').locator('xpath=ancestor::main').getByRole('link', { name: '1-ci kvartal' }).first();
      if (await crumb.count()) {
        await crumb.click();
        await p.waitForTimeout(500);
        say(`B ${width} crumb label`, `url ${url()} card ${await card()}`);
      } else say(`B ${width} crumb label`, 'no link «1-ci kvartal» found');
      h0 = await h();
      await line(9).click();
      await p.waitForTimeout(400);
      say(`B ${width} reopen r9 after crumb`, `delta ${(await h()) - h0} url ${url()} card ${await card()}`);
      // Keyboard: Enter on row 10, Space keeps.
      await line(10).focus();
      await p.keyboard.press('Enter');
      await p.waitForTimeout(300);
      h0 = await h();
      await p.keyboard.press('Space');
      await p.waitForTimeout(300);
      say(`B ${width} Enter r10, Space`, `url ${url()} space delta ${(await h()) - h0}`);
      await p.context().close();
    });

// ---------------- G-2 materials ----------------
if (only.includes('mats'))
  for (const width of [1280, 390])
    await step(`mats ${width}`, async () => {
      const p = await openApp(browser, '/orchards/f1k1?row=10', width, 900);
      await p.getByTestId('row-card').waitFor();
      await p.waitForTimeout(1200);
      say(`C ${width} f1k1 r10 materials`, await matsOfCard(p));
      say(`C ${width} f1k1 memo style`, await memoStyle(p));
      await go(p, '/orchards/f1k1?row=84');
      say(`C ${width} f1k1 r84 materials`, await matsOfCard(p));
      await go(p, '/orchards/f1k1');
      say(`C ${width} f1k1 kvartal card`, await p.evaluate(() => {
        const h = [...document.querySelectorAll('main h2, main h3')].find((e) => /Sahədəki materiallar/.test(e.innerText));
        let c = h; for (let i = 0; i < 6 && c && !c.className.includes('rounded'); i++) c = c.parentElement;
        return c ? c.innerText.replace(/\n+/g, ' | ').slice(0, 900) : 'no «Sahədəki materiallar» card';
      }));
      await farm(p, /Quba Bağı|Şamaxı Bağı/, 'Şamaxı Bağı');
      for (const n of [7, 8, 9, 11, 12, 13, 20]) {
        await go(p, `/orchards/f2k4?row=${n}`, 1300);
        say(`C ${width} f2k4 r${n} materials`, await matsOfCard(p));
      }
      say(`C ${width} f2k4 r9 buttons`, await p.evaluate(() => [...document.querySelectorAll('[data-testid="row-card"] button, [data-testid="row-card"] a')].map((b) => b.innerText.trim()).filter(Boolean)));
      await go(p, '/orchards/f2k4');
      say(`C ${width} f2k4 kvartal card`, await p.evaluate(() => {
        const h = [...document.querySelectorAll('main h2, main h3')].find((e) => /Sahədəki materiallar/.test(e.innerText));
        let c = h; for (let i = 0; i < 6 && c && !c.className.includes('rounded'); i++) c = c.parentElement;
        return c ? `${c.innerText.replace(/\n+/g, ' | ').slice(0, 900)} || links: ${[...c.querySelectorAll('a')].map((a) => a.innerText.trim()).join(', ')}` : 'no «Sahədəki materiallar» card';
      }));
      // «Sil» on f2k4: still the hard delete.
      const reads = [];
      p.on('request', (r) => { if (/\/links/.test(r.url())) reads.push(r.method() + ' ' + new URL(r.url()).pathname); });
      const sil = p.getByRole('button', { name: 'Sil', exact: true }).first();
      await sil.click();
      await p.waitForTimeout(1200);
      say(`C ${width} f2k4 Sil dialog`, await p.getByRole('dialog').last().evaluate((d) => { const r = d.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} | ${d.innerText.replace(/\n+/g, ' | ')}`; }).catch((e) => `no dialog ${e}`));
      say(`C ${width} links reads`, reads);
      await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
      // Materials › «Sahədə işlək» per orchard.
      for (const name of ['Şamaxı Bağı', 'Quba Bağı']) {
        if (name === 'Quba Bağı') await farm(p, /Quba Bağı|Şamaxı Bağı/, 'Quba Bağı');
        await go(p, '/materials', 1800);
        const tab = p.getByRole('tab', { name: /Sahədə işlək/ }).or(p.getByRole('button', { name: /Sahədə işlək/ })).first();
        if (await tab.count()) {
          await tab.click();
          await p.waitForTimeout(1200);
        }
        say(`C ${width} materials field ${name}`, await p.evaluate(() => document.querySelector('main').innerText.replace(/\n+/g, ' | ').slice(0, 1400)));
      }
      await p.context().close();
    });

// ---------------- G-2 kvartal «Sahədəki materiallar» section and the materials field group ----------------
if (only.includes('kvmats'))
  for (const width of [1280, 390])
    await step(`kvmats ${width}`, async () => {
      const p = await openApp(browser, '/orchards/f1k1', width, 900);
      await p.getByTestId('row-line').first().waitFor();
      await p.waitForTimeout(1200);
      const dump = async (tag) => {
        const sec = p.locator('[data-field-materials]').first();
        if (!(await sec.count())) return say(tag, 'no [data-field-materials]');
        const head = sec.locator('button').first();
        if ((await head.getAttribute('aria-expanded')) !== 'true') await head.click();
        await p.waitForTimeout(800);
        say(tag, await sec.evaluate((d) => `${d.innerText.replace(/\n+/g, ' | ').slice(0, 1200)} || links: ${[...d.querySelectorAll('a')].map((a) => a.innerText.trim()).join(', ')}`));
      };
      await dump(`F ${width} f1k1 field materials`);
      await farm(p, /Quba Bağı|Şamaxı Bağı/, 'Şamaxı Bağı');
      await go(p, '/orchards/f2k4');
      await dump(`F ${width} f2k4 field materials`);
      await go(p, '/materials', 1800);
      const g = p.locator('main').getByText('Məftil', { exact: true }).filter({ visible: true });
      say(`F ${width} materials Məftil visible count`, String(await g.count()));
      say(`F ${width} materials Məftil toggle`, await g.last().evaluate((e) => { const b = e.closest('button, [role="button"], summary, [aria-expanded]'); b?.click(); return b ? `${b.tagName} expanded=${b.getAttribute('aria-expanded')}` : 'no toggle'; }));
      await p.waitForTimeout(800);
      say(`F ${width} materials Şamaxı Məftil open`, await p.evaluate(() => { const t = document.querySelector('main').innerText; const i = t.indexOf('Məftil'); return t.slice(i, i + 700).replace(/\n+/g, ' | '); }));
      await p.context().close();
    });

// ---------------- G-2 archive section ----------------
if (only.includes('archive'))
  for (const width of [1280, 390])
    for (const email of ['sezon@shoomla.az', 'sezonbaxis@shoomla.az', 'teskilat@shoomla.az'])
      await step(`archive ${width} ${email}`, async () => {
        const p = await openApp(browser, '/orchards', width, 900, email);
        await p.waitForTimeout(1500);
        const scope = await p.evaluate(() => document.querySelector('header')?.innerText.replace(/\n/g, ' | ').slice(0, 120));
        say(`D ${width} ${email} header`, scope);
        if (email.startsWith('teskilat')) {
          const b = p.getByRole('button', { name: /Sezon Bağı|Böyük Bağ|Bütün bağlar/ }).first();
          if (await b.count()) {
            await b.click();
            await p.getByText('Bütün bağlar', { exact: true }).last().click();
            await p.waitForTimeout(1500);
          } else say(`D ${width} ${email}`, 'no orchard switch button visible');
        } else {
          // The archived f5k44 is in Böyük Bağ.
          const b = p.getByRole('button', { name: /Sezon Bağı|Böyük Bağ/ }).first();
          if (await b.count()) {
            await b.click();
            await p.getByText('Böyük Bağ', { exact: true }).last().click();
            await p.waitForTimeout(1500);
          } else say(`D ${width} ${email}`, 'no orchard switch button visible');
        }
        await go(p, '/orchards', 1500);
        const sum = p.locator('details summary');
        say(`D ${width} ${email} sections`, `${await sum.count()} | ${await p.evaluate(() => document.querySelector('header')?.innerText.replace(/\n/g, ' | ').slice(0, 120))}`);
        if (!(await sum.count())) return void (await p.context().close());
        say(`D ${width} ${email} head closed`, await sum.evaluate((s) => { const r = s.getBoundingClientRect(); return `${s.parentElement.open ? 'open' : 'closed'} ${Math.round(r.width)}x${Math.round(r.height)} ${s.innerText.replace(/\n/g, ' | ')}`; }));
        await sum.click();
        await p.waitForTimeout(300);
        say(`D ${width} ${email} open`, await p.locator('details').evaluate((d) => d.innerText.replace(/\n+/g, ' | ')));
        say(`D ${width} ${email} buttons`, await p.locator('details').evaluate((d) => [...d.querySelectorAll('button')].map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim()} ${Math.round(r.width)}x${Math.round(r.height)}`; })));
        say(`D ${width} ${email} overflowX`, await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth));
        if (email.startsWith('sezon@')) {
          const writes = [];
          p.on('request', (r) => { if (r.method() !== 'GET' && r.url().includes('/v1/')) writes.push(`${r.method()} ${new URL(r.url()).pathname}`); });
          await p.locator('details').getByRole('button', { name: 'Geri qaytar' }).click();
          await p.waitForTimeout(400);
          say(`D ${width} restore confirm`, await p.getByRole('dialog').last().evaluate((d) => d.innerText.replace(/\n+/g, ' | ')));
          await p.getByRole('dialog').last().getByRole('button', { name: /Geri qaytar|Qaytar|Təsdiq/ }).last().dblclick();
          await p.waitForTimeout(1500);
          say(`D ${width} restore result`, `writes ${JSON.stringify(writes)} toasts ${JSON.stringify(await p.locator('[data-toast]').allInnerTexts())} sections ${await p.locator('details').count()}`);
          say(`D ${width} restore list`, await p.evaluate(() => document.querySelector('main').innerText.replace(/\n+/g, ' | ').slice(0, 500)));
        }
        await p.context().close();
      });

// ---------------- land list KPI / paging, sezon@ ----------------
if (only.includes('list'))
  for (const width of [1280, 390])
    await step(`list ${width}`, async () => {
      const p = await openApp(browser, '/orchards', width, 900, 'sezon@shoomla.az');
      await p.waitForTimeout(1500);
      for (const name of ['Sezon Bağı', 'Böyük Bağ']) {
        await farm(p, /Sezon Bağı|Böyük Bağ/, name);
        await go(p, '/orchards', 1500);
        say(`E ${width} ${name} main`, await p.evaluate(() => document.querySelector('main').innerText.replace(/\n+/g, ' | ').slice(0, 700)));
        say(`E ${width} ${name} more`, await p.evaluate(() => [...document.querySelectorAll('main button')].map((b) => b.innerText.trim()).filter((t) => /Daha|daha/.test(t))));
        const more = p.getByRole('button', { name: /Daha/ }).first();
        if (await more.count()) {
          await more.click();
          await p.waitForTimeout(1500);
          say(`E ${width} ${name} after more`, await p.evaluate(() => [...document.querySelectorAll('main button')].map((b) => b.innerText.trim()).filter((t) => /Daha|daha/.test(t))));
          say(`E ${width} ${name} labels`, await p.evaluate(() => (document.querySelector('main').innerText.match(/\d+-(?:ci|cı|cü|cu) (?:parsel|kvartal)/g) ?? []).length));
          say(`E ${width} ${name} f5k44 present`, await p.evaluate(() => /Armud bağı[^|]*4-cü parsel/.test(document.querySelector('main').innerText) || !!document.querySelector('a[href$="/f5k44"]')));
        }
      }
      await p.context().close();
    });

await browser.close();
mkdirSync(new URL('./out/', import.meta.url), { recursive: true });
writeFileSync(new URL(`./out/r2-${only.join('+')}.txt`, import.meta.url), `${log.join('\n')}\n`);
