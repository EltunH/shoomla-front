// Group BF step BF0: the Xəbərdarlıqlar (alerts) screen of the prototype, live, for the map
// `wiki/prototype/Alerts Logic.md` (P:2312-2359 markup, P:14652-14785 logic, P:16874-16879 bindings, P:226-229 bell).
// Reads: the bell and its count, the category chips, the head line, every row (icon, colours, title, sub, category,
// «Görüldü»), each chip's filter, the norma-altı period chips, «Görüldü» / «Geri qaytar» and the seen toggle, a row
// click per category, «Bütün bağlar», each role, 390 px. Writes stay in the throw-away browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/bf/bf0-alerts-proto.mjs [width]
import { chromium, LOGINS, openAs, show, wait, step, mainLines } from '../s3-au/au-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();

const bell = (p) =>
  p.evaluate(() => {
    const b = document.querySelector('header button[title="Xəbərdarlıqlar"]');
    if (!b || !b.offsetParent) return 'hidden or absent';
    const badge = [...b.querySelectorAll('span')].find((s) => s.offsetParent);
    const r = b.getBoundingClientRect();
    return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, badge: badge ? badge.innerText : null };
  });

const navItem = (p) =>
  p.evaluate(() => {
    const n = [...document.querySelectorAll('.agri-nav')].find((x) => x.innerText.trim().startsWith('Xəbərdarlıqlar'));
    return n ? (n.offsetParent ? 'shown' : 'in DOM, hidden') : 'absent';
  });

const screen = (p) =>
  p.evaluate(() => {
    const main = document.querySelector('main') ?? document.body;
    const chips = [...main.querySelectorAll('button')].filter((b) => /· \d+$/.test(b.innerText.trim())).map((b) => {
      const s = getComputedStyle(b);
      return `${b.innerText.trim()}|${s.borderColor}|${s.backgroundColor}|${s.color}`;
    });
    const period = [...main.querySelectorAll('button')].filter((b) => /^(Bu gün|Son 7 gün|Son 30 gün|Hamısı)$/.test(b.innerText.trim())).map((b) => `${b.innerText.trim()}|${getComputedStyle(b).borderColor}`);
    const seenToggle = [...main.querySelectorAll('button')].find((b) => /göstər$|Aktiv siqnallara qayıt/.test(b.innerText.trim()));
    const head = [...main.querySelectorAll('span')].find((s) => /aktiv siqnal$|«görüldü» siqnal$/.test(s.innerText.trim()));
    const empty = [...main.querySelectorAll('span')].find((s) => /Aktiv xəbərdarlıq yoxdur|Bu kategoriyada|Bu kateqoriyada/.test(s.innerText));
    const rows = [...main.querySelectorAll('div.agri-row')].map((r) => {
      const kids = r.children;
      const ic = kids[0];
      const icon = ic?.querySelector('[data-lucide], svg');
      const txt = kids[1]?.innerText.split('\n').map((t) => t.trim()).filter(Boolean) ?? [];
      const cat = kids[2]?.innerText.trim();
      const seen = kids[3]?.innerText.trim();
      return {
        icon: icon?.getAttribute('data-lucide') ?? icon?.getAttribute('class') ?? '?',
        bg: ic ? getComputedStyle(ic).backgroundColor : '',
        op: getComputedStyle(r).opacity,
        title: txt[0],
        sub: txt.slice(1).join(' / '),
        cat,
        seen,
      };
    });
    return { chips, period, seenToggle: seenToggle?.innerText.trim() ?? null, head: head?.innerText.trim() ?? null, empty: empty?.innerText.trim() ?? null, rows };
  });

const openAlerts = async (p) => {
  const b = p.locator('header button[title="Xəbərdarlıqlar"]');
  if (await b.isVisible()) { await b.click(); await wait(p, 900); return 'bell'; }
  return 'no bell';
};

const printScreen = (tag, s) => {
  show(`${tag} chips`, s.chips);
  show(`${tag} period`, s.period);
  show(`${tag} head`, s.head);
  show(`${tag} empty`, s.empty);
  show(`${tag} seenToggle`, s.seenToggle);
  show(`${tag} rows`, s.rows.length);
  s.rows.forEach((r, i) => show(`${tag} row ${i + 1}`, r));
};

const pickFarm = async (p, label) => {
  await p.locator('header button').nth(1).click(); await wait(p, 400);
  await p.locator('div.agri-row', { hasText: label }).first().click(); await wait(p, 900);
};

try {
  const p = await openAs(browser, width, LOGINS.sahib);
  show('S bell (Sahib, start farm)', await bell(p));
  show('S nav item', await navItem(p));
  show('S farm button', await p.locator('header button').nth(1).innerText().catch(() => ''));
  show('S open', await openAlerts(p));
  show('S page head', await mainLines(p, 3));
  const s0 = await screen(p);
  printScreen('S', s0);

  if (width >= 820) {
    await step('C category chips', async () => {
      for (const c of ['Maliyyə', 'Sahə', 'Torpaq', 'Anbar', 'Texnika', 'Göllər', 'Aqronom']) {
        const chip = p.locator('main button', { hasText: new RegExp(`^${c} · \\d+$`) });
        if (!(await chip.count())) { show(`C ${c}`, 'no chip'); continue; }
        await chip.first().click(); await wait(p, 500);
        const s = await screen(p);
        show(`C ${c}`, { head: s.head, empty: s.empty, period: s.period, rows: s.rows.map((r) => `${r.cat}: ${r.title}`) });
        await chip.first().click(); await wait(p, 400);
        show(`C ${c} second click`, { chips: (await screen(p)).chips.filter((x) => x.includes('#16a34a') || x.includes('22, 163, 74')) });
      }
    });

    await step('N norma-altı period', async () => {
      const chip = p.locator('main button', { hasText: /^Sahə · \d+$/ });
      await chip.first().click(); await wait(p, 400);
      for (const pc of ['Bu gün', 'Son 30 gün', 'Hamısı', 'Son 7 gün']) {
        const b = p.locator('main button', { hasText: new RegExp(`^${pc}$`) });
        if (!(await b.count())) { show(`N ${pc}`, 'no period chip'); continue; }
        await b.first().click(); await wait(p, 600);
        const s = await screen(p);
        show(`N ${pc}`, { chips: s.chips, rows: s.rows.filter((r) => /norma altı/.test(r.title ?? '')).map((r) => r.title) });
      }
      await chip.first().click(); await wait(p, 400);
    });

    await step('G Görüldü', async () => {
      const first = p.locator('main div.agri-row').first();
      const t = (await first.innerText()).split('\n')[0];
      await first.locator('button', { hasText: 'Görüldü' }).click(); await wait(p, 700);
      const s1 = await screen(p);
      show('G after Görüldü', { clicked: t, head: s1.head, seenToggle: s1.seenToggle, bell: await bell(p), stillListed: s1.rows.some((r) => r.title === t), main: await mainLines(p, 2) });
      const tog = p.locator('main button', { hasText: /göstər$/ });
      await tog.click(); await wait(p, 600);
      const s2 = await screen(p);
      show('G seen view', { head: s2.head, seenToggle: s2.seenToggle, chips: s2.chips, rows: s2.rows });
      await p.locator('main div.agri-row').first().locator('button', { hasText: 'Geri qaytar' }).click(); await wait(p, 700);
      const s3 = await screen(p);
      show('G after Geri qaytar', { head: s3.head, empty: s3.empty, seenToggle: s3.seenToggle, rows: s3.rows.length, bell: await bell(p) });
      const back = p.locator('main button', { hasText: /Aktiv siqnallara qayıt/ });
      if (await back.count()) { await back.click(); await wait(p, 500); }
      const s4 = await screen(p);
      show('G back to active', { head: s4.head, seenToggle: s4.seenToggle, rows: s4.rows.length });
    });

    await step('K row click per category', async () => {
      const done = new Set();
      for (let i = 0; i < s0.rows.length; i++) {
        const r = s0.rows[i];
        const key = `${r.cat}|${r.icon}`;
        if (done.has(key)) continue;
        done.add(key);
        await openAlerts(p);
        const row = p.locator('main div.agri-row').filter({ hasText: r.title }).first();
        if (!(await row.count())) { show(`K ${key}`, 'row not found'); continue; }
        await row.click(); await wait(p, 1000);
        const dlg = await p.evaluate(() => { const ov = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'fixed' && d.getBoundingClientRect().width > 300 && /rgba\(15, 23, 42/.test(getComputedStyle(d).backgroundColor)).at(-1); return ov ? ov.innerText.split('\n').filter(Boolean).slice(0, 3) : null; });
        show(`K ${key} «${r.title}»`, { main: await mainLines(p, 3), dialog: dlg });
        if (dlg) { await p.keyboard.press('Escape'); await wait(p, 300); const x = p.locator('button:visible', { hasText: /^(Bağla|İmtina|Ləğv et)$/ }).last(); if (await x.count()) { await x.click(); await wait(p, 300); } }
      }
    });

    await step('A Bütün bağlar', async () => {
      await pickFarm(p, 'Bütün bağlar');
      await openAlerts(p);
      show('A bell', await bell(p));
      printScreen('A', await screen(p));
    });
  }
  await p.context().close();

  for (const [who, email] of [['Operator kamran', LOGINS.operator], ['qa-aqronom', LOGINS.qaAqronom], ['Mühasib test', LOGINS.muhasib], ['qa-baxis', LOGINS.qaBaxis], ['qa-muhasib', LOGINS.qaMuhasib]]) {
    await step(`R ${who}`, async () => {
      const q = await openAs(browser, width, email);
      show(`R ${who} bell`, await bell(q));
      show(`R ${who} nav`, await navItem(q));
      const nav = q.locator('.agri-nav', { hasText: 'Xəbərdarlıqlar' });
      if (await nav.count() && await nav.first().isVisible()) {
        await nav.first().click(); await wait(q, 900);
        const s = await screen(q);
        show(`R ${who} screen`, { head: s.head, empty: s.empty, chips: s.chips, cats: [...new Set(s.rows.map((r) => r.cat))], rows: s.rows.length });
      }
      await q.context().close();
    });
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
