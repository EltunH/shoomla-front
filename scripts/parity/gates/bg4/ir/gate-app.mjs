// BG4 gate, irrigation (irrigation-ir.md + FX2-22 / FX2-23): the app checks the builder's ir*-app scripts do not make.
// Measurements (computed styles, boxes), the request count of a double click on every request button, Escape / outside
// click on every dialog (the restore confirm too), the cursor on hover, every role on every tab, «Bütün bağlar»
// (teskilat@, bos@), «Bu sezon su» on the land detail and its refresh after a log write. MSW mock, writes stay in the page.
// Usage: node scripts/parity/gates/bg4/ir/gate-app.mjs [width] > scripts/parity/gates/bg4/ir/out/gate-app-<width>.txt
import { chromium, openApp, APP_URL } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 400) => p.waitForTimeout(ms);
const failures = [];
const consoleErrors = [];
const writes = [];

function watch(page, who) {
  page.on('request', (r) => {
    if (r.url().includes('/v1/') && r.method() !== 'GET') writes.push(`${r.method()} ${new URL(r.url()).pathname}`);
  });
  page.on('response', (r) => {
    if (r.url().includes('/v1/') && r.status() >= 400) failures.push(`${who} ${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(`${who} ${m.text().slice(0, 160)}`);
  });
}
async function pickFarm(page, farm) {
  await page.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await page.getByRole('menuitemradio', { name: new RegExp(`^${farm}`) }).click();
  await wait(page, 600);
}
async function as(email, farm = 'Quba Bağı') {
  const page = await openApp(browser, '/', width, 900, email);
  watch(page, email);
  if (farm) {
    try { await pickFarm(page, farm); } catch { show(`${email} farm pick failed`, farm); await page.keyboard.press('Escape'); }
  }
  await page.goto(`${APP_URL}/irrigation`);
  await page.getByRole('tab', { name: 'Jurnal' }).waitFor({ timeout: 10000 }).catch(() => {});
  return page;
}
const lines = (p) => p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean));
const overflow = (p) => p.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth }));
const dialogs = (p) => p.evaluate(() => [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].map((d) => ({ w: Math.round(d.getBoundingClientRect().width), title: d.innerText.split('\n')[0] })));
const mainButtons = (p) => p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim()).filter(Boolean));
const box = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), fs: s.fontSize, fw: s.fontWeight, color: s.color, bg: s.backgroundColor, border: s.borderTopWidth + ' ' + s.borderTopColor, radius: s.borderTopLeftRadius, cursor: s.cursor }; });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast]')].map((t) => t.innerText.trim()));
async function count(p, action) { const before = writes.length; await action(); await wait(p, 1200); return writes.slice(before); }
async function escapeAndOutside(p, tag) {
  await p.keyboard.press('Escape'); await wait(p, 300);
  const afterEsc = (await dialogs(p)).length;
  await p.mouse.click(3, 3); await wait(p, 300);
  show(`${tag} open after Escape / outside click`, [afterEsc, (await dialogs(p)).length]);
}
const today = () => { const d = new Date(); const pad = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

try {
  // ---------- 1. Sahib, Quba: measurements and the edge set ----------
  const p = await as('sahib@shoomla.az');
  show('tabs', await p.getByRole('tab').evaluateAll((els) => els.map((e) => { const s = getComputedStyle(e); return [e.innerText, s.fontSize, s.fontWeight, s.color, s.borderBottomWidth + ' ' + s.borderBottomColor, Math.round(e.getBoundingClientRect().height), s.cursor]; })));
  show('Yeni qrafik button', await box(p.getByRole('button', { name: 'Yeni qrafik' })));
  show('search box', await box(p.locator('main').getByPlaceholder(/^Axtar: /)));
  show('product select', await box(p.locator('main').getByRole('combobox', { name: 'Bağ' })));
  show('segment Aktiv', await box(p.getByRole('button', { name: /^Aktiv \(/ })));
  show('qrafik lines', (await lines(p)).slice(0, 40));
  show('plan row buttons', await p.locator('main li button').evaluateAll((els) => els.map((e) => { const s = getComputedStyle(e); return [e.innerText.trim(), Math.round(e.getBoundingClientRect().height), s.fontSize, s.cursor, e.title]; })));
  show('overflow qrafik', await overflow(p));

  // Plan form: double click on a valid save.
  await p.getByRole('button', { name: 'Yeni qrafik' }).click(); await wait(p);
  const form = p.getByRole('region', { name: 'Yeni suvarma qrafiki' });
  show('plan form box', await box(form));
  show('plan form fields', await form.locator('input,select').evaluateAll((els) => els.map((e) => [e.type || e.tagName, e.placeholder ?? '', e.value, Math.round(e.getBoundingClientRect().height)])));
  await form.locator('select').selectOption({ index: 1 });
  await form.getByRole('textbox', { name: /Neçə saat/ }).fill('2');
  show('plan double click writes', await count(p, () => form.getByRole('button', { name: 'Qrafiki yarat' }).dblclick()));
  show('plan toasts', await toasts(p));
  // «Hamısı»: every row and its buttons.
  await p.getByRole('button', { name: 'Hamısı' }).click(); await wait(p, 900);
  show('qrafik hamisi', (await lines(p)).slice(0, 80));
  // End dialog: Escape / outside, blocked reasons, double click.
  await p.locator('main li').getByRole('button', { name: 'Sonlandır' }).first().click(); await wait(p);
  show('end dialog', await dialogs(p));
  await escapeAndOutside(p, 'end dialog');
  const d = p.getByRole('dialog').or(p.getByRole('alertdialog')).first();
  for (const reason of ['', '  ab  ', 'abc']) {
    await d.getByRole('textbox').fill(reason); await wait(p, 150);
    show(`end «${reason}» confirm disabled`, await d.getByRole('button', { name: 'Sonlandır' }).isDisabled());
  }
  show('end confirm box', await box(d.getByRole('button', { name: 'Sonlandır' })));
  show('end double click writes', await count(p, () => d.getByRole('button', { name: 'Sonlandır' }).dblclick()));
  show('end toasts', await toasts(p));
  // Delete dialog of a finished schedule.
  await p.locator('main li').getByRole('button', { name: 'Sil' }).first().click(); await wait(p);
  show('delete dialog', await dialogs(p));
  await escapeAndOutside(p, 'delete dialog');
  show('delete double click writes', await count(p, () => p.getByRole('dialog').or(p.getByRole('alertdialog')).first().getByRole('button', { name: 'Sil' }).dblclick()));

  // Jurnal: the log dialog and the cancel dialog.
  await p.getByRole('tab', { name: 'Jurnal' }).click(); await wait(p, 900);
  show('jurnal lines', (await lines(p)).slice(0, 30));
  show('journal cancel button', await box(p.locator('main li').getByRole('button', { name: 'Ləğv' }).first()));
  show('journal row height', await p.locator('main li').first().evaluate((e) => Math.round(e.getBoundingClientRect().height)));
  await p.getByRole('button', { name: 'Suvarma yaz' }).click(); await wait(p);
  show('log dialog', await dialogs(p));
  const ld = p.getByRole('dialog');
  await escapeAndOutside(p, 'log dialog');
  await ld.getByRole('combobox', { name: /Kvartal/ }).selectOption('f1k2');
  for (const hours of [' ', '-3', '24', '24,001', '0,0001']) {
    await ld.getByRole('textbox', { name: /Neçə saat/ }).fill(hours); await wait(p, 150);
    const ready = await ld.getByRole('button', { name: 'Yadda saxla' }).getAttribute('data-ready');
    if (ready === 'false') { await ld.getByRole('button', { name: 'Yadda saxla' }).click(); await wait(p, 250); }
    show(`log hours «${hours}»`, { ready, alert: await ld.getByRole('alert').allInnerTexts() });
  }
  await ld.getByRole('textbox', { name: /Neçə saat/ }).fill('1,5');
  show('log save box', await box(ld.getByRole('button', { name: 'Yadda saxla' })));
  show('log double click writes', await count(p, () => ld.getByRole('button', { name: 'Yadda saxla' }).dblclick()));
  show('log toasts', await toasts(p));
  await p.locator('main li').getByRole('button', { name: 'Ləğv' }).first().click(); await wait(p);
  const cd = p.getByRole('dialog').or(p.getByRole('alertdialog')).first();
  await cd.getByRole('textbox').fill('  ab '); await wait(p, 150);
  show('cancel «  ab » disabled', await cd.getByRole('button', { name: 'Ləğv et' }).isDisabled());
  await cd.getByRole('textbox').fill('sınaq');
  show('cancel double click writes', await count(p, () => cd.getByRole('button', { name: 'Ləğv et' }).dblclick()));
  // Filters shared by the tabs: a kvartal filter set on Jurnal, then Qrafik.
  await p.locator('main').getByRole('combobox', { name: 'Kvartal' }).selectOption('f1k3'); await wait(p, 700);
  show('jurnal kvartal filter', (await lines(p)).slice(0, 14));
  await p.getByRole('tab', { name: 'Suvarma qrafiki' }).click(); await wait(p, 800);
  show('qrafik after a Jurnal kvartal filter', { clear: (await mainButtons(p)).includes('Təmizlə'), lines: (await lines(p)).slice(0, 14) });
  await p.getByRole('tab', { name: 'Jurnal' }).click(); await wait(p, 600);
  await p.getByRole('button', { name: 'Təmizlə' }).click(); await wait(p, 600);

  // Göllər: cards, the lake dialog, remove / archive, restore.
  await p.getByRole('tab', { name: 'Göllər' }).click(); await wait(p, 1000);
  show('goller lines', (await lines(p)).slice(0, 50));
  show('cards', await p.locator('main ul li').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().width))));
  show('status chips', await p.locator('main ul li > div:first-child > span').evaluateAll((els) => els.map((e) => { const s = getComputedStyle(e); return [e.innerText, s.color, s.backgroundColor, s.fontSize]; })));
  await p.getByRole('button', { name: 'Yeni göl' }).click(); await wait(p);
  show('lake dialog', await dialogs(p));
  await escapeAndOutside(p, 'lake dialog');
  const lkd = p.getByRole('dialog');
  show('lake chip box', await box(lkd.getByRole('button', { name: 'Aktiv' })));
  await lkd.getByRole('textbox', { name: /^Ad/ }).fill('A'); await wait(p, 150);
  show('lake save «A»', await box(lkd.getByRole('button', { name: 'Yadda saxla' })));
  show('lake «A» click writes', await count(p, () => lkd.getByRole('button', { name: 'Yadda saxla' }).click()));
  await lkd.getByRole('textbox', { name: /^Ad/ }).fill('Gate Göl');
  await lkd.getByRole('button', { name: 'Ölçülərdən hesabla' }).click();
  await lkd.getByRole('textbox', { name: 'en, m' }).fill('10'); await wait(p, 150);
  show('lake one dim: warning', (await lkd.innerText()).includes('Həcm məlumat üçündür'));
  show('lake double click writes', await count(p, () => lkd.getByRole('button', { name: 'Yadda saxla' }).dblclick()));
  show('lake toasts', await toasts(p));
  show('goller after new', (await lines(p)).filter((t) => /Gate Göl|yazılmayıb/.test(t)));
  // «Göl №2» (served by two kvartals): «Sil / Arxiv» → 422 → archive choice.
  await p.locator('main ul li', { hasText: 'Göl №2' }).getByRole('button', { name: 'Redaktə' }).click(); await wait(p);
  show('edit dialog values', await p.getByRole('dialog').locator('input').evaluateAll((els) => els.map((e) => [e.getAttribute('aria-label') ?? e.placeholder, e.value])));
  await p.getByRole('dialog').getByRole('button', { name: 'Sil / Arxiv' }).click(); await wait(p);
  show('remove dialogs', await dialogs(p));
  await escapeAndOutside(p, 'remove dialog');
  const rm = p.getByRole('alertdialog').or(p.getByRole('dialog').filter({ hasText: 'Gölü sil' })).last();
  show('remove double click writes', await count(p, () => rm.getByRole('button', { name: 'Sil' }).dblclick()));
  show('remove after 422', await dialogs(p));
  show('remove body', await p.getByRole('alertdialog').or(p.getByRole('dialog').filter({ hasText: 'Gölü arxivə' })).last().innerText().catch(() => 'n/a'));
  const ar = p.getByRole('alertdialog').or(p.getByRole('dialog').filter({ hasText: 'Gölü arxivə' })).last();
  await ar.getByRole('textbox').fill('sınaq');
  show('archive double click writes', await count(p, () => ar.getByRole('button', { name: 'Arxivə göndər' }).dblclick()));
  show('archive toasts', await toasts(p));
  await p.getByRole('button', { name: /Arxiv göllər/ }).click(); await wait(p);
  show('archive list', (await lines(p)).filter((t) => /Arxiv|arxiv:|Geri qaytar|Göl №2/.test(t)));
  await p.getByRole('button', { name: 'Geri qaytar' }).first().click(); await wait(p);
  show('restore dialog', await dialogs(p));
  await escapeAndOutside(p, 'restore dialog');
  if ((await dialogs(p)).length === 0) { await p.getByRole('button', { name: 'Geri qaytar' }).first().click(); await wait(p); }
  show('restore double click writes', await count(p, () => p.getByRole('alertdialog').or(p.getByRole('dialog')).last().getByRole('button', { name: 'Geri qaytar' }).dblclick()));
  show('overflow goller', await overflow(p));
  await p.context().close();

  // ---------- 2. Roles on every tab ----------
  for (const email of ['sahib', 'menecer', 'operator', 'aqronom', 'baxis', 'muhasib'].map((r) => `${r}@shoomla.az`)) {
    const q = await as(email);
    const nav = await q.evaluate(() => [...document.querySelectorAll('nav a, aside a')].some((a) => a.innerText.trim() === 'Suvarma & Göllər'));
    const path = new URL(q.url()).pathname;
    const out = { nav, path };
    if (path === '/irrigation') {
      out.banner = (await lines(q)).some((t) => /yalnız baxışdır/.test(t));
      for (const tab of ['Suvarma qrafiki', 'Jurnal', 'Göllər']) {
        await q.getByRole('tab', { name: tab }).click(); await wait(q, 900);
        if (tab === 'Suvarma qrafiki') { await q.getByRole('button', { name: 'Hamısı' }).click(); await wait(q, 700); }
        if (tab === 'Göllər') { const t = q.getByRole('button', { name: /Arxiv göllər/ }); if (await t.count()) { await t.click(); await wait(q); } }
        out[tab] = [...new Set((await mainButtons(q)).filter((b) => !/^(Suvarma qrafiki|Jurnal|Göllər|Aktiv|Bitmiş|Hamısı|Təmizlə)/.test(b)))];
      }
    }
    show(`role ${email}`, out);
    await q.context().close();
  }

  // ---------- 3. «Bütün bağlar» (teskilat@, bos@) ----------
  for (const email of ['teskilat@shoomla.az', 'bos@shoomla.az']) {
    const q = await as(email, 'Bütün bağlar');
    for (const tab of ['Suvarma qrafiki', 'Jurnal', 'Göllər']) {
      await q.getByRole('tab', { name: tab }).click(); await wait(q, 1000);
      show(`${email} ${tab}`, { lines: (await lines(q)).slice(0, 30), buttons: (await mainButtons(q)).filter((b) => /Yeni|Suvarma yaz|Ləğv|Redaktə|Sonlandır|Suvarıldı|Sil|Təkrarla|Geri qaytar/.test(b)) });
    }
    show(`${email} overflow`, await overflow(q));
    await q.context().close();
  }

  // ---------- 4. «Bu sezon su» (FX2-22 / FX2-23) ----------
  const w = await openApp(browser, '/', width, 900, 'sahib@shoomla.az');
  watch(w, 'season');
  await pickFarm(w, 'Quba Bağı');
  const cell = async () => w.evaluate(() => { const l = [...document.querySelectorAll('main *')].find((e) => e.childElementCount === 0 && e.textContent.trim() === 'Bu sezon su'); if (!l) return null; const v = l.parentElement.querySelector('a') ?? l.nextElementSibling; return { text: v?.innerText.replace(/\n/g, ' | '), href: v?.getAttribute?.('href') ?? null, color: v ? getComputedStyle(v.querySelector('span') ?? v).color : null, title: v?.title ?? null }; });
  const go = (path) => w.evaluate((to) => { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')); }, path);
  for (const id of ['f1k1', 'f1k2', 'f1k3', 'f1k4']) { await go(`/orchards/${id}`); await wait(w, 1500); show(`season ${id}`, await cell()); }
  await go('/orchards/f1k3'); await wait(w, 1200);
  await w.locator('main a', { hasText: /saat/ }).first().click().catch(() => {}); await wait(w, 1200);
  show('season click lands', { url: w.url().replace(APP_URL, ''), tab: await w.getByRole('tab', { selected: true }).innerText().catch(() => null) });
  if (!(await w.getByRole('button', { name: 'Suvarma yaz' }).count())) { await w.getByRole('tab', { name: 'Jurnal' }).click(); await wait(w, 700); }
  await w.getByRole('button', { name: 'Suvarma yaz' }).click(); await wait(w);
  await w.getByRole('dialog').getByRole('combobox', { name: /Kvartal/ }).selectOption('f1k3');
  await w.getByRole('dialog').getByLabel(/Tarix/).fill(today());
  await w.getByRole('dialog').getByRole('textbox', { name: /Neçə saat/ }).fill('3');
  await w.getByRole('dialog').getByRole('button', { name: 'Yadda saxla' }).click(); await wait(w, 1200);
  await go('/orchards/f1k3'); await wait(w, 1500);
  show('season f1k3 after a 3 h log', await cell());
} finally {
  show('/v1 >= 400', failures);
  show('console errors', consoleErrors);
  await browser.close();
}
