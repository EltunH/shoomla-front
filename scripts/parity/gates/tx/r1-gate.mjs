// Gate TX round 1 (checker): live checks of the Texnika group (TX1 .. TX8) on the mock app and the real backend app.
// Usage (repo root), one at a time, under 4 minutes each:
//   timeout 280 node scripts/parity/gates/tx/r1-gate.mjs mock-roles <width> [emails,comma,separated]
//   timeout 280 node scripts/parity/gates/tx/r1-gate.mjs mock-flows <width>
//   timeout 280 node scripts/parity/gates/tx/r1-gate.mjs backend          (ONE sahib login on 5180, in-app nav, no write)
// Outputs: redirect to scripts/parity/gates/tx/out/r1-<part>-<width>.txt. Mock flows open dialogs and close them with
// «İmtina» / «Bağla»: nothing is saved.
import { launch } from '../bg5/lock.mjs';

const part = process.argv[2] ?? 'mock-roles';
const WIDTH = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const settle = async (p, ms = 700) => {
  await p.waitForLoadState('networkidle').catch(() => {});
  await wait(p, ms);
};
async function step(tag, fn) {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0].slice(0, 300));
  }
}
const DIALOG = 'div[role="dialog"]';
const ROLES = ['sahib', 'menecer', 'muhasib', 'baxis', 'aqronom', 'operator', 'yeni', 'sezon', 'sezonbaxis', 'teskilat'];

async function openApp(browser, base, email, width) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const log = { writes: [], errors: [], bad: [], reads: [] };
  page.on('console', (m) => {
    if (m.type() === 'error' || /contract|zod/i.test(m.text())) log.errors.push(m.text().split('\n')[0].slice(0, 220));
  });
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    const m = r.request().method();
    if (r.status() >= 400) log.bad.push(`${r.status()} ${m} ${u.pathname}${u.search}`);
    if (m !== 'GET' && !u.pathname.endsWith('/preview'))
      log.writes.push(`${r.status()} ${m} ${u.pathname}`);
    else if (/machines|fuel|machine-types/.test(u.pathname)) log.reads.push(`${r.status()} ${m} ${u.pathname}${u.search}`);
  });
  await page.goto(`${base}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await settle(page, 900);
  return { context, page, log };
}
async function nav(p, label) {
  let link = p.locator('nav a:visible', { hasText: label }).first();
  if (!(await link.count())) {
    const menu = p.getByRole('button', { name: 'Menyunu aç' });
    if (await menu.count()) await menu.click();
    await wait(p, 400);
    link = p.locator('nav a:visible', { hasText: label }).first();
  }
  if (!(await link.count())) {
    await p.keyboard.press('Escape').catch(() => {});
    return false;
  }
  await link.click({ timeout: 8000 });
  await settle(p, 1200);
  return true;
}
async function farmSwitch(p, name) {
  await p.locator('button[aria-label^="Bağ seçimi"]').first().click();
  await wait(p, 400);
  const item = p.getByRole('menuitemradio', { name }).first();
  if (!(await item.count())) {
    await p.keyboard.press('Escape');
    return 'no such item';
  }
  await item.click({ timeout: 4000 });
  await settle(p, 900);
  return p.locator('button[aria-label^="Bağ seçimi"]').first().getAttribute('aria-label');
}
const toastTexts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-toast], [data-sonner-toast]')].map((t) => t.innerText.replace(/\n/g, ' ')));
const viewInfo = (p) =>
  p.evaluate(() => {
    const main = document.querySelector('main');
    const txt = (e) => (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ');
    return {
      url: location.pathname + location.search,
      banner: [...document.querySelectorAll('main *')].some((e) => (e.innerText || '').startsWith('Bu modulda rolunuz yalnız baxışdır') && e.children.length < 3),
      notice: [...document.querySelectorAll('main *')].filter((e) => /Bütün bağlar seçilib/.test(e.innerText || '') && e.children.length < 3).map((e) => e.innerText.slice(0, 120))[0] ?? null,
      chips: [...document.querySelectorAll('main [role="tab"]')].map(txt).slice(0, 3),
      buttons: [...new Set([...(main?.querySelectorAll('button') ?? [])].filter((b) => b.offsetParent && !b.hasAttribute('aria-expanded') && b.getAttribute('role') !== 'tab' && b.title !== 'Detala bax').map(txt))].slice(0, 14),
      rows: [...(main?.querySelectorAll('button[aria-expanded]') ?? [])].map((b) => b.innerText.split('\n')[0]),
      journal: [...(main?.querySelectorAll('[title="Detala bax"]') ?? [])].length,
      docW: document.documentElement.scrollWidth,
    };
  });
const cardButtons = (p) =>
  p.evaluate(() => {
    const region = document.querySelector('[id^="machine-card-"]');
    return region ? [...region.querySelectorAll('button')].filter((b) => b.offsetParent && b.getAttribute('role') !== 'tab' && !b.closest('[role="radiogroup"]')).map((b) => b.innerText.trim()) : null;
  });
async function closeDialogs(p) {
  for (let i = 0; i < 4; i++) {
    const d = p.locator(DIALOG);
    if (!(await d.count())) return;
    const cancel = d.last().getByRole('button', { name: /^(İmtina|Bağla|Ləğv et|Cancel|Close)$/ });
    if (await cancel.count()) await cancel.first().click().catch(() => {});
    else await p.keyboard.press('Escape');
    await wait(p, 400);
  }
}
const dlg = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('div[role="dialog"]')].at(-1);
    if (!d) return null;
    const r = d.getBoundingClientRect();
    const a = document.activeElement;
    const btns = [...d.querySelectorAll('button')].filter((b) => b.offsetParent);
    const last = btns.at(-1);
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      title: d.querySelector('h2')?.innerText ?? null,
      labels: [...d.querySelectorAll('label')].map((l) => l.innerText.trim().replace(/\s+/g, ' ')).filter(Boolean),
      lines: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 40),
      focus: a ? `${a.tagName}|${(a.getAttribute('aria-label') || a.innerText || a.value || a.placeholder || '').trim().slice(0, 30)}|${d.contains(a) ? 'in' : 'OUT'}` : null,
      main: last ? `${last.innerText.trim()}|disabled=${last.disabled || last.getAttribute('aria-disabled') === 'true'}` : null,
    };
  });
const active = (p) =>
  p.evaluate(() => {
    const a = document.activeElement;
    const d = [...document.querySelectorAll('div[role="dialog"]')].at(-1);
    return a ? `${a.tagName}|${(a.getAttribute('aria-label') || a.innerText || a.placeholder || a.value || '').trim().split('\n')[0].slice(0, 30)}|${d && d.contains(a) ? 'in' : 'OUT'}` : null;
  });
async function tabWalk(p, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    await p.keyboard.press('Tab');
    await wait(p, 120);
    out.push(await active(p));
  }
  return out;
}
const mainBtn = (p, name) => p.locator('main').getByRole('button', { name, exact: true }).first();

async function machinesAndFuel(p, tag) {
  await step(`${tag} machines`, async () => show(`${tag} machines`, await viewInfo(p)));
  await step(`${tag} card`, async () => {
    const row = p.locator('main button[aria-expanded]').first();
    if (!(await row.count())) return show(`${tag} card`, 'no row');
    await row.click();
    await settle(p, 900);
    show(`${tag} card buttons`, await cardButtons(p));
  });
  await step(`${tag} fuel`, async () => {
    await p.getByRole('tab', { name: 'Yanacaq' }).first().click();
    await settle(p, 1200);
    const info = await viewInfo(p);
    info.cardIcons = await p.locator('main article button').evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')));
    show(`${tag} fuel`, info);
  });
  await step(`${tag} back`, async () => {
    await p.getByRole('tab', { name: /Özügedən/ }).first().click();
    await settle(p, 600);
  });
}

const browser = await launch();
try {
  if (part === 'mock-roles') {
    const list = process.argv[4] ? process.argv[4].split(',') : ROLES;
    for (const who of list) {
      const email = `${who}@shoomla.az`;
      const { context, page: p, log } = await openApp(browser, 'http://localhost:5173', email, WIDTH);
      try {
        const has = await nav(p, 'Texnika');
        show(`${who} nav item`, has);
        if (!has) {
          await p.goto('http://localhost:5173/machinery');
          await settle(p, 1500);
          show(`${who} typed /machinery`, { url: await p.evaluate(() => location.pathname), toasts: await toastTexts(p) });
        } else {
          await machinesAndFuel(p, who);
          if (['sahib', 'teskilat', 'menecer', 'muhasib'].includes(who)) {
            const sw = await farmSwitch(p, /Bütün bağlar/);
            show(`${who} switch`, sw);
            if (sw && sw !== 'no such item') await machinesAndFuel(p, `${who} ALL`);
          }
        }
        show(`${who} writes`, log.writes.filter((w) => !/auth/.test(w)));
        show(`${who} machinery reads`, log.reads.slice(0, 12));
        show(`${who} bad`, log.bad);
        show(`${who} console`, log.errors.slice(0, 6));
      } finally {
        await context.close();
      }
    }
  }

  if (part === 'mock-flows') {
    const { context, page: p, log } = await openApp(browser, 'http://localhost:5173', 'sahib@shoomla.az', WIDTH);
    try {
      await nav(p, 'Texnika');
      await step('M card', async () => {
        await p.locator('main button[aria-expanded]').first().click();
        await settle(p, 900);
        show('M card text', (await p.locator('[id^="machine-card-"]').first().innerText()).split('\n').slice(0, 24));
      });
      await step('M service', async () => {
        await p.getByRole('button', { name: 'Baxım yaz' }).first().click();
        await settle(p, 600);
        const d = await dlg(p);
        const vals = await p.locator(`${DIALOG} input`).evaluateAll((l) => l.map((e) => `${e.type}=${e.value}`));
        show('M service', { ...d, vals });
        await closeDialogs(p);
      });
      await step('M delete', async () => {
        await p.getByRole('button', { name: 'Texnikanı sil' }).first().click();
        await settle(p, 600);
        show('M delete', await dlg(p));
        await p.keyboard.press('Escape');
        await wait(p, 300);
        show('M delete after Escape', !!(await p.locator(DIALOG).count()));
        await closeDialogs(p);
      });
      await step('M add Tab', async () => {
        await p.locator('main').getByRole('button', { name: /Özügedən əlavə et/ }).first().click();
        await settle(p, 600);
        show('M add', (await dlg(p))?.box);
        const drv = p.locator(DIALOG).getByPlaceholder(/sürücü axtar/);
        if (await drv.count()) {
          await drv.focus();
          await wait(p, 300);
          show('M add list on focus', await p.locator('[role="listbox"], [role="option"]').count());
          show('M add walk from Sürücü', await tabWalk(p, 3));
        } else show('M add driver', 'none');
        await closeDialogs(p);
      });
      await step('F tab', async () => {
        await p.getByRole('tab', { name: 'Yanacaq' }).first().click();
        await settle(p, 1200);
        const rows = p.locator('main [title="Detala bax"]');
        const texts = await rows.evaluateAll((l) => l.map((e) => e.innerText.replace(/\n/g, ' / ')));
        show('F rows', texts.slice(0, 20));
      });
      await step('F detail', async () => {
        await p.locator('main [title="Detala bax"]').first().click();
        await settle(p, 800);
        show('F detail', await dlg(p));
        await p.mouse.click(5, 5);
        await wait(p, 300);
        show('F detail after outside', !!(await p.locator(DIALOG).count()));
        await p.keyboard.press('Escape');
        await wait(p, 300);
        show('F detail after Escape', !!(await p.locator(DIALOG).count()));
        await closeDialogs(p);
      });
      await step('F issue', async () => {
        await mainBtn(p, 'Verilmə').click();
        await settle(p, 800);
        show('F issue', await dlg(p));
        const sel = p.locator(`${DIALOG} select`);
        show('F issue selects', await sel.evaluateAll((l) => l.map((s) => [...s.options].map((o) => o.text))));
        await p.locator(DIALOG).getByRole('radio', { name: /Kənar şəxs/ }).first().click();
        await wait(p, 400);
        const inp = p.locator(DIALOG).locator('input:visible').last();
        show('F issue kenar input', await inp.evaluate((e) => `${e.placeholder}|${e.type}`).catch(() => 'none'));
        if (await inp.count()) {
          await inp.fill('Gate Qonşu Yeni');
          await wait(p, 900);
          show('F issue kenar list', await p.locator('[role="option"]').evaluateAll((l) => l.map((e) => e.innerText.trim())));
          await p.keyboard.press('Escape');
          await wait(p, 300);
          show('F issue after list Escape', !!(await p.locator(DIALOG).count()));
        } else show('F issue kenar input', 'none');
        await closeDialogs(p);
      });
      await step('F count', async () => {
        await mainBtn(p, 'Sayım').click();
        await settle(p, 800);
        show('F count open', await dlg(p));
        const fact = p.locator(DIALOG).getByPlaceholder('ölçülən');
        for (const v of ['-1', '1', '']) {
          await fact.fill(v);
          await wait(p, 900);
          const d = await dlg(p);
          show(`F count fact ${v || 'empty'}`, { labels: d?.labels, lines: d?.lines.filter((l) => /Fərq|Mənfi|səbəb|Səbəb/i.test(l)), main: d?.main });
        }
        await closeDialogs(p);
      });
      await step('F return', async () => {
        const b = mainBtn(p, 'Qayıdış yaz');
        if (!(await b.count())) return show('F return', 'no debt row');
        await b.click();
        await settle(p, 800);
        const d = await dlg(p);
        show('F return', d);
        const l = p.locator(DIALOG).locator('input[inputmode="decimal"], input[type="number"]').last();
        const open = d?.lines.find((x) => /kənarda/.test(x));
        show('F return owed', open);
        await closeDialogs(p);
      });
      await step('F purchase', async () => {
        await mainBtn(p, 'Alış (mədaxil)').click();
        await settle(p, 800);
        show('F purchase', await dlg(p));
        await closeDialogs(p);
      });
      show('writes', log.writes.filter((w) => !/auth/.test(w)));
      show('bad', log.bad);
      show('console', log.errors.slice(0, 8));
    } finally {
      await context.close();
    }
  }

  if (part === 'regress') {
    // Other readers of the machine register: the Materiallar mirror (sahib, operator Q706) and «Xərc yaz» → expense drawer.
    for (const who of ['sahib', 'operator']) {
      const { context, page: p, log } = await openApp(browser, 'http://localhost:5173', `${who}@shoomla.az`, WIDTH);
      try {
        await step(`R ${who} mirror`, async () => {
          show(`R ${who} materials nav`, await nav(p, 'Materiallar'));
          for (const label of [/Özügedən — reyestrə keçid/, /Traktora qoşulan/]) {
            const tile = p.locator('main button', { hasText: label }).first();
            if (!(await tile.count())) {
              show(`R ${who} tile ${label}`, 'none');
              continue;
            }
            await tile.click();
            await settle(p, 1000);
            show(`R ${who} mirror ${label}`, (await p.locator('main').innerText()).split('\n').map((t) => t.trim()).filter(Boolean).slice(-12));
            await tile.click();
            await settle(p, 400);
          }
        });
        if (who === 'sahib') {
          await step('R xerc', async () => {
            await nav(p, 'Texnika');
            await p.locator('main button[aria-expanded]').first().click();
            await settle(p, 900);
            await p.getByRole('button', { name: 'Xərc yaz' }).first().click();
            await settle(p, 1500);
            const d = await dlg(p);
            show('R xerc', { url: await p.evaluate(() => location.pathname + location.search), title: d?.title });
            const sel = await p.locator(`${DIALOG} select`).evaluateAll((l) => l.map((s) => `${s.options[s.selectedIndex]?.text} [${[...s.options].map((o) => o.text).join(' / ')}]`));
            show('R xerc selects', sel);
            await closeDialogs(p);
          });
        }
        show(`R ${who} machinery reads`, log.reads.filter((r) => /machines/.test(r)));
        show(`R ${who} bad`, log.bad);
        show(`R ${who} console`, log.errors.filter((e) => !/401/.test(e)).slice(0, 5));
        show(`R ${who} writes`, log.writes.filter((w) => !/auth/.test(w)));
      } finally {
        await context.close();
      }
    }
  }

  if (part === 'term') {
    // The orchard's own level-2 term (owner Q132 b / Q128) on «Böyük Bağ» (parsel) against «Sezon Bağı», as sezon@.
    const { context, page: p, log } = await openApp(browser, 'http://localhost:5173', 'sezon@shoomla.az', WIDTH);
    try {
      for (const farm of [/Sezon Bağı/, /Böyük Bağ/]) {
        await step(`T ${farm}`, async () => {
          show(`T switch`, await farmSwitch(p, farm));
          await nav(p, 'Texnika');
          const row = p.locator('main button[aria-expanded]').first();
          if (await row.count()) {
            await row.click();
            await settle(p, 900);
            show(`T ${farm} history head`, (await p.locator('[id^="machine-card-"]').first().innerText()).split('\n').filter((l) => /KVARTAL|PARSEL|Kvartal|Parsel/i.test(l)).slice(0, 3));
          }
          await p.getByRole('tab', { name: 'Yanacaq' }).first().click();
          await settle(p, 1200);
          show(`T ${farm} journal`, await p.locator('main [title="Detala bax"]').evaluateAll((l) => l.map((e) => e.innerText.replace(/\n/g, ' / '))));
          const v = mainBtn(p, 'Verilmə');
          if (!(await v.count())) return show(`T ${farm} issue`, 'no button');
          await v.click();
          await settle(p, 800);
          show(`T ${farm} issue machine`, (await dlg(p))?.labels);
          await p.locator(DIALOG).getByRole('radio', { name: /Digər obyekt/ }).first().click();
          await wait(p, 400);
          show(`T ${farm} issue object`, (await dlg(p))?.labels);
          const kv = p.locator(DIALOG).getByPlaceholder(/axtar/).first();
          if (await kv.count()) {
            await kv.click();
            await wait(p, 500);
            show(`T ${farm} kvartal options`, (await p.locator('[role="option"]').evaluateAll((l) => l.map((e) => e.innerText.trim()))).slice(0, 4));
            await p.keyboard.press('Escape');
          }
          await closeDialogs(p);
        });
      }
      show('writes', log.writes.filter((w) => !/auth/.test(w)));
    } finally {
      await context.close();
    }
  }

  if (part === 'backend') {
    const { context, page: p, log } = await openApp(browser, 'http://localhost:5180', 'sahib@shoomla.az', 1280);
    try {
      show('B bad after login', log.bad.slice());
      for (const w of [1280, 390]) {
        if (w === 390) {
          await p.setViewportSize({ width: 390, height: 900 });
          await settle(p, 800);
        }
        await step(`B ${w} nav`, async () => show(`B ${w} nav`, await nav(p, 'Texnika')));
        await step(`B ${w} view`, async () => show(`B ${w} view`, await viewInfo(p)));
        await step(`B ${w} card`, async () => {
          const row = p.locator('main button[aria-expanded]').first();
          if (!(await row.count())) return show(`B ${w} card`, 'no row');
          if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click();
          await settle(p, 900);
          show(`B ${w} card buttons`, await cardButtons(p));
          for (const t of ['Xərclər', 'Dəyər', 'Baxım', 'İş tarixçəsi']) {
            await p.locator('[id^="machine-card-"]').getByRole('tab', { name: t, exact: true }).first().click();
            await settle(p, 700);
            show(`B ${w} card ${t}`, (await p.locator('[id^="machine-card-"]').first().innerText()).split('\n').slice(0, 40).join(' | '));
          }
        });
        await step(`B ${w} fuel`, async () => {
          await p.getByRole('tab', { name: 'Yanacaq' }).first().click();
          await settle(p, 1200);
          show(`B ${w} fuel`, await viewInfo(p));
          show(`B ${w} fuel text`, (await p.locator('main').innerText()).split('\n').slice(0, 40).join(' | '));
        });
        await step(`B ${w} detail`, async () => {
          const r = p.locator('main [title="Detala bax"]').first();
          if (!(await r.count())) return show(`B ${w} detail`, 'no row');
          await r.click();
          await settle(p, 900);
          show(`B ${w} detail`, await dlg(p));
          await closeDialogs(p);
        });
        for (const name of ['Verilmə', 'Sayım', 'Alış (mədaxil)', 'Qayıdış yaz']) {
          await step(`B ${w} ${name}`, async () => {
            const b = mainBtn(p, name);
            if (!(await b.count())) return show(`B ${w} ${name}`, 'none');
            await b.click();
            await settle(p, 900);
            const d = await dlg(p);
            show(`B ${w} ${name}`, { box: d?.box, title: d?.title, labels: d?.labels, focus: d?.focus, main: d?.main });
            await closeDialogs(p);
          });
        }
        await step(`B ${w} back`, async () => {
          await p.getByRole('tab', { name: /Özügedən/ }).first().click();
          await settle(p, 600);
        });
      }
      show('B writes', log.writes);
      show('B bad', log.bad);
      show('B console', log.errors);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
