// Group gate land-b16-b17 round 1 (docs/process/PARITY_GATE.md): the app side of B16a / B16b / B16c / B14c / B17 on the
// MSW mock, measured with computed styles. Writes stay in the page's mock memory. Usage:
//   node scripts/parity/land-b16-b17-gate/app.mjs [width] [section,...]
// Sections: list, card, loss, mats, prompts, ring, b17, roles, allfarms; «all» (default) runs every one. The roles and
// allfarms sections sign out through «Çıxış», which the 390 layout hides in a menu: run them at 1280.
import { writeFileSync, mkdirSync } from 'node:fs';
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const only = (process.argv[3] ?? 'all').split(',');
const want = (name) => only.includes('all') || only.includes(name);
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
const writes = (p) => {
  const list = [];
  p.on('request', (r) => {
    if (r.method() !== 'GET' && r.url().includes('/v1/')) list.push(`${r.method()} ${new URL(r.url()).pathname}`);
  });
  return list;
};
const gets = (p, re) => {
  const list = [];
  p.on('request', (r) => {
    if (r.method() === 'GET' && re.test(r.url())) list.push(new URL(r.url()).pathname);
  });
  return list;
};
const st = (p, sel, props) =>
  p.evaluate(
    ([sel, props]) =>
      [...document.querySelectorAll(sel)].slice(0, 6).map((e) => {
        const c = getComputedStyle(e);
        const r = e.getBoundingClientRect();
        return `${(e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\n/g, ' ').slice(0, 70)} [${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}] ${props.map((k) => `${k}=${c[k]}`).join(' ')}`;
      }),
    [sel, props],
  );
const toasts = (p) => p.locator('[data-toast]').allInnerTexts();
const dialogText = (p) =>
  p.getByRole('dialog').last().evaluate((d) => {
    const r = d.getBoundingClientRect();
    return `${Math.round(r.width)}x${Math.round(r.height)} | ${d.innerText.replace(/\n+/g, ' | ')}`;
  });
const drawerFields = (p) =>
  p.getByRole('dialog').last().evaluate((d) =>
    [...d.querySelectorAll('input, select, textarea, [role="combobox"]')]
      .filter((e) => e.getBoundingClientRect().width > 0)
      .map((e) => {
        const id = e.id;
        const label = (id && d.querySelector(`label[for="${id}"]`)?.innerText) || e.getAttribute('aria-label') || e.placeholder || e.name || '?';
        const value = e.tagName === 'SELECT' ? e.selectedOptions[0]?.innerText : e.value ?? e.innerText;
        return `${label.trim()}=${(value || e.innerText || '').trim()}`;
      }),
  );
const rowCard = (p) =>
  p.evaluate(() => {
    const card = document.querySelector('[data-testid="row-card"]');
    if (!card) return null;
    const r = card.getBoundingClientRect();
    const c = getComputedStyle(card);
    return {
      box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} pad ${c.padding} radius ${c.borderRadius} border ${c.borderTopColor}`,
      lines: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    };
  });
const sezonFarm = async (p) => p.waitForTimeout(1200);

// ---------------- B16a list ----------------
if (want('list'))
  await step('list', async () => {
    const p = await openApp(browser, '/orchards/f1k1', width, 900);
    await p.getByTestId('row-line').first().waitFor();
    await p.waitForTimeout(500);
    say('A grid', await p.evaluate(() => {
      const g = document.querySelector('[data-testid="row-line"]').closest('.grid');
      const c = getComputedStyle(g);
      return `${c.gridTemplateColumns} gap ${c.columnGap}/${c.rowGap} | ${[...g.children].map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; }).join(' ; ')}`;
    }));
    say('A head', await st(p, 'main h2', ['fontSize', 'fontWeight', 'color']));
    say('A head icon', await p.evaluate(() => { const h = [...document.querySelectorAll('main h2')].find((e) => e.innerText.includes('Cərgələr')); const s = h.querySelector('svg'); const c = getComputedStyle(s); return `${s.getAttribute('class')} ${c.width} ${c.color}`; }));
    say('A caption/hint', await p.evaluate(() => { const h = [...document.querySelectorAll('main h2')].find((e) => e.innerText.includes('Cərgələr')); const cap = h.nextElementSibling; const hint = h.parentElement.parentElement.querySelector('p'); const f = (e) => { const c = getComputedStyle(e); return `${e.innerText} ${c.fontSize}/${c.fontWeight} ${c.color} mb ${c.marginBottom}`; }; return [f(cap), f(hint)]; }));
    say('A list box', await p.evaluate(() => { const l = document.querySelector('[data-testid="row-line"]').closest('ul').parentElement; const r = l.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} scrollH ${l.scrollHeight} maxH ${getComputedStyle(l).maxHeight} gap ${getComputedStyle(l.firstElementChild).rowGap}`; }));
    say('A rows', await p.evaluate(() => [1, 10, 50, 60, 61, 62, 63, 75].map((n) => {
      const el = document.querySelector(`[data-testid="row-line"][data-row="${n}"]`);
      if (!el) return `${n} missing`;
      const c = getComputedStyle(el);
      const dot = el.querySelector('[data-dot]'); const dc = getComputedStyle(dot);
      const parts = [...el.querySelectorAll('[data-part]')].map((x) => { const s = getComputedStyle(x); return `${x.innerText}(${s.fontSize}/${s.fontWeight} ${s.color}${s.fontStyle === 'italic' ? ' i' : ''})`; });
      return `${parts.join(' | ')} pad ${c.padding} gap ${c.columnGap} rad ${c.borderRadius} cur ${c.cursor} h ${Math.round(el.getBoundingClientRect().height)} dot ${dc.width}x${dc.height} r${dc.borderRadius} ${dc.backgroundColor}`;
    })));
    // Hover tint (prototype none).
    const r5 = p.locator('[data-testid="row-line"][data-row="5"]');
    await r5.hover();
    await p.waitForTimeout(200);
    say('A hover row 5 bg', await r5.evaluate((e) => getComputedStyle(e).backgroundColor));
    // Keyboard: focus row 5 and press Enter.
    await r5.focus();
    await p.keyboard.press('Tab');
    say('A focus after Tab', await p.evaluate(() => { const e = document.activeElement; const c = getComputedStyle(e); return `${e.dataset.row} outline ${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor} shadow ${c.boxShadow}`; }));
    await p.keyboard.press('Enter');
    await p.waitForTimeout(500);
    say('A Enter url', p.url());
    await p.keyboard.press('Space');
    await p.waitForTimeout(300);
    say('A Space keeps url', p.url());
    // Double click another row: one history entry.
    const before = await p.evaluate(() => history.length);
    await p.locator('[data-testid="row-line"][data-row="9"]').dblclick();
    await p.waitForTimeout(400);
    say('A dblclick history delta', (await p.evaluate(() => history.length)) - before);
    say('A selected row 9', await p.locator('[data-testid="row-line"][data-row="9"]').evaluate((e) => `${getComputedStyle(e).backgroundColor} aria-current=${e.getAttribute('aria-current')}`));
    await p.goBack();
    await p.waitForTimeout(400);
    say('A back url', p.url());
    await p.goBack();
    await p.waitForTimeout(400);
    say('A back2 url / card', `${p.url()} card=${await p.getByTestId('row-card').count()}`);
    say('A overflowX', await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth));
    // Typed rows.
    for (const q of ['999', 'abc', '0', '1.5', '-3']) {
      await p.goto(`http://localhost:5173/orchards/f1k1?row=${q}`);
      await p.getByTestId('row-line').first().waitFor();
      await p.waitForTimeout(300);
      say(`A typed row=${q}`, `card=${await p.getByTestId('row-card').count()}`);
    }
    await p.context().close();
  });

// ---------------- B16b card ----------------
if (want('card'))
  await step('card', async () => {
    const p = await openApp(browser, '/orchards/f1k1?row=1', width, 900);
    await p.getByTestId('row-card').waitFor();
    await p.waitForTimeout(800);
    say('B crumbs', await st(p, 'nav[aria-label] li', ['fontSize', 'fontWeight', 'color', 'cursor']));
    say('B card f1k1 r1', await rowCard(p));
    say('B card place', await p.evaluate(() => { const g = document.querySelector('[data-testid="row-card"]').parentElement; return [...g.children].map((e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${c.gridColumnStart}/${c.gridRowStart} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; }); }));
    say('B title/sub', await p.evaluate(() => { const c = document.querySelector('[data-testid="row-card"]'); const h = c.querySelector('h2'); const s = h.nextElementSibling; const ic = getComputedStyle(h.querySelector('svg')); const f = (e) => { const x = getComputedStyle(e); return `${e.innerText} ${x.fontSize}/${x.fontWeight} ${x.color} mb ${x.marginBottom}`; }; return [f(h), `icon ${ic.width} ${ic.color}`, f(s)]; }));
    say('B stats', await p.evaluate(() => [...document.querySelectorAll('[data-testid="row-card"] dl > div')].map((d) => { const dt = getComputedStyle(d.querySelector('dt')); const dd = getComputedStyle(d.querySelector('dd')); return `${d.innerText.replace(/\n/g, ' / ')} dt ${dt.fontSize} ${dt.color} dd ${dd.fontSize}/${dd.fontWeight} ${dd.color}`; })));
    say('B dl', await p.evaluate(() => { const c = getComputedStyle(document.querySelector('[data-testid="row-card"] dl')); return `gap ${c.columnGap} pb ${c.paddingBottom} mb ${c.marginBottom} border ${c.borderBottomWidth} ${c.borderBottomColor}`; }));
    say('B captions', await p.evaluate(() => [...document.querySelectorAll('[data-testid="row-card"] p')].map((e) => { const c = getComputedStyle(e); const t = e.querySelector('span:last-child'); const tc = t ? getComputedStyle(t) : null; return `${e.innerText} ${c.fontSize}/${c.fontWeight} ${c.color} ls ${c.letterSpacing} mb ${c.marginBottom}${tc ? ` tail ${tc.fontWeight} ${tc.color}` : ''}`; })));
    say('B section grid', await p.evaluate(() => { const g = document.querySelector('[data-testid="row-sections"]'); if (!g) return null; const c = getComputedStyle(g); const t = g.firstElementChild; const tc = getComputedStyle(t); const lab = getComputedStyle(t.querySelector('span')); const info = getComputedStyle(t.querySelectorAll('span')[1]); return `${c.gridTemplateColumns} gap ${c.columnGap} | tile bg ${tc.backgroundColor} border ${tc.borderTopColor} r ${tc.borderRadius} pad ${tc.padding} | label ${lab.fontSize}/${lab.fontWeight} ${lab.color} | info ${info.fontSize}/${info.fontWeight} ${info.color}`; }));
    say('B chips', await p.evaluate(() => [...document.querySelectorAll('[data-testid="row-section"] .inline-flex, [data-testid="row-split"]')].slice(0, 4).map((e) => { const c = getComputedStyle(e); const dot = getComputedStyle(e.querySelector('span')); const name = getComputedStyle(e.querySelectorAll('span')[1]); const n = getComputedStyle(e.querySelectorAll('span')[2]); return `${e.innerText.replace(/\n/g, ' ')} bg ${c.backgroundColor} border ${c.borderTopColor} r ${c.borderRadius} pad ${c.padding} gap ${c.columnGap} | dot ${dot.width} r ${dot.borderRadius} ${dot.backgroundColor} | name ${name.fontSize}/${name.fontWeight} | n ${n.fontSize}/${n.fontWeight} ${n.color}`; })));
    for (const n of [10, 50, 60, 61, 64]) {
      await p.locator(`[data-testid="row-line"][data-row="${n}"]`).click();
      await p.waitForTimeout(700);
      say(`B card f1k1 r${n}`, (await rowCard(p))?.lines);
    }
    say('B crumb trail r64', await p.locator('nav[aria-label] ol').innerText());
    await p.locator('nav[aria-label] a', { hasText: '1-ci kvartal' }).click();
    await p.waitForTimeout(500);
    say('B crumb label click', `${p.url()} card=${await p.getByTestId('row-card').count()}`);
    await p.goto('http://localhost:5173/orchards/f1k2?row=3');
    await p.getByTestId('row-card').waitFor();
    await p.waitForTimeout(800);
    say('B card f1k2 r3', (await rowCard(p))?.lines);
    say('B no-sections box', await p.evaluate(() => { const s = [...document.querySelectorAll('[data-testid="row-card"] span')].find((e) => e.innerText.startsWith('Seksiyasız')); if (!s) return null; const b = getComputedStyle(s.parentElement); const c = getComputedStyle(s); const ic = getComputedStyle(s.parentElement.querySelector('svg')); return `box bg ${b.backgroundColor} border ${b.borderTopColor} r ${b.borderRadius} pad ${b.padding} mb ${b.marginBottom} | text ${c.fontSize} ${c.color} | icon ${ic.width} ${ic.color}`; }));
    // Failed read: a row on a parcel the mock answers 404 for is out of range: no card.
    await p.context().close();
    // Sezon f4k3 (sections 60 + 40 m, Golden on section 1 of rows 1-6) and f4k1 (cleared rows 13-16, empty 17-20).
    const s = await openApp(browser, '/orchards/f4k3?row=1', width, 900, 'sezon@shoomla.az');
    await s.getByTestId('row-card').waitFor();
    await s.waitForTimeout(900);
    say('B card f4k3 r1', (await rowCard(s))?.lines);
    say('B empty tile button', await s.evaluate(() => [...document.querySelectorAll('[data-testid="row-card"] button')].filter((b) => b.innerText.includes('boş')).map((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${b.innerText} ${c.fontSize}/${c.fontWeight} ${c.color} bg ${c.backgroundColor} pad ${c.padding} r ${c.borderRadius} shadow ${c.boxShadow} h ${Math.round(r.height)} cur ${c.cursor}`; })));
    await s.locator('[data-testid="row-card"] button', { hasText: 'boş — əkmə qeyd et' }).first().click();
    await s.getByRole('dialog').waitFor();
    await s.waitForTimeout(700);
    say('B tile drawer', await drawerFields(s));
    await s.keyboard.press('Escape');
    await s.waitForTimeout(500);
    for (const n of [7, 13, 17]) {
      const u = n === 7 ? '/orchards/f4k3?row=7' : `/orchards/f4k1?row=${n}`;
      await s.goto(`http://localhost:5173${u}`);
      await s.getByTestId('row-card').waitFor();
      await s.waitForTimeout(900);
      say(`B card ${u}`, (await rowCard(s))?.lines);
    }
    say('B capnote style', await s.evaluate(() => { const d = [...document.querySelectorAll('[data-testid="row-card"] dd span')][0]; if (!d) return null; const c = getComputedStyle(d); return `${d.innerText} ${c.fontSize}/${c.fontWeight} ${c.color} display ${c.display}`; }));
    say('B no-sort', await st(s, '[data-testid="row-no-sort"], [data-testid="row-no-sort"] b', ['fontSize', 'fontWeight', 'color', 'marginBottom']));
    await s.context().close();
  });

// ---------------- B16c losses ----------------
if (want('loss'))
  await step('loss', async () => {
    const p = await openApp(browser, '/orchards/f1k1?row=61', width, 900);
    const w = writes(p);
    await p.getByTestId('row-card').waitFor();
    await p.waitForTimeout(900);
    say('C loss lines r61', await st(p, '[data-testid="row-loss"] > span', ['fontSize', 'color', 'lineHeight', 'minWidth']));
    say('C loss buttons r61', await p.evaluate(() => [...document.querySelectorAll('[data-testid="row-loss"] button')].map((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); const ic = getComputedStyle(b.querySelector('svg')); return `${b.innerText || 'trash'} title=${b.title} ${c.fontSize}/${c.fontWeight} ${c.color} bg ${c.backgroundColor} border ${c.borderTopColor} r ${c.borderRadius} pad ${c.padding} ${Math.round(r.width)}x${Math.round(r.height)} icon ${ic.width} ${ic.color}`; })));
    await p.locator('[data-testid="row-loss"] button', { hasText: 'Yenidən əkin' }).first().click();
    await p.getByRole('dialog').waitFor();
    await p.waitForTimeout(500);
    say('C replant dialog', await dialogText(p));
    const save = p.getByRole('dialog').getByRole('button', { name: 'Əkildi qeyd et' });
    await save.dblclick();
    await p.waitForTimeout(1800);
    say('C replant writes after dblclick', w.splice(0));
    say('C toasts', await toasts(p));
    say('C r61 after replant', (await rowCard(p))?.lines);
    say('C list r60..62 after', await p.evaluate(() => [60, 61, 62].map((n) => document.querySelector(`[data-testid="row-line"][data-row="${n}"]`).innerText.replace(/\n/g, ' | '))));
    say('C attribute Ölçü after', await p.evaluate(() => [...document.querySelectorAll('main dt, main dd')].map((e) => e.innerText).join(' | ').match(/Ölçü \| [^|]+/)?.[0] ?? null));
    // Void on row 10 (ls-e3-1).
    await p.locator('[data-testid="row-line"][data-row="10"]').click();
    await p.waitForTimeout(900);
    say('C r10 before void', (await rowCard(p))?.lines);
    say('C list r10 before', await p.locator('[data-testid="row-line"][data-row="10"]').innerText());
    await p.locator('[data-testid="row-loss"] button[title^="Yanlış"]').first().click();
    await p.getByRole('dialog').waitFor();
    await p.waitForTimeout(400);
    say('C void dialog', await dialogText(p));
    const confirm = p.getByRole('dialog').getByRole('button', { name: 'Ləğv et' });
    say('C void confirm disabled (empty reason)', `${await confirm.isDisabled()} aria=${await confirm.getAttribute('aria-disabled')}`);
    await p.getByRole('dialog').getByRole('textbox').last().fill('səhv yazılıb');
    await confirm.dblclick();
    await p.waitForTimeout(1800);
    say('C void writes after dblclick', w.splice(0));
    say('C r10 after void', (await rowCard(p))?.lines);
    say('C list r10 after', await p.locator('[data-testid="row-line"][data-row="10"]').innerText());
    await p.context().close();
    // Blocked replant: ls-e3-1 on row 10 in a fresh mock.
    const b = await openApp(browser, '/orchards/f1k1?row=10', width, 900);
    await b.getByTestId('row-card').waitFor();
    await b.waitForTimeout(900);
    await b.locator('[data-testid="row-loss"] button', { hasText: 'Yenidən əkin' }).first().click();
    await b.getByRole('dialog').waitFor();
    await b.waitForTimeout(900);
    say('C blocked dialog', await dialogText(b));
    await b.keyboard.press('Escape');
    await b.waitForTimeout(300);
    say('C Escape closes replant', await b.getByRole('dialog').count());
    await b.context().close();
    // Cleared row f4k1 r13 as sezon; and a move (none seeded?) check via the timeline later.
    const s = await openApp(browser, '/orchards/f4k1?row=13', width, 900, 'sezon@shoomla.az');
    await s.getByTestId('row-card').waitFor();
    await s.waitForTimeout(900);
    say('C f4k1 r13', (await rowCard(s))?.lines);
    say('C f4k1 list r13', await s.locator('[data-testid="row-line"][data-row="13"]').innerText());
    say('C f4k1 list r13 style', await st(s, '[data-testid="row-line"][data-row="13"] [data-part], [data-testid="row-line"][data-row="13"] [data-dot]', ['color', 'fontStyle', 'backgroundColor', 'boxShadow']));
    await s.context().close();
  });

// ---------------- B16c materials ----------------
if (want('mats'))
  await step('mats', async () => {
    const p = await openApp(browser, '/orchards/f1k1?row=1', width, 900);
    await p.getByTestId('row-material').first().waitFor();
    await p.waitForTimeout(500);
    say('D mats r1', await p.evaluate(() => [...document.querySelectorAll('[data-testid="row-material"]')].map((e) => e.innerText.replace(/\n/g, ' | '))));
    say('D mat line style', await p.evaluate(() => { const e = document.querySelector('[data-testid="row-material"]'); const c = getComputedStyle(e); const sp = [...e.querySelector('div').children].map((x) => { const s = getComputedStyle(x); return `${(x.innerText || x.tagName).slice(0, 30)} ${s.fontSize}/${s.fontWeight} ${s.color} w ${Math.round(x.getBoundingClientRect().width)} ta ${s.textAlign}`; }); return `pad ${c.padding} border ${c.borderBottomWidth} ${c.borderBottomColor} || ${sp.join(' || ')}`; }));
    say('D mat buttons', await st(p, '[data-testid="row-material"] button', ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderRadius', 'padding', 'minHeight']));
    say('D info', await p.evaluate(() => { const e = document.querySelector('[data-testid="row-materials-info"]'); const c = getComputedStyle(e); const a = e.querySelector('a'); const ac = a ? getComputedStyle(a) : null; return `${e.innerText} | ${c.fontSize} ${c.color} lh ${c.lineHeight} mt ${c.marginTop} | link ${a ? `${ac.fontSize}/${ac.fontWeight} ${ac.color} ${ac.textDecorationLine}` : 'none'}`; }));
    await p.locator('[data-testid="row-material"]').filter({ hasText: 'Tros' }).getByRole('button', { name: 'Anbara qaytar' }).click();
    await p.getByRole('dialog').waitFor();
    await p.waitForTimeout(400);
    say('D return dialog', await dialogText(p));
    await p.getByRole('dialog').getByRole('button', { name: 'İmtina' }).click();
    await p.waitForTimeout(300);
    await p.locator('[data-testid="row-material"]').filter({ hasText: 'Məftil' }).getByRole('button', { name: 'Yararsız' }).click();
    await p.getByRole('dialog').waitFor();
    await p.waitForTimeout(400);
    say('D unusable dialog', await dialogText(p));
    await p.getByRole('dialog').getByRole('button', { name: 'İmtina' }).click();
    await p.locator('[data-testid="row-line"][data-row="84"]').click();
    await p.waitForTimeout(900);
    say('D mats r84', await p.evaluate(() => [...document.querySelectorAll('[data-testid="row-material"]')].map((e) => e.innerText.replace(/\n/g, ' | '))));
    await p.locator('[data-testid="row-materials-info"] a').click();
    await p.waitForTimeout(700);
    say('D link url', p.url());
    await p.context().close();
    const s = await openApp(browser, '/orchards/f4k1?row=1', width, 900, 'sezon@shoomla.az');
    await s.getByTestId('row-card').waitFor();
    await s.waitForTimeout(1200);
    say('D sezon f4k1 r1 mats', await s.evaluate(() => document.querySelector('[data-testid="row-materials"]')?.innerText.replace(/\n/g, ' | ')));
    await s.context().close();
    for (const email of ['muhasib@shoomla.az', 'aqronom@shoomla.az', 'baxis@shoomla.az']) {
      const v = await openApp(browser, '/orchards/f1k1?row=61', width, 900, email);
      await v.getByTestId('row-card').waitFor().catch(() => {});
      await v.waitForTimeout(1200);
      say(`D role ${email}`, await v.evaluate(() => ({
        url: location.pathname + location.search,
        card: !!document.querySelector('[data-testid="row-card"]'),
        buttons: [...document.querySelectorAll('main button')].filter((b) => b.offsetParent).map((b) => (b.innerText.trim() || b.title).slice(0, 30)).filter((t) => /Əkmə qeyd et|Redaktə|^Sil$|Yenidən əkin|Yanlış yazılmış|Anbara qaytar|Yararsız|boş/.test(t)),
        link: document.querySelector('[data-testid="row-materials-info"] a')?.innerText ?? 'text only',
        info: document.querySelector('[data-testid="row-materials-info"]')?.innerText ?? null,
      })));
      await v.context().close();
    }
  });

// ---------------- B16a prompts ----------------
if (want('prompts'))
  await step('prompts', async () => {
    const s = await openApp(browser, '/orchards/f4k1', width, 900, 'sezon@shoomla.az');
    await s.getByTestId('row-line').first().waitFor();
    await s.waitForTimeout(800);
    say('E banner', await s.evaluate(() => { const t = [...document.querySelectorAll('main span')].find((e) => /cərgə sortsuz/.test(e.innerText) && e.children.length === 0); if (!t) return null; const b = t.parentElement; const c = getComputedStyle(b); const tc = getComputedStyle(t); const btn = b.querySelector('button'); const bc = btn ? getComputedStyle(btn) : null; return `box bg ${c.backgroundColor} border ${c.borderTopColor} r ${c.borderRadius} pad ${c.padding} mb ${c.marginBottom} | text «${t.innerText}» ${tc.fontSize} ${tc.color} ws ${tc.whiteSpace} ${tc.textOverflow} | btn ${btn ? `«${btn.innerText}» ${bc.fontSize}/${bc.fontWeight} ${bc.color} bg ${bc.backgroundColor} pad ${bc.padding} r ${bc.borderRadius} ${bc.boxShadow} h ${Math.round(btn.getBoundingClientRect().height)}` : 'none'}`; }));
    say('E rows 12..20', await s.evaluate(() => [12, 13, 16, 17, 20].map((n) => document.querySelector(`[data-testid="row-line"][data-row="${n}"]`).innerText.replace(/\n/g, ' | '))));
    await s.locator('main button', { hasText: 'Əkmə qeyd et' }).last().click();
    await s.getByRole('dialog').waitFor();
    await s.waitForTimeout(700);
    say('E banner drawer', await drawerFields(s));
    await s.keyboard.press('Escape');
    await s.waitForTimeout(400);
    await s.goto('http://localhost:5173/orchards/f4k3');
    await s.getByTestId('row-line').first().waitFor();
    await s.waitForTimeout(900);
    say('E chips', await st(s, 'main button, main span', ['fontSize']).then(() => s.evaluate(() => [...document.querySelectorAll('main button, main span')].filter((e) => /boşdur/.test(e.innerText) && /^(BUTTON|SPAN)$/.test(e.tagName) && e.children.length <= 1).map((e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); const wrap = getComputedStyle(e.parentElement); return `${e.tagName} «${e.innerText}» ${c.fontSize}/${c.fontWeight} ${c.color} bg ${c.backgroundColor} pad ${c.padding} r ${c.borderRadius} ${c.boxShadow.replace(/rgba\(0, 0, 0, 0\) 0px 0px 0px 0px, /g, '')} h ${Math.round(r.height)} | wrap gap ${wrap.columnGap} mt ${wrap.marginTop} pos ${Math.round(r.x)},${Math.round(r.y)}`; }))));
    say('E attr card order', await s.evaluate(() => { const card = document.querySelector('main h2').closest('[class*="rounded"]'); return card.innerText.split('\n').filter(Boolean).slice(-14); }));
    await s.locator('main button', { hasText: 'boşdur — əkmə qeyd et' }).first().click();
    await s.getByRole('dialog').waitFor();
    await s.waitForTimeout(700);
    say('E chip drawer', await drawerFields(s));
    await s.context().close();
    for (const email of ['sezonbaxis@shoomla.az']) {
      const v = await openApp(browser, '/orchards/f4k3?row=1', width, 900, email);
      await v.getByTestId('row-line').first().waitFor();
      await v.waitForTimeout(1200);
      say(`E viewer ${email}`, await v.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => /boşdur|cərgə sortsuz|^boş$/.test(e.innerText?.trim() ?? '') && e.children.length <= 1 && /^(BUTTON|SPAN)$/.test(e.tagName)).map((e) => `${e.tagName} «${e.innerText}» cur ${getComputedStyle(e).cursor}`)));
      await v.context().close();
    }
  });

// ---------------- B14c ring ----------------
if (want('ring'))
  await step('ring', async () => {
    const p = await openApp(browser, '/orchards/f1k1?row=70', width, 900);
    await p.getByTestId('row-line').first().waitFor();
    await p.waitForTimeout(700);
    const rows = () => p.evaluate(() => {
      const all = [...document.querySelectorAll('[data-testid="row-line"]')];
      const ringed = all.filter((el) => getComputedStyle(el).boxShadow !== 'none').map((el) => +el.dataset.row);
      const dim = all.filter((el) => getComputedStyle(el).opacity === '0.4').length;
      const r70 = getComputedStyle(all[69]);
      return `ringed ${ringed.length ? `${ringed[0]}..${ringed.at(-1)} (${ringed.length})` : 'none'} dim ${dim} | r70 ${r70.backgroundColor} ${r70.boxShadow} op ${r70.opacity} | r1 ${getComputedStyle(all[0]).boxShadow} op ${getComputedStyle(all[0]).opacity}`;
    });
    say('F none', await rows());
    await p.getByRole('button', { name: /^Filtr/ }).click();
    const finder = p.getByRole('region', { name: 'Sort tapıcı' });
    await finder.getByRole('button', { name: 'Fuji', exact: true }).click();
    await p.waitForTimeout(1000);
    say('F Fuji', await rows());
    say('F hits', await finder.locator('a').allInnerTexts());
    await finder.getByRole('button', { name: 'Golden', exact: true }).click();
    await p.waitForTimeout(1000);
    say('F Golden', await rows());
    await p.getByRole('button', { name: /^Filtr/ }).click();
    await p.waitForTimeout(500);
    say('F panel closed', await rows());
    await p.locator('[data-testid="row-line"][data-row="64"]').click();
    await p.waitForTimeout(500);
    say('F pick r64 under ring', await p.locator('[data-testid="row-line"][data-row="64"]').evaluate((e) => { const c = getComputedStyle(e); return `${c.backgroundColor} ${c.boxShadow} ${c.opacity}`; }));
    await p.getByRole('button', { name: /^Filtr/ }).click();
    await finder.getByRole('button', { name: /Təmizlə/ }).click();
    await p.waitForTimeout(600);
    say('F cleared', await rows());
    await p.context().close();
  });

// ---------------- B17 ----------------
if (want('b17'))
  await step('b17', async () => {
    const p = await openApp(browser, '/orchards/f1k1', width, 900);
    const w = writes(p);
    const links = gets(p, /\/links/);
    await p.getByTestId('row-line').first().waitFor();
    await p.waitForTimeout(500);
    const sil = p.getByRole('button', { name: 'Sil', exact: true }).first();
    await sil.dblclick();
    await p.getByRole('dialog').waitFor();
    await p.waitForTimeout(600);
    say('G links reads after dblclick Sil', links.splice(0));
    say('G dialog count', await p.getByRole('dialog').count());
    say('G archive dialog', await dialogText(p));
    say('G dialog parts', await p.getByRole('dialog').evaluate((d) => {
      const f = (e) => { if (!e) return null; const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${e.tagName} ${c.fontSize}/${c.fontWeight} ${c.color} bg ${c.backgroundColor} border ${c.borderTopWidth} ${c.borderTopColor} r ${c.borderRadius} pad ${c.padding} lh ${c.lineHeight} mb ${c.marginBottom} ${Math.round(r.width)}x${Math.round(r.height)}`; };
      const icon = d.querySelector('svg')?.parentElement;
      return {
        card: f(d),
        icon: f(icon) + ` svg ${getComputedStyle(d.querySelector('svg')).color}`,
        title: f(d.querySelector('h2')),
        box: f(d.querySelector('[data-testid="archive-links"]')),
        label: f(d.querySelector('label')),
        textarea: f(d.querySelector('textarea')) + ` resize ${getComputedStyle(d.querySelector('textarea')).resize} rows ${d.querySelector('textarea').rows} ph «${d.querySelector('textarea').placeholder}»`,
        buttons: [...d.querySelectorAll('button')].filter((b) => b.innerText.trim()).map(f),
      };
    }));
    const box = p.getByRole('dialog').getByRole('textbox');
    const btn = p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' });
    for (const v of ['', 'ab', ' ab ', '   ', 'abc', ' sınaq ']) {
      await box.fill(v);
      await p.waitForTimeout(250);
      say(`G reason «${v}»`, await btn.evaluate((b) => { const c = getComputedStyle(b); return `bg ${c.backgroundColor} cur ${c.cursor} aria-disabled ${b.getAttribute('aria-disabled')} disabled ${b.disabled}`; }));
    }
    await box.fill('ab');
    await btn.click({ force: true });
    await p.waitForTimeout(400);
    say('G short click: writes / toasts / open', `${JSON.stringify(w.splice(0))} ${JSON.stringify(await toasts(p))} ${await p.getByRole('dialog').count()}`);
    await box.fill('ab');
    await box.press('Enter');
    await p.waitForTimeout(300);
    say('G Enter in textarea', `${JSON.stringify(w.splice(0))} value=${JSON.stringify(await box.inputValue())}`);
    await p.getByRole('dialog').getByRole('button', { name: 'İmtina' }).click();
    await p.waitForTimeout(300);
    await sil.click();
    await p.getByRole('dialog').waitFor();
    await p.waitForTimeout(400);
    say('G reopen reason', JSON.stringify(await p.getByRole('dialog').getByRole('textbox').inputValue()));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    say('G Escape closes', await p.getByRole('dialog').count());
    await sil.click();
    await p.getByRole('dialog').waitFor();
    await p.waitForTimeout(400);
    await p.getByRole('dialog').getByRole('textbox').fill('  sınaq  ');
    await p.waitForTimeout(250);
    await p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' }).dblclick();
    await p.waitForURL((u) => !u.pathname.includes('f1k1'), { timeout: 8000 });
    await p.waitForTimeout(1000);
    say('G archive writes', w.splice(0));
    say('G after archive url / toasts', `${p.url()} ${JSON.stringify(await toasts(p))}`);
    const sec = () => p.evaluate(() => {
      const d = document.querySelector('details');
      if (!d) return null;
      const s = d.querySelector('summary');
      const f = (e) => { const c = getComputedStyle(e); return `${(e.textContent || e.tagName).replace(/\n/g, ' ')} ${c.fontSize}/${c.fontWeight} ${c.color} w ${c.width}`; };
      const sc = getComputedStyle(s);
      return {
        head: `${s.innerText.replace(/\n/g, ' | ')} bg ${sc.backgroundColor} pad ${sc.padding} gap ${sc.columnGap} h ${Math.round(s.getBoundingClientRect().height)}`,
        headParts: [...s.children].map(f),
        card: (() => { const c = getComputedStyle(d.parentElement); const r = d.parentElement.getBoundingClientRect(); return `mt ${c.marginTop} r ${c.borderRadius} border ${c.borderTopColor} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}`; })(),
        rows: [...d.querySelectorAll('[data-testid="archived-row"]')].map((r) => { const c = getComputedStyle(r); return `${r.innerText.replace(/\n/g, ' | ')} pad ${c.padding} gap ${c.columnGap} border ${c.borderTopColor}`; }),
        rowParts: [...(d.querySelector('[data-testid="archived-row"] span')?.children ?? [])].map(f),
        buttons: [...d.querySelectorAll('[data-testid="archived-row"] button')].map((b) => { const c = getComputedStyle(b); return `${b.innerText} ${c.fontSize}/${c.fontWeight} ${c.color} bg ${c.backgroundColor} border ${c.borderTopColor} r ${c.borderRadius} pad ${c.padding} h ${Math.round(b.getBoundingClientRect().height)}`; }),
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
      };
    });
    say('G section closed', await sec());
    await p.locator('details summary').click();
    await p.waitForTimeout(300);
    say('G section open', await sec());
    await p.locator('details summary').focus();
    await p.keyboard.press('Enter');
    await p.waitForTimeout(200);
    say('G summary Enter toggles', await p.evaluate(() => document.querySelector('details').open));
    await p.keyboard.press('Enter');
    await p.waitForTimeout(200);
    // Typed URL of an archived parcel.
    await p.evaluate(() => { history.pushState({}, '', '/orchards/f1k1?row=3'); dispatchEvent(new PopStateEvent('popstate')); });
    await p.waitForTimeout(1000);
    say('G archived parcel URL', p.url());
    // Restore with the confirm, double click.
    if (!(await p.evaluate(() => document.querySelector('details')?.open))) await p.locator('details summary').click();
    await p.getByRole('button', { name: 'Geri qaytar' }).first().click();
    await p.getByRole('dialog').waitFor();
    await p.waitForTimeout(300);
    say('G restore confirm', await dialogText(p));
    await p.getByRole('dialog').getByRole('button', { name: 'Geri qaytar' }).dblclick();
    await p.waitForTimeout(1500);
    say('G restore writes', w.splice(0));
    say('G after restore', `${JSON.stringify(await toasts(p))} section=${JSON.stringify(await sec())}`);
    // Delete the unlinked f2k4 (Şamaxı Bağı).
    await p.evaluate(() => { history.pushState({}, '', '/orchards/f2k4'); dispatchEvent(new PopStateEvent('popstate')); });
    await p.waitForTimeout(800);
    await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
    await p.getByText('Şamaxı Bağı', { exact: true }).last().click();
    await p.waitForTimeout(1300);
    await p.getByRole('button', { name: 'Sil', exact: true }).first().click();
    await p.getByRole('dialog').waitFor();
    await p.waitForTimeout(500);
    say('G delete dialog', await dialogText(p));
    say('G delete parts', await p.getByRole('dialog').evaluate((d) => [...d.querySelectorAll('h2, p, button')].map((e) => { const c = getComputedStyle(e); return `${e.innerText.slice(0, 40)} ${c.fontSize}/${c.fontWeight} ${c.color} bg ${c.backgroundColor} lh ${c.lineHeight} mb ${c.marginBottom} mt ${c.marginTop}`; })));
    await p.getByRole('dialog').getByRole('button', { name: 'Sil', exact: true }).dblclick();
    await p.waitForTimeout(1500);
    say('G delete writes', w.splice(0));
    say('G after delete', `${p.url()} ${JSON.stringify(await toasts(p))}`);
    await p.context().close();
  });

// ---------------- roles on the archive section and the detail ----------------
if (want('roles'))
  await step('roles', async () => {
    // Archive f1k2 as Sahib, then sign out and in as each role in the same page (the mock memory stays).
    const p = await openApp(browser, '/orchards/f1k2', width, 900);
    await p.getByTestId('row-line').first().waitFor();
    await p.getByRole('button', { name: 'Sil', exact: true }).first().click();
    await p.getByRole('dialog').getByRole('textbox').fill('rol sınağı');
    await p.waitForTimeout(250);
    await p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' }).click();
    await p.waitForURL((u) => !u.pathname.includes('f1k2'));
    await p.waitForTimeout(800);
    const relog = async (email) => {
      const menu = p.getByRole('button', { name: /Elçin|Sahib|Menecer|Mühasib|Aqronom|Baxış|Operator|hesab|profil/i }).last();
      const out = p.getByRole('button', { name: 'Çıxış' }).or(p.getByRole('menuitem', { name: 'Çıxış' }));
      if (!(await out.count())) await menu.click().catch(() => {});
      await out.first().click();
      await p.getByLabel('E-poçt').waitFor();
      await p.getByLabel('E-poçt').fill(email);
      await p.getByLabel('Parol').fill('demo1234');
      await p.getByRole('button', { name: 'Daxil ol' }).click();
      await p.waitForTimeout(1500);
    };
    for (const email of ['menecer@shoomla.az', 'muhasib@shoomla.az', 'aqronom@shoomla.az', 'baxis@shoomla.az', 'operator@shoomla.az', 'teskilat@shoomla.az']) {
      await step(`role ${email}`, async () => {
        await relog(email);
        await p.evaluate(() => { history.pushState({}, '', '/orchards'); dispatchEvent(new PopStateEvent('popstate')); });
        await p.waitForTimeout(1200);
        const sum = p.locator('details summary');
        if (await sum.count()) await sum.click();
        await p.waitForTimeout(300);
        say(`H ${email} list`, await p.evaluate(() => ({
          url: location.pathname,
          archive: document.querySelector('details')?.innerText.replace(/\n/g, ' | ') ?? null,
        })));
        await p.evaluate(() => { history.pushState({}, '', '/orchards/f1k1?row=10'); dispatchEvent(new PopStateEvent('popstate')); });
        await p.waitForTimeout(1500);
        say(`H ${email} detail`, await p.evaluate(() => ({
          url: location.pathname + location.search,
          card: !!document.querySelector('[data-testid="row-card"]'),
          writes: [...document.querySelectorAll('main button')].filter((b) => b.offsetParent).map((b) => (b.innerText.trim() || b.title).slice(0, 30)).filter((t) => /Əkmə qeyd et|Redaktə|^Sil$|Yenidən əkin|Yanlış yazılmış|Anbara qaytar|Yararsız|boş/.test(t)),
          banner: [...document.querySelectorAll('main span')].find((e) => /cərgə sortsuz/.test(e.innerText) && !e.children.length)?.innerText ?? null,
        })));
      });
    }
    await p.context().close();
  });

// ---------------- «Bütün bağlar» (teskilat over f4 / f5) and the season viewer ----------------
if (want('allfarms'))
  await step('allfarms', async () => {
    const p = await openApp(browser, '/orchards/f4k1', width, 900, 'sezon@shoomla.az');
    await p.getByTestId('row-line').first().waitFor();
    await p.getByRole('button', { name: 'Sil', exact: true }).first().click();
    await p.getByRole('dialog').getByRole('textbox').fill('bütün bağlar sınağı');
    await p.waitForTimeout(250);
    await p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' }).click();
    await p.waitForURL((u) => !u.pathname.includes('f4k1'));
    await p.waitForTimeout(800);
    const relog = async (email) => {
      await p.getByRole('button', { name: 'Çıxış' }).first().click();
      await p.getByLabel('E-poçt').waitFor();
      await p.getByLabel('E-poçt').fill(email);
      await p.getByLabel('Parol').fill('demo1234');
      await p.getByRole('button', { name: 'Daxil ol' }).click();
      await p.waitForTimeout(1500);
    };
    for (const email of ['teskilat@shoomla.az', 'sezonbaxis@shoomla.az']) {
      await step(`all ${email}`, async () => {
        await relog(email);
        if (email.startsWith('teskilat')) {
          await p.getByRole('button', { name: /Sezon Bağı|Böyük Bağ|Bütün bağlar/ }).first().click();
          await p.getByText('Bütün bağlar', { exact: true }).last().click();
          await p.waitForTimeout(1200);
        }
        await p.evaluate(() => { history.pushState({}, '', '/orchards'); dispatchEvent(new PopStateEvent('popstate')); });
        await p.waitForTimeout(1500);
        const sum = p.locator('details summary');
        if (await sum.count()) await sum.click();
        await p.waitForTimeout(300);
        say(`I ${email} list`, await p.evaluate(() => ({
          scope: document.querySelector('header')?.innerText.replace(/\n/g, ' | ').slice(0, 120),
          archive: document.querySelector('details')?.innerText.replace(/\n/g, ' | ') ?? null,
        })));
        await p.evaluate(() => { history.pushState({}, '', '/orchards/f4k3?row=1'); dispatchEvent(new PopStateEvent('popstate')); });
        await p.waitForTimeout(1800);
        say(`I ${email} detail f4k3 r1`, await p.evaluate(() => ({
          url: location.pathname + location.search,
          card: document.querySelector('[data-testid="row-card"]')?.innerText.split('\n').filter(Boolean).slice(0, 18) ?? null,
          writes: [...document.querySelectorAll('main button')].filter((b) => b.offsetParent).map((b) => (b.innerText.trim() || b.title).slice(0, 30)).filter((t) => /Əkmə qeyd et|Redaktə|^Sil$|Yenidən əkin|Yanlış yazılmış|Anbara qaytar|Yararsız|boş/.test(t)),
          prompts: [...document.querySelectorAll('main span')].filter((e) => /boşdur|cərgə sortsuz|^boş$/.test(e.innerText.trim()) && e.children.length <= 1).map((e) => e.innerText),
        })));
      });
    }
    await p.context().close();
  });

await browser.close();
mkdirSync(new URL('./out/', import.meta.url), { recursive: true });
writeFileSync(new URL(`./out/app-${width}-${only.join('+')}.txt`, import.meta.url), `${log.join('\n')}\n`);
