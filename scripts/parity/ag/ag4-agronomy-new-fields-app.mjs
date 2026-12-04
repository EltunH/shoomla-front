// Group AG slice AG4: the builder's own live run on the app of docs/inventory/drafts/ag4-agronomy-new-fields.md (AG4-1 ..
// AG4-52, B4-1 .. B4-25), measured like ag4-agronomy-new-fields-proto.mjs (L focus / scroll lock, D dump, K kvartal +
// sorts, G «Başqa», P preparations, U method, T due / priority / note, V buttons, TAB, B orchard change, F fresh form,
// A «Bütün bağlar», R roles). Nothing is saved. Mock states the seed lacks (a hand-only, a machine-only and a wash-time
// preparation) are pushed into the page's own mock catalogue through the module URL (`?t=`), never a file.
// Usage: node scripts/parity/ag/ag4-agronomy-new-fields-app.mjs [appUrl] [width] [part] > scripts/parity/ag/out/ag4-agronomy-new-fields-app-<part>-<width>.txt
//   appUrl: http://localhost:5173 (MSW mock, default) | http://localhost:5180 (real backend: one Sahib login only)
//   part: all (default, mock) | backend (1280, then 390 in the same session)
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'all';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const DIALOG = 'div[role="dialog"]';

async function openAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  // The resource timing buffer (250 by default) would drop the mock modules' URLs in the dev server's module flood.
  await context.addInitScript(() => performance.setResourceTimingBufferSize(10000));
  const page = await context.newPage();
  const log = { req: [], contract: [], parse: [] };
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const text = m.text().split('\n')[0].slice(0, 300);
    if (text.includes('does not match the contract')) log.contract.push(text);
    else if (/zod|parse|schema/i.test(text)) log.parse.push(text);
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!/^\/v1\/(parcels|plantings|varieties|materials\/catalog|agro-targets|products)$/.test(u.pathname)) return;
    const j = await r.json().catch(() => null);
    log.req.push(`${r.status()} ${u.pathname}${decodeURIComponent(u.search)} n=${Array.isArray(j?.data) ? j.data.length : '-'} ${j?.error?.code ?? ''}`.trim());
  });
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  return { context, page, log };
}
const go = async (p, to) => {
  await p.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, to);
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
};
async function openAgronomy(p) {
  if (width < 768) return go(p, '/agronomy');
  await p.locator('nav a', { hasText: 'Aqronomluq' }).first().click();
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
}
async function farm(p, name) {
  await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await p.getByRole('menuitemradio', { name }).click();
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
}
async function openForm(p) {
  await p.getByRole('button', { name: '+ Tövsiyə yaz' }).click();
  await p.waitForSelector(DIALOG);
  await p.waitForLoadState('networkidle');
  await wait(p, 600);
}

const S = (el) => {
  if (!el) return null;
  const c = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  return `«${(el.innerText ?? el.value ?? '').trim().replace(/\n/g, ' | ').slice(0, 80)}» ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} fs ${c.fontSize} fw ${c.fontWeight} col ${c.color} bg ${c.backgroundColor} bd ${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor} r ${c.borderRadius} pad ${c.padding} mt ${c.marginTop} mb ${c.marginBottom} cur ${c.cursor}`;
};
const ev = (p, fn, arg) => p.evaluate(([src, f, a]) => new Function('S', 'a', `return (${f})(S, a)`)(new Function(`return ${src}`)(), a), [S.toString(), fn.toString(), arg]);

/** D: overlay, card, head and every label / control of the open card. */
const dump = (p) =>
  ev(p, (S) => {
    const d = document.querySelector('div[role="dialog"]');
    const c = getComputedStyle(d);
    const o = getComputedStyle(d.parentElement);
    const head = d.querySelector('h2')?.closest('div')?.parentElement;
    return {
      overlay: `${o.backgroundColor} pad ${o.padding} z ${o.zIndex} ${o.position}`,
      card: `${Math.round(d.getBoundingClientRect().width)}x${Math.round(d.getBoundingClientRect().height)} r ${c.borderRadius} pad ${c.padding} maxH ${c.maxHeight} ovY ${c.overflowY} shadow ${c.boxShadow}`,
      head: S(head),
      icon: S(head?.querySelector('svg')),
      title: S(d.querySelector('h2')),
      labels: [...d.querySelectorAll('label, p[id]')].map(S),
      controls: [...d.querySelectorAll('select, input')].map((e) => `${e.tagName} ${e.getAttribute('aria-label') ?? e.id} = ${e.value} | ${S(e)}`),
      row1: getComputedStyle(d.querySelector('select').closest('.grid')).gridTemplateColumns,
    };
  });
const values = (p) => ev(p, () => [...document.querySelectorAll('div[role="dialog"] select, div[role="dialog"] input')].map((e) => `${e.tagName.toLowerCase()} ${e.type}=${e.value}${e.tagName === 'SELECT' ? `|${e.selectedOptions[0]?.textContent}` : ''}`));
const options = (p, label) => ev(p, (S, l) => {
  const el = [...document.querySelectorAll('div[role="dialog"] select')].find((s) => (s.getAttribute('aria-label') ?? document.querySelector(`label[for="${s.id}"]`)?.innerText ?? '').startsWith(l));
  return el ? [...el.options].map((o) => o.textContent) : null;
}, label);
const selectBy = async (p, label, text, index = 0) => {
  const handle = p.locator(`${DIALOG} select`).filter({ has: p.locator('option', { hasText: text }) });
  void label;
  await handle.nth(index).selectOption({ label: text });
  await wait(p, 300);
};
const focusOf = (p) => p.evaluate(() => {
  const a = document.activeElement;
  return `${a?.tagName} ${a?.getAttribute('aria-label') ?? (a?.id ? document.querySelector(`label[for="${a.id}"]`)?.innerText : null) ?? a?.innerText?.slice(0, 30)}`;
});

async function readForm(p, tag) {
  show(`${tag} D dump`, await dump(p));
  show(`${tag} D values on open`, await values(p));
  show(`${tag} D farm options`, await options(p, 'Bağ'));
  show(`${tag} K kvartal options`, await options(p, 'Kvartal'));
  show(`${tag} G target options`, await options(p, 'Hədəf'));
  show(`${tag} P preparation options`, await options(p, 'Preparat'));
  show(`${tag} U chips`, await ev(p, (S) => [...document.querySelectorAll('div[role="dialog"] [role="group"] button[aria-pressed]')].map((b) => `${b.getAttribute('aria-pressed')} ${S(b)}`)));
  show(`${tag} V footer`, await ev(p, (S) => {
    const d = document.querySelector('div[role="dialog"]');
    const f = d.lastElementChild;
    return { row: `${S(f)} jc ${getComputedStyle(f).justifyContent} gap ${getComputedStyle(f).gap}`, buttons: [...f.querySelectorAll('button')].map((b) => `${S(b)} aria-disabled ${b.getAttribute('aria-disabled')} disabled ${b.disabled}`) };
  }));
  show(`${tag} L body overflow`, await p.evaluate(() => getComputedStyle(document.body).overflow));
  show(`${tag} L focus`, await focusOf(p));
}

/** Preparations the seed lacks: a hand-only, a machine-only and a wash-time one on f1 (inventory «Not verified»). */
const inject = (p) =>
  p.evaluate(async () => {
    const names = performance.getEntriesByType('resource').map((e) => e.name);
    const url = names.find((n) => /\/src\/mocks\/materials\.ts(\?|$)/.test(n));
    if (!url) return { error: 'materials module url not listed' };
    const { MATERIALS } = await import(url);
    const base = { farmId: 'f1', unit: 'L', category: 'AGROCHEMICAL' };
    MATERIALS.push(
      { ...base, id: 'inj-hand', name: 'İnj əl', dose: { unit: 'G_PER_100L', normMilli: 250000 }, phiDays: 21, reEntryHandDays: 24 },
      { ...base, id: 'inj-machine', name: 'İnj maşın', dose: null, reEntryMachineDays: 12 },
      { ...base, id: 'inj-wash', name: 'İnj yuma', dose: { unit: 'ML_PER_100L', normMilli: 75000 }, washHours: 6 },
    );
    return { ok: MATERIALS.length };
  });

try {
  if (part === 'all') {
    const { page: p, log } = await openAs('sahib@shoomla.az');
    show('I inject', await inject(p));
    await openAgronomy(p);
    await openForm(p);
    await readForm(p, 'Quba');
    // L / dismiss: Escape and an outside click.
    await p.keyboard.press('Escape');
    await p.mouse.click(5, 5);
    await wait(p);
    show('L open after Escape + outside click', await p.locator(DIALOG).count());
    // TAB from Bağ to the end and once more (trapped).
    const tab = [];
    for (let i = 0; i < 20; i += 1) {
      tab.push(await focusOf(p));
      await p.keyboard.press('Tab');
    }
    show('TAB', tab);
    // K: a kvartal with sorts.
    const kv = await options(p, 'Kvartal');
    await selectBy(p, 'Kvartal', kv[1]);
    const sortBtn = p.locator(`${DIALOG} button[aria-expanded]`);
    show('K sort button', (await sortBtn.count()) ? await ev(p, (S) => S(document.querySelector('div[role="dialog"] button[aria-expanded]'))) : 'none');
    if (await sortBtn.count()) {
      await sortBtn.click();
      await wait(p);
      const list = () => ev(p, (S) => {
        const g = document.querySelector('div[role="dialog"] div[role="group"][aria-labelledby] .overflow-y-auto')?.parentElement;
        return g ? { box: `${S(g)} shadow ${getComputedStyle(g).boxShadow}`, rows: [...g.querySelectorAll('button')].map(S) } : null;
      });
      show('K list open', await list());
      const rows = p.locator(`${DIALOG} button[aria-pressed]`).filter({ hasNotText: /çiləmə|fertiqasiya|kök altı|Bütün sortlar/ });
      const n = await rows.count();
      for (let i = 0; i < n; i += 1) await rows.nth(i).click();
      show('K every sort picked', await ev(p, () => document.querySelector('div[role="dialog"] button[aria-expanded]').innerText));
      await rows.nth(0).click();
      show('K first unpicked', await ev(p, () => document.querySelector('div[role="dialog"] button[aria-expanded]').innerText));
      await p.keyboard.press('Escape');
      show('K list after Escape', Boolean(await list()));
      await p.locator(`${DIALOG} label`, { hasText: 'Prioritet' }).click();
      show('K list after a label click', Boolean(await list()));
      await p.locator(`${DIALOG} button`, { hasText: /^Bağla$/ }).click();
      show('K list after Bağla', Boolean(await list()));
      await selectBy(p, 'Kvartal', kv[2]);
      show('K after kvartal change', await ev(p, () => document.querySelector('div[role="dialog"] button[aria-expanded]')?.innerText ?? 'no sort field'));
      await selectBy(p, 'Kvartal', '— kvartal seçin');
      show('K placeholder', await ev(p, () => document.querySelector('div[role="dialog"] button[aria-expanded]')?.innerText ?? 'no sort field'));
    }
    // G: «Başqa».
    await selectBy(p, 'Hədəf', 'Başqa (yaz) — siyahıya əlavə olunur…');
    show('G other input', await ev(p, (S) => S(document.querySelector('div[role="dialog"] input[placeholder="məs. Şaftalı yarpaq qıvrımı"]'))));
    await p.getByPlaceholder('məs. Şaftalı yarpaq qıvrımı').fill('Yeni zərərverici');
    await selectBy(p, 'Hədəf', 'Unlu şeh');
    show('G after Unlu şeh', await p.getByPlaceholder('məs. Şaftalı yarpaq qıvrımı').count());
    await selectBy(p, 'Hədəf', 'Başqa (yaz) — siyahıya əlavə olunur…');
    show('G again', await p.getByPlaceholder('məs. Şaftalı yarpaq qıvrımı').inputValue());
    // P: names, prefill, safety line, rows.
    const safety = () => ev(p, (S) => [...document.querySelectorAll('div[role="dialog"] [data-testid="agro-safety"]')].map((e) => `${S(e)} icon ${S(e.querySelector('svg'))}`));
    const row = (i = 0) => ev(p, (S, i) => {
      const dose = document.querySelectorAll('div[role="dialog"] input[aria-label="Doza"]')[i];
      const unit = document.querySelectorAll('div[role="dialog"] select[aria-label="Ölçü vahidi"]')[i];
      const grid = dose.parentElement;
      return { dose: dose.value, unit: unit.value, cols: getComputedStyle(grid).gridTemplateColumns, doseBox: S(dose), unitBox: S(unit) };
    }, i);
    for (const name of ['Topaz 100 EC', 'İnj əl', 'İnj maşın', 'İnj yuma', 'Bordo qarışığı', 'Karbamid']) {
      await p.locator(`${DIALOG} input[aria-label="Doza"]`).first().fill('');
      await selectBy(p, 'Preparat', name);
      show(`P ${name}`, { row: await row(), safety: await safety() });
    }
    await p.locator(`${DIALOG} input[aria-label="Doza"]`).first().fill('7');
    await selectBy(p, 'Preparat', 'Topaz 100 EC');
    show('P typed 7 then Topaz', await row());
    await selectBy(p, 'Preparat', '— preparat seçin');
    show('P back to placeholder', { row: await row(), safety: await safety() });
    for (const v of ['abc', '-3', '1.5', '1,5', '0', ' ']) {
      await p.locator(`${DIALOG} input[aria-label="Doza"]`).first().fill(v);
      show(`P dose «${v}»`, (await row()).dose);
    }
    const add = p.locator(`${DIALOG} button`, { hasText: '+ preparat' });
    show('P + preparat', await ev(p, (S) => S([...document.querySelectorAll('div[role="dialog"] button')].find((b) => b.innerText === '+ preparat'))));
    await add.click();
    await add.click();
    show('P three rows', [await row(0), await row(1), await row(2)].map((r) => `${r.dose}|${r.unit}|${r.cols}`));
    show('P ×', await ev(p, (S) => [...document.querySelectorAll('div[role="dialog"] button[aria-label="Sil"]')].map(S)));
    await p.locator(`${DIALOG} button[aria-label="Sil"]`).first().click();
    await p.locator(`${DIALOG} button[aria-label="Sil"]`).first().click();
    show('P back to one row: × count', await p.locator(`${DIALOG} button[aria-label="Sil"]`).count());
    // U: chips.
    const chips = () => ev(p, () => [...document.querySelectorAll('div[role="dialog"] button[aria-pressed]')].filter((b) => /çiləmə|fertiqasiya|kök altı/.test(b.innerText)).map((b) => `${b.innerText}:${b.getAttribute('aria-pressed')}`));
    await p.locator(`${DIALOG} button`, { hasText: 'çiləmə' }).click();
    show('U çiləmə off', await chips());
    await p.locator(`${DIALOG} button`, { hasText: 'fertiqasiya' }).click();
    await p.locator(`${DIALOG} button`, { hasText: 'kök altı' }).click();
    show('U kök altı', await chips());
    // T: due.
    const day = (n) => new Date(Date.now() + n * 86400000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    for (const [label, v] of [['yesterday', day(-1)], ['today', day(0)], ['tomorrow', day(1)], ['empty', '']]) {
      await p.locator(`${DIALOG} input[type="date"]`).fill(v);
      show(`T due ${label}`, await ev(p, (S) => S([...document.querySelectorAll('div[role="dialog"] p')].find((e) => e.innerText.startsWith('Son tarix keçmişdədir'))) ?? 'none'));
    }
    show('T date / priority / note', await ev(p, (S) => [S(document.querySelector('div[role="dialog"] input[type="date"]')), getComputedStyle(document.querySelector('div[role="dialog"] input[type="date"]').closest('.grid')).gridTemplateColumns, S(document.querySelectorAll('div[role="dialog"] input')[document.querySelectorAll('div[role="dialog"] input').length - 1])]));
    // B: orchard change with kvartal, preparation, target, method, note set.
    await selectBy(p, 'Kvartal', kv[1]);
    await selectBy(p, 'Preparat', 'Topaz 100 EC');
    await p.locator(`${DIALOG} input[maxlength="200"]`).fill('səhər');
    await selectBy(p, 'Bağ', 'Şamaxı Bağı');
    await wait(p, 900);
    show('B after Bağ Şamaxı', await values(p));
    show('B Şamaxı kvartal / preparation options', [await options(p, 'Kvartal'), await options(p, 'Preparat')]);
    show('B amber note', await ev(p, (S) => S([...document.querySelectorAll('div[role="dialog"] div')].find((e) => e.innerText.startsWith('Kataloqda «Gübrə-dərman»') && e.children.length <= 2)) ?? 'none'));
    // F: İmtina, then a fresh form.
    await p.locator(`${DIALOG} button`, { hasText: 'İmtina' }).click();
    await wait(p);
    show('F closed / body overflow / focus', [await p.locator(DIALOG).count(), await p.evaluate(() => getComputedStyle(document.body).overflow), await focusOf(p)]);
    await openForm(p);
    show('F fresh values', await values(p));
    await p.locator(`${DIALOG} button`, { hasText: 'İmtina' }).click();
    // A: «Bütün bağlar».
    await farm(p, /Bütün bağlar/);
    await openForm(p);
    show('A values', await values(p));
    await p.locator(`${DIALOG} button`, { hasText: 'İmtina' }).click();
    show('Q requests', log.req);
    show('Q contract', log.contract);
    show('Q parse', log.parse);
    await p.context().close();

    for (const email of ['aqronom@shoomla.az', 'yeni@shoomla.az', 'sezon@shoomla.az']) {
      const { page: r, log: rl } = await openAs(email);
      await go(r, '/agronomy');
      if (!(await r.getByRole('button', { name: '+ Tövsiyə yaz' }).count())) {
        show(`R ${email}`, 'no button');
      } else {
        await openForm(r);
        show(`R ${email} values`, await values(r));
        show(`R ${email} farm / kvartal / target / preparation options`, [await options(r, 'Bağ'), (await options(r, 'Kvartal'))?.length, (await options(r, 'Hədəf'))?.length, await options(r, 'Preparat')]);
        show(`R ${email} amber`, await ev(r, () => [...document.querySelectorAll('div[role="dialog"] div')].some((e) => e.innerText.startsWith('Kataloqda «Gübrə-dərman»'))));
      }
      show(`R ${email} requests`, rl.req);
      show(`R ${email} contract / parse`, [rl.contract, rl.parse]);
      await r.context().close();
    }
  }
  if (part === 'backend') {
    const { page: p, log } = await openAs('sahib@shoomla.az');
    await openAgronomy(p);
    await farm(p, /Demo Bağı/).catch((e) => show('F Demo Bağı switch failed', String(e).slice(0, 120)));
    await openForm(p);
    await readForm(p, 'B 1280');
    const kv = await options(p, 'Kvartal');
    if (kv && kv.length > 1) {
      await selectBy(p, 'Kvartal', kv[1]);
      show('B sort field', await ev(p, () => document.querySelector('div[role="dialog"] button[aria-expanded]')?.innerText ?? 'no sort field'));
    }
    const preps = await options(p, 'Preparat');
    if (preps && preps.length > 1) {
      await selectBy(p, 'Preparat', preps[1]);
      show('B preparation picked', await values(p));
      show('B safety', await ev(p, () => [...document.querySelectorAll('div[role="dialog"] [data-testid="agro-safety"]')].map((e) => e.innerText)));
    }
    // The same session at 390 (one login only: the API throttles it; a reload would end the session, BR-02).
    await p.setViewportSize({ width: 390, height: 900 });
    await wait(p, 900);
    show('B 390 D dump', await dump(p));
    await p.locator(`${DIALOG} button`, { hasText: 'İmtina' }).click();
    show('Q requests', log.req);
    show('Q contract', log.contract);
    show('Q parse', log.parse);
    await p.context().close();
  }
} finally {
  await browser.close();
}
