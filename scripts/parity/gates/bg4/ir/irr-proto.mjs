// S4 irrigation map: live run of «Suvarma & Göllər» in the prototype with the owner's data (map:
// wiki/prototype/Irrigation Logic.md). Each run uses fresh browser contexts seeded from SHOOMLA_OWNER_DATA, so the
// writes below (a schedule, a log, a lake) stay in the throw-away context and never reach the owner's data file.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s4-irr/irr-proto.mjs [width] > scripts/parity/s4-irr/out/irr-proto-<width>.txt
// Needs the prototype served: python -I -m http.server 8090 --bind 127.0.0.1 --directory sources
import { readFileSync } from 'node:fs';
import { chromium, PROTO_URL } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));

async function protoAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((s) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
  const p = await context.newPage();
  await p.goto(PROTO_URL);
  if (email) { await p.locator('input').first().fill(email); await p.locator('input[type=password]').fill('demo1234'); }
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  return p;
}
const wait = (p, ms = 350) => p.waitForTimeout(ms);
const lines = (p) => p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean));
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('span')].filter((s) => s.style.wordBreak === 'break-word').map((s) => s.innerText));
// Open dialogs: fixed overlays with a visible card.
const dialogs = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.style.position === 'fixed' && d.getBoundingClientRect().width > 0 && d.innerText.trim() && /rgba\(15, 23, 42/.test(d.style.background)).map((d) => ({ z: d.style.zIndex, w: Math.round(d.firstElementChild.getBoundingClientRect().width), text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean) })));
const overflow = (p) => p.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth }));
const btn = (p, re) => p.locator('main button', { hasText: re });
async function goIrr(p) {
  const nav = p.locator('.agri-nav', { hasText: 'Suvarma & Göllər' }).first();
  if (!(await nav.isVisible())) { await p.locator('header button').first().click(); await wait(p, 500); }
  await nav.click(); await wait(p, 700); }
async function tab(p, name) { await p.locator('main button', { hasText: new RegExp(`^${name}$`) }).first().click(); await wait(p, 500); }
// The new-schedule panel and the log dialog are the only places with these labels.
const panel = (p) => p.locator('main div', { hasText: /^Yeni suvarma qrafiki$/ }).last().locator('xpath=..');
async function pickFarm(p, label) {
  const open = () => p.evaluate(() => [...document.querySelectorAll('header .agri-row')].some((r) => r.getBoundingClientRect().width > 0));
  if (!(await open())) { await p.locator('header button').nth(1).click(); await wait(p); }
  const ok = await p.evaluate((l) => { const r = [...document.querySelectorAll('header .agri-row')].find((x) => x.innerText.trim().split(/\s*\n\s*/)[0] === l); if (r) r.click(); return !!r; }, label);
  await wait(p, 700); return ok; }

try {
  // ---------- 1. Sahib: head, tabs, Qrafik with owner data ----------
  const p = await protoAs('');
  await goIrr(p);
  show('head+qrafik', (await lines(p)).slice(0, 60));
  show('tab styles', await p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => /^(Suvarma qrafiki|Jurnal|Göllər)$/.test(b.innerText.trim())).map((b) => [b.innerText.trim(), b.style.fontWeight, b.style.borderBottom, Math.round(b.getBoundingClientRect().height)])));
  show('overflow qrafik', await overflow(p));
  // Segments.
  for (const seg of [/^Bitmiş/, /^Hamısı$/, /^Aktiv/]) { await btn(p, seg).first().click(); await wait(p); show(`seg ${seg}`, (await lines(p)).slice(5, 40)); }
  // Search no-match.
  await p.locator('main input[placeholder^="Axtar"]').first().fill('zzzz'); await wait(p);
  show('qrafik search zzzz', (await lines(p)).filter((t) => /süzgəc|Təmizlə|qrafik/i.test(t)));
  await btn(p, /^Təmizlə$/).first().click(); await wait(p);
  // New schedule: validation ladder.
  await btn(p, /^Yeni qrafik$/).click(); await wait(p);
  const pn = panel(p);
  await pn.locator('button', { hasText: /^Qrafiki yarat$/ }).click(); await wait(p);
  show('plan err empty', (await lines(p)).filter((t) => /seçin|olmalıdır|yazılmalıdır|ola bilməz/.test(t)));
  const kvOpts = await pn.locator('select').first().locator('option').allInnerTexts();
  show('plan kv options (first 8)', kvOpts.slice(0, 8));
  await pn.locator('select').first().selectOption({ index: 1 }); await wait(p);
  const kvName = kvOpts[1];
  const inputs = pn.locator('input');
  await inputs.nth(0).fill('0'); await wait(p);
  await pn.locator('button', { hasText: /^Qrafiki yarat$/ }).click(); await wait(p);
  show('plan err every 0', (await lines(p)).filter((t) => /seçin|olmalıdır|yazılmalıdır|ola bilməz/.test(t)));
  await inputs.nth(0).fill('1'); await inputs.nth(1).fill(''); await wait(p);
  show('plan err hours empty', (await lines(p)).filter((t) => /seçin|olmalıdır|yazılmalıdır|ola bilməz/.test(t)));
  await inputs.nth(1).fill('2,5'); await inputs.nth(3).fill('2026-11-01'); await wait(p);
  show('plan err end<start', (await lines(p)).filter((t) => /seçin|olmalıdır|yazılmalıdır|ola bilməz|Suvarma günləri/.test(t)));
  await inputs.nth(3).fill('2026-12-02'); await wait(p);
  show('plan preview end 2 days', (await lines(p)).filter((t) => /Suvarma günləri/.test(t)));
  await inputs.nth(3).fill(''); await wait(p);
  show('plan preview open', (await lines(p)).filter((t) => /Suvarma günləri/.test(t)));
  show('plan save style', await pn.locator('button', { hasText: /^Qrafiki yarat$/ }).evaluate((b) => b.style.background));
  await pn.locator('button', { hasText: /^Qrafiki yarat$/ }).click(); await wait(p, 600);
  show('plan saved toasts', await toasts(p));
  const after = await lines(p);
  show('qrafik after create', after.slice(0, 40));
  // «Suvarıldı» on the new due schedule.
  await btn(p, /^Suvarıldı$/).first().click(); await wait(p);
  show('log dialog from plan', await dialogs(p));
  await p.locator('div[style*="z-index: 80"] button', { hasText: /^Yadda saxla$/ }).click(); await wait(p, 600);
  show('log saved toasts', await toasts(p));
  show('qrafik after log', (await lines(p)).slice(0, 40));
  // End dialog: reason gate, Escape, outside click.
  await btn(p, /^Sonlandır$/).first().click(); await wait(p);
  show('end dialog', await dialogs(p));
  await p.keyboard.press('Escape'); await wait(p);
  show('end dialog after Escape', (await dialogs(p)).length);
  await p.mouse.click(5, 5); await wait(p);
  show('end dialog after outside click', (await dialogs(p)).length);
  const endIn = p.locator('div[style*="z-index: 80"] input');
  await endIn.fill('ab'); await wait(p);
  show('end btn ab', await p.locator('div[style*="z-index: 80"] button', { hasText: /^Sonlandır$/ }).evaluate((b) => b.style.background));
  await p.locator('div[style*="z-index: 80"] button', { hasText: /^Sonlandır$/ }).click(); await wait(p);
  show('end ab still open', (await dialogs(p)).length);
  await endIn.fill('  sınaq  '); await wait(p);
  await p.locator('div[style*="z-index: 80"] button', { hasText: /^Sonlandır$/ }).click(); await wait(p, 600);
  show('end toasts', await toasts(p));
  await btn(p, /^Bitmiş/).first().click(); await wait(p);
  show('bitmis after end', (await lines(p)).slice(5, 45));
  // Repeat prefill, then close; delete dialog.
  await btn(p, /^Təkrarla$/).first().click(); await wait(p);
  show('repeat panel values', await panel(p).evaluate((d) => [...d.querySelectorAll('select,input')].map((i) => i.value)));
  await panel(p).locator('button', { hasText: /^Ləğv et$/ }).click(); await wait(p);
  await btn(p, /^Sil$/).first().click(); await wait(p);
  show('delete dialog', await dialogs(p));
  await p.locator('div[style*="z-index: 80"] button', { hasText: /^Sil$/ }).click(); await wait(p, 600);
  show('delete toasts', await toasts(p));
  // ---------- 2. Jurnal ----------
  await tab(p, 'Jurnal');
  show('jurnal', (await lines(p)).slice(0, 60));
  show('overflow jurnal', await overflow(p));
  await btn(p, /^Suvarma yaz$/).click(); await wait(p);
  show('log dialog free', await dialogs(p));
  const dlg = p.locator('div[style*="z-index: 80"]');
  await dlg.locator('button', { hasText: /^Yadda saxla$/ }).click(); await wait(p);
  show('log err empty', (await dialogs(p))[0]?.text.filter((t) => /seçin|yazılmalıdır|yazılmır|yazın/.test(t)));
  await dlg.locator('select').first().selectOption({ label: kvName }); await wait(p);
  show('log dup warning', (await dialogs(p))[0]?.text.filter((t) => /artıq yazılıb/.test(t)));
  show('log lake options', await dlg.locator('select').nth(1).locator('option').allInnerTexts());
  show('log resp options', await dlg.locator('select').nth(2).locator('option').allInnerTexts());
  await dlg.locator('input[type=date]').fill('2026-12-05'); await wait(p);
  await dlg.locator('button', { hasText: /^Yadda saxla$/ }).click(); await wait(p);
  show('log err future', (await dialogs(p))[0]?.text.filter((t) => /seçin|yazılmalıdır|yazılmır|yazın/.test(t)));
  await dlg.locator('button', { hasText: /^Bağla$/ }).click(); await wait(p);
  // Cancel a module log.
  await btn(p, /^Ləğv$/).first().click(); await wait(p);
  show('cancel dialog', await dialogs(p));
  await p.locator('div[style*="z-index: 80"] input').fill('səhv yazılıb'); await wait(p);
  await p.locator('div[style*="z-index: 80"] button', { hasText: /^Ləğv et$/ }).click(); await wait(p, 600);
  show('cancel toasts', await toasts(p));
  show('jurnal after cancel', (await lines(p)).slice(0, 20));
  await p.locator('main input[placeholder^="Axtar"]').first().fill('QA-S'); await wait(p);
  show('jurnal filtered QA-S', (await lines(p)).slice(0, 25));
  await p.locator('main input[placeholder^="Axtar"]').first().fill('zzzz'); await wait(p);
  show('jurnal no match', (await lines(p)).filter((t) => /Süzgəc/.test(t)));
  await btn(p, /^Təmizlə$/).first().click(); await wait(p);
  // ---------- 3. Göllər ----------
  await tab(p, 'Göllər');
  show('goller', (await lines(p)).slice(0, 70));
  show('goller has move buttons', (await lines(p)).filter((t) => /Doldurma|Səviyyə|Bütün qeydlər|Son ölçü/.test(t)));
  show('overflow goller', await overflow(p));
  await btn(p, /^Yeni göl$/).click(); await wait(p);
  show('lake new dialog', await dialogs(p));
  const lk = p.locator('.agri-modal-card');
  show('lake save style empty', await lk.locator('button', { hasText: /^Yadda saxla$/ }).evaluate((b) => [b.style.background, b.style.cursor]));
  await lk.locator('input').first().fill('qa-göl'); await wait(p);
  show('lake dup', (await dialogs(p))[0]?.text.filter((t) => /artıq var/.test(t)));
  await lk.locator('input').first().fill('Map-Göl'); await wait(p);
  show('lake vol warn', (await dialogs(p))[0]?.text.filter((t) => /istəyə bağlı/.test(t)));
  await lk.locator('button', { hasText: /^Ölçülərdən hesabla$/ }).click(); await wait(p);
  const dims = lk.locator('input[placeholder$=", m"]');
  await dims.nth(0).fill('10'); await dims.nth(1).fill('20'); await dims.nth(2).fill('2,5'); await wait(p);
  show('lake dims calc', (await dialogs(p))[0]?.text.filter((t) => /m³/.test(t)));
  await lk.locator('button', { hasText: /^Yadda saxla$/ }).click(); await wait(p, 600);
  show('lake saved toasts', await toasts(p));
  show('goller after new', (await lines(p)).filter((t) => /Map-Göl|500 m³|10 × 20/.test(t)));
  // Edit an owner lake with facts → «Sil / Arxiv» → archive dialog; a fresh lake → delete dialog.
  await btn(p, /^Redaktə$/).first().click(); await wait(p);
  show('lake edit dialog', await dialogs(p));
  await lk.locator('button', { hasText: /^Sil \/ Arxiv$/ }).click(); await wait(p);
  show('lake del/arch dialog', await dialogs(p));
  const arIn = p.locator('div[style*="z-index: 62"] input');
  await arIn.fill('ab'); await wait(p);
  show('archive btn ab', await p.locator('div[style*="z-index: 62"] button', { hasText: /^Arxivə göndər$/ }).evaluate((b) => [b.style.background, b.style.cursor]));
  await arIn.fill('sınaq gölü'); await wait(p);
  await p.locator('div[style*="z-index: 62"] button', { hasText: /^Arxivə göndər$/ }).click(); await wait(p, 600);
  show('archive toasts', await toasts(p));
  show('dialogs after archive', (await dialogs(p)).length);
  await btn(p, /Arxiv göllər/).click(); await wait(p);
  show('archive list', (await lines(p)).filter((t) => /Arxiv göllər|arxiv:|Geri qaytar/.test(t)));
  show('log lake options after archive', 'see jurnal run');
  await btn(p, /^Geri qaytar$/).first().click(); await wait(p, 600);
  show('restore toasts', await toasts(p));
  show('goller after restore', (await lines(p)).filter((t) => /QA-Göl|Arxiv göllər/.test(t)));
  // The fresh lake has no records: plain delete.
  const mapCard = p.locator('main div', { hasText: /^Map-Göl/ }).last().locator('xpath=ancestor::div[contains(@style,"border-radius: 14px") or contains(@style,"border-radius:14px")][1]');
  const editMap = mapCard.locator('button', { hasText: /^Redaktə$/ });
  if (await editMap.count()) {
    await editMap.click(); await wait(p);
    await lk.locator('button', { hasText: /^Sil \/ Arxiv$/ }).click(); await wait(p);
    show('fresh lake delete dialog', await dialogs(p));
    await p.locator('div[style*="z-index: 62"] button', { hasText: /^Sil$/ }).click(); await wait(p, 600);
    show('fresh lake delete toasts', await toasts(p));
  } else show('fresh lake edit', 'not found');
  await p.context().close();

  // ---------- 4. Roles ----------
  for (const email of ['qa-aqronom@qa.az', 'qa-muhasib@qa.az', 'qa-baxis@qa.az', 'qa-operator@qa.az']) {
    const q = await protoAs(email);
    const navs = await q.locator('.agri-nav').allInnerTexts();
    const has = navs.some((n) => n.includes('Suvarma & Göllər'));
    show(`${email} nav has irrigation`, has);
    if (has) {
      await goIrr(q);
      show(`${email} qrafik buttons`, await q.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim()).filter((t) => /Yeni|Suvarıldı|Sonlandır|Təkrarla|^Sil$/.test(t))));
      show(`${email} qrafik text`, (await lines(q)).slice(0, 30));
      await tab(q, 'Jurnal');
      show(`${email} jurnal buttons`, await q.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim()).filter((t) => /Suvarma yaz|^Ləğv$/.test(t))));
      await tab(q, 'Göllər');
      show(`${email} goller`, (await lines(q)).slice(0, 30));
    }
    await q.context().close();
  }

  // ---------- 5. Empty farm scope ----------
  const e = await protoAs('');
  await e.locator('header button').nth(1).click(); await wait(e);
  const rows = await e.evaluate(() => [...document.querySelectorAll('header .agri-row')].map((r) => r.innerText.replace(/\n/g, ' | ')));
  show('farm menu', rows);
  await e.keyboard.press('Escape'); await wait(e);
  // QA-SEZON: the owner's overdue / expired schedules, the module logs, three lakes.
  if (await pickFarm(e, 'QA-SEZON')) {
    await goIrr(e);
    await btn(e, /^Hamısı$/).first().click(); await wait(e);
    show('QA-SEZON qrafik hamisi', (await lines(e)).slice(0, 50));
    await tab(e, 'Jurnal'); show('QA-SEZON jurnal', (await lines(e)).slice(0, 40));
    await tab(e, 'Göllər'); show('QA-SEZON goller', (await lines(e)).slice(0, 50));
    { const ln = e.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).first(); if (!(await ln.isVisible())) { await e.locator('header button').first().click(); await wait(e, 500); } await ln.click(); await wait(e, 700); }
    show('QA-SEZON land lakes card', (await lines(e)).filter((t) => /Göl|Doluluq|Mənbə:|Suvarır:/.test(t)));
  }
  if (await pickFarm(e, 'Test')) {
    await goIrr(e);
    await tab(e, 'Suvarma qrafiki'); show('empty qrafik', (await lines(e)).slice(0, 20));
    await tab(e, 'Jurnal'); show('empty jurnal', (await lines(e)).slice(0, 20));
    await tab(e, 'Göllər'); show('empty goller', (await lines(e)).slice(0, 20));
  }
  await e.context().close();
} catch (err) {
  console.log('ERROR', err.message);
}
await browser.close();
