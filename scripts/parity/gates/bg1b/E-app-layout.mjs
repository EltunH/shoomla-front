// Gate BG1b checker E: app «Tənzimləmələr» layout (Sahib f1) and every role / scope view.
// Usage: node scripts/parity/gates/bg1b/E-app-layout.mjs [width=1280] [part=all: layout|roles|scope]
import { launchLocked, openCfg, show, wait, rows, style, pickFarm, runPart, navTo } from './E-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await launchLocked();
try {
  await runPart('layout', part, async () => {
    const p = await openCfg(browser, width);
    show('url', p.url());
    show('title / subtitle', [await p.locator('main h1').innerText(), await p.locator('main h1 + p').innerText().catch(() => null)]);
    show('main buttons above first card', await p.evaluate(() => { const s = document.querySelector('main section'); const y = s?.getBoundingClientRect().y ?? 0; return [...document.querySelectorAll('main button')].filter((b) => b.getBoundingClientRect().y < y && b.getBoundingClientRect().width > 0).map((b) => b.innerText.trim() || b.getAttribute('aria-label')); }));
    show('callouts', await p.locator('main [role="note"], main [role="status"]').allInnerTexts());
    show('search / table', [await p.locator('main input[type="search"]').count(), await p.locator('main table').count()]);
    show('cards', await p.locator('main section').evaluateAll((a) => a.map((s) => { const r = s.getBoundingClientRect(); const c = getComputedStyle(s); return `${s.querySelector('h2')?.innerText}|${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}|${c.borderTopColor}|${c.borderRadius}|${c.backgroundColor}`; })));
    show('card gaps', await p.locator('main section').evaluateAll((a) => a.slice(1).map((s, i) => Math.round(s.getBoundingClientRect().top - a[i].getBoundingClientRect().bottom))));
    show('head', await style(p.locator('main section').first().locator('div').first()));
    show('head title', await style(p.locator('main section h2').first()));
    show('head icon', await p.locator('main section').first().locator('svg').first().evaluate((e) => `${e.getAttribute('class')}|${getComputedStyle(e).color}|${Math.round(e.getBoundingClientRect().width)}`));
    const row = p.locator('main section').first().locator(':scope > div').nth(1);
    show('row', await style(row));
    show('row border-bottom', await row.evaluate((e) => getComputedStyle(e).borderBottomColor));
    show('row label / desc', [await style(row.locator('p').first()), await style(row.locator('p').nth(1)), await row.locator('p').nth(1).evaluate((e) => `${getComputedStyle(e).lineHeight}|max ${getComputedStyle(e).maxWidth}|mt ${getComputedStyle(e).marginTop}`)]);
    show('control col', await row.evaluate((r) => { const c = r.lastElementChild; const s = getComputedStyle(c); const b = c.getBoundingClientRect(); return `${Math.round(b.x)} w${Math.round(b.width)} min ${s.minWidth} max ${s.maxWidth}`; }));
    for (const l of await rows(p)) show('ROW', l);
    show('inputs', await p.locator('main input').evaluateAll((a) => a.map((i) => { const c = getComputedStyle(i); const r = i.getBoundingClientRect(); return `${i.getAttribute('aria-label')}|${i.type}|«${i.value}»|ph«${i.placeholder}»|${Math.round(r.width)}x${Math.round(r.height)}|${c.fontSize}|r${c.borderRadius}|${c.padding}|${c.borderTopColor}|dis=${i.disabled}|tnum=${i.classList.contains('tnum')}|max=${i.max}`; })));
    show('segments', await p.locator('main [role="group"]').evaluateAll((a) => a.map((g) => { const gc = getComputedStyle(g); return `${g.getAttribute('aria-label')} [${gc.borderTopColor} r${gc.borderRadius}]: ${[...g.querySelectorAll('button')].map((b) => { const c = getComputedStyle(b); return `${b.innerText}${b.getAttribute('aria-pressed') === 'true' ? '*' : ''} ${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)} ${c.backgroundColor} ${c.color} ${c.fontSize}/${c.fontWeight} ${c.padding} dis=${b.disabled} cur=${c.cursor}`; }).join(' · ')}`; })));
    show('hints', await p.getByText(/^default: /).evaluateAll((a) => a.map((e) => `${e.innerText}|${getComputedStyle(e).fontSize}/${getComputedStyle(e).fontWeight}|${getComputedStyle(e).color}`)));
    show('tezliklə wrappers', await p.locator('main [title="Tezliklə"], main [aria-label*="ezliklə"]').evaluateAll((a) => a.map((e) => e.innerText.slice(0, 60))));
    show('salary month row', await p.locator('main input[type="month"]').evaluateAll((a) => a.map((i) => { const r = i.getBoundingClientRect(); return `${i.value}|max ${i.max}|${Math.round(r.width)}x${Math.round(r.height)}`; })));
    show('Təsdiqlə… btn', await p.getByRole('button', { name: 'Təsdiqlə…' }).evaluateAll((a) => a.map((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${c.backgroundColor}|${c.color}|${c.cursor}|dis=${b.disabled}|${Math.round(r.width)}x${Math.round(r.height)}|${c.fontSize}/${c.fontWeight}|${c.padding}|r${c.borderRadius}`; })));
    show('scrollWidth / innerWidth', await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]));
    show('sub-nav last items', width >= 768
      ? await p.locator('nav a[href^="/registry/"]').evaluateAll((a) => a.slice(-4).map((x) => `${x.innerText}|${x.getAttribute('aria-current')}`))
      : await p.locator('#registry-section option').evaluateAll((a) => a.map((o) => `${o.value}=${o.innerText}${o.selected ? '*' : ''}`).slice(-4)));
    // f2 Şamaxı: its own values (terms Parsel / Blok)
    await pickFarm(p, 'Şamaxı Bağı'); await wait(p, 600);
    for (const l of await rows(p)) show('ROW f2', l);
  });

  await runPart('roles', part, async () => {
    for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az', 'sezonbaxis@shoomla.az']) {
      const p = await openCfg(browser, width, email);
      show(`== ${email} url`, p.url());
      show('callouts', await p.locator('main').evaluate((m) => [...m.querySelectorAll('div,p')].filter((d) => /Sahib yazır|yalnız baxış/.test(d.innerText) && d.children.length < 3).map((d) => `${d.innerText.trim()}`).slice(0, 2)));
      show('inputs / groups / buttons', [await p.locator('main input').count(), await p.locator('main [role="group"]').count(), await p.locator('main section button').count()]);
      for (const l of await rows(p)) show('ROW', l);
      if (email === 'muhasib@shoomla.az') {
        show('read text style', await p.locator('main section > div:not(:first-child)').first().evaluate((r) => { const e = r.lastElementChild.querySelector('p'); const c = getComputedStyle(e); return `${e.innerText}|${c.fontSize}/${c.fontWeight}|${c.color}`; }));
      }
      await p.context().close();
    }
    for (const email of ['aqronom@shoomla.az', 'operator@shoomla.az']) {
      const p = await openCfg(browser, width, email);
      show(`== ${email} url / heading`, [p.url(), await p.locator('main h1').first().innerText().catch(() => null), await p.locator('nav a[href^="/registry"]').count()]);
      await p.context().close();
    }
  });

  await runPart('scope', part, async () => {
    for (const [email, farmName] of [['teskilat@shoomla.az', 'Bütün bağlar'], ['sahib@shoomla.az', 'Bütün bağlar'], ['bos@shoomla.az', 'Bütün bağlar'], ['yeni@shoomla.az', null], ['sezon@shoomla.az', null]]) {
      const p = await openCfg(browser, width, email);
      if (farmName) { await pickFarm(p, farmName).catch((e) => show('pickFarm fail', String(e).slice(0, 120))); await wait(p, 600); }
      show(`== ${email} ${farmName ?? '(own)'} header farm`, await p.locator('header').innerText().then((t) => t.split('\n').filter((x) => /Bağ|bağlar/.test(x)).slice(0, 2)));
      show('callouts', await p.locator('main').evaluate((m) => [...m.querySelectorAll('div,p')].filter((d) => /Sahib yazır|yalnız baxış/.test(d.innerText) && d.children.length < 3).map((d) => d.innerText.trim()).slice(0, 2)));
      show('inputs / groups', [await p.locator('main input').count(), await p.locator('main [role="group"]').count()]);
      for (const l of await rows(p)) show('ROW', l);
      await p.context().close();
    }
  });
} finally {
  await browser.close();
}
