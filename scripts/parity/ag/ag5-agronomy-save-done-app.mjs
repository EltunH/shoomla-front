// Group AG slice AG5: the builder's own live run on the app of docs/inventory/drafts/ag5-agronomy-save-done.md (AG5-1 ..
// AG5-40, B5-1 .. B5-21), measured like ag5-agronomy-save-done-proto.mjs (V validation, S1 doses, X toast, S2 «Başqa»,
// S3 another orchard, D done modal, R qa-aqronom).
// Usage: node scripts/parity/ag/ag5-agronomy-save-done-app.mjs [appUrl] [width] [part] > scripts/parity/ag/out/ag5-agronomy-save-done-app-<part>-<width>.txt
//   appUrl: http://localhost:5173 (MSW mock, default) | http://localhost:5180 (real backend: one Sahib login only)
//   part: all (default, mock; writes only into the page's own mock) | backend (1280 then 390 in one session: ONE create
//   and ONE «Görülüb» on the real backend, their ids printed)
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
let width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'all';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const DIALOG = 'div[role="dialog"]';

async function openAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const log = { writes: [], contract: [], parse: [] };
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const text = m.text().split('\n')[0].slice(0, 300);
    if (text.includes('does not match the contract')) log.contract.push(text);
    else if (/zod|parse|schema/i.test(text)) log.parse.push(text);
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (r.request().method() !== 'POST' || !u.pathname.startsWith('/v1/agro-tasks')) return;
    const j = await r.json().catch(() => null);
    log.writes.push(
      `${r.status()} POST ${u.pathname} body ${r.request().postData()} → id ${j?.data?.id ?? '-'} docNo ${j?.data?.docNo ?? '-'} status ${j?.data?.status ?? '-'} author ${j?.data?.authorName ?? '-'} doneBy ${j?.data?.doneByName ?? '-'} note ${j?.data?.doneNote ?? '-'} ${j?.error ? JSON.stringify(j.error) : ''}`,
    );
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
  return `«${(el.innerText ?? el.value ?? '').trim().replace(/\n/g, ' | ').slice(0, 90)}» ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} fs ${c.fontSize} fw ${c.fontWeight} lh ${c.lineHeight} col ${c.color} bg ${c.backgroundColor} bd ${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor} r ${c.borderRadius} pad ${c.padding} mt ${c.marginTop} cur ${c.cursor} aria-dis ${el.getAttribute('aria-disabled')} dis ${el.disabled ?? '-'}`;
};
const ev = (p, fn, arg) => p.evaluate(([src, f, a]) => new Function('S', 'a', `return (${f})(S, a)`)(new Function(`return ${src}`)(), a), [S.toString(), fn.toString(), arg]);
const missing = (p) => ev(p, (S) => S(document.querySelector('[data-testid="agro-missing"]')));
const saveBtn = (p) => ev(p, (S) => S([...document.querySelectorAll('div[role="dialog"] button')].find((b) => b.innerText.trim() === 'Tövsiyəni yaz')));
const toasts = (p) => ev(p, (S) => [...document.querySelectorAll('[data-sonner-toast], [role="status"], [role="alert"]')].map(S).filter((t) => t && !t.startsWith('«»')));
const head = (p) => ev(p, () => [...document.querySelectorAll('h1 + p, h1 ~ span')].map((e) => e.innerText));
const selects = (p) => p.locator(`${DIALOG} select`);
async function pickByText(p, index, text) {
  await selects(p).nth(index).selectOption({ label: text });
  await wait(p, 300);
}
const firstReal = (p, index) => selects(p).nth(index).evaluate((s) => s.options[1]?.value ?? null);
const prepSelect = (p, row) => p.locator(`${DIALOG} select[aria-label="Preparat"]`).nth(row);

/** V, S1, X, S2: the validation line, the button, the doses, a save on the page's mock. */
async function formRun(p, log, tag, { save = true, note = '', other = null } = {}) {
  await openForm(p);
  show(`${tag} V line on open`, await missing(p));
  show(`${tag} V button not ok`, await saveBtn(p));
  const parcel = await firstReal(p, 1);
  await selects(p).nth(1).selectOption(parcel);
  await wait(p, 400);
  show(`${tag} V after kvartal`, await missing(p));
  const targets = await selects(p).nth(2).evaluate((s) => [...s.options].map((o) => o.textContent));
  show(`${tag} target options`, targets);
  if (other || targets.length <= 2) {
    await selects(p).nth(2).selectOption('__other');
    await p.getByLabel('Yeni hədəf').fill(other ?? 'Monilioz');
  } else await selects(p).nth(2).selectOption({ label: 'Unlu şeh' });
  await wait(p, 300);
  show(`${tag} V after target`, await missing(p));
  const prepOptions = await prepSelect(p, 0).evaluate((s) => [...s.options].map((o) => o.textContent));
  show(`${tag} preparation options`, prepOptions);
  if (prepOptions.length < 2) {
    show(`${tag} STOP`, 'no preparation in the catalogue: the form stays not ok, nothing to save');
    show(`${tag} V button`, await saveBtn(p));
    await p.getByRole('button', { name: 'İmtina' }).click();
    await wait(p, 400);
    return null;
  }
  const prep = prepOptions[1];
  await prepSelect(p, 0).selectOption({ label: prep });
  await wait(p, 300);
  show(`${tag} V all set line`, await missing(p));
  show(`${tag} V button ok`, await saveBtn(p));
  await p.getByRole('button', { name: '+ preparat' }).click();
  await prepSelect(p, 1).selectOption({ label: prep });
  await wait(p, 300);
  show(`${tag} V duplicate line`, await missing(p));
  show(`${tag} V duplicate button`, await saveBtn(p));
  await p.locator(`${DIALOG} button[aria-label="Sil"]`).nth(1).click();
  const dose = p.locator(`${DIALOG} input[aria-label="Doza"]`).first();
  for (const bad of ['abc', '-3', '0']) {
    await dose.fill(bad);
    await wait(p, 200);
    show(`${tag} S1 dose «${bad}»`, `${await p.locator(`${DIALOG} >> text=Doza düzgün deyil`).count()} message; ${await saveBtn(p)}`);
  }
  await dose.fill(' 2,25 ');
  if (note) await p.getByLabel('Qeyd').fill(note);
  await wait(p, 200);
  show(`${tag} S1 dose « 2,25 »`, await saveBtn(p));
  if (!save) {
    await p.getByRole('button', { name: 'İmtina' }).click();
    return null;
  }
  const before = log.writes.length;
  await p.getByRole('button', { name: 'Tövsiyəni yaz' }).dblclick();
  await wait(p, 200);
  show(`${tag} X busy at click`, await saveBtn(p));
  await wait(p, 1500);
  show(`${tag} X writes`, log.writes.slice(before));
  show(`${tag} X toasts`, await toasts(p));
  show(`${tag} X dialog open after`, await p.locator(DIALOG).count());
  show(`${tag} X head`, await head(p));
  return log.writes.slice(before);
}

/** D: the done modal on the first card with «Görülüb». */
async function doneRun(p, log, tag, { write = true, note = ' Sİ-090 ilə ', match = null } = {}) {
  const card = match ? p.locator('li', { hasText: match }).first() : p.locator('li', { has: p.getByRole('button', { name: 'Görülüb' }) }).first();
  if (!(await card.count())) return show(`${tag} D`, 'no card with «Görülüb»');
  show(`${tag} D card`, (await card.innerText()).replace(/\n/g, ' | ').slice(0, 160));
  await card.getByRole('button', { name: 'Görülüb' }).click();
  await p.waitForSelector(DIALOG);
  await wait(p, 400);
  show(`${tag} D modal`, await ev(p, (S) => {
    const d = document.querySelector('div[role="dialog"]');
    const c = getComputedStyle(d);
    const o = getComputedStyle(d.parentElement);
    const buttons = [...d.querySelectorAll('button')];
    return {
      overlay: `${o.backgroundColor} body ${getComputedStyle(document.body).overflow}`,
      card: `${Math.round(d.getBoundingClientRect().width)}x${Math.round(d.getBoundingClientRect().height)} r ${c.borderRadius} pad ${c.padding} bd ${c.borderTopWidth} shadow ${c.boxShadow}`,
      title: S(d.querySelector('h2')),
      text: S(d.querySelector('h2')?.closest('div')?.parentElement?.nextElementSibling?.querySelector('p')),
      input: S(d.querySelector('input')),
      placeholder: d.querySelector('input')?.placeholder,
      footer: S(buttons[0]?.parentElement),
      buttons: buttons.map(S),
      focus: `${document.activeElement?.tagName} ${document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.innerText?.slice(0, 20)}`,
    };
  }));
  await p.keyboard.press('Escape');
  await p.mouse.click(5, 5);
  await wait(p, 300);
  show(`${tag} D open after Escape and outside click`, await p.locator(DIALOG).count());
  if (!write) {
    await p.getByRole('button', { name: 'İmtina' }).click();
    await wait(p, 300);
    show(`${tag} D after İmtina dialogs`, await p.locator(DIALOG).count());
    return;
  }
  await p.locator(`${DIALOG} input`).fill(note);
  const before = log.writes.length;
  await p.locator(DIALOG).getByRole('button', { name: 'Görülüb' }).dblclick();
  await wait(p, 1500);
  show(`${tag} D writes`, log.writes.slice(before));
  show(`${tag} D toasts`, await toasts(p));
  show(`${tag} D dialog after`, await p.locator(DIALOG).count());
  show(`${tag} D head`, await head(p));
}

if (part === 'backend') {
  const { page, log } = await openAs('sahib@shoomla.az');
  await page.locator('nav a', { hasText: 'Aqronomluq' }).first().click();
  await page.waitForLoadState('networkidle');
  await wait(page, 1500);
  show('B head', await head(page));
  show('B cards', await ev(page, () => [...document.querySelectorAll('ul[aria-label="Aqronom tövsiyələri"] > li')].map((li) => `${li.innerText.replace(/\n/g, ' | ').slice(0, 160)} [buttons: ${[...li.querySelectorAll('button')].map((b) => b.innerText.trim()).join(', ')}]`)));
  const NOTE = `AG5 canli yoxlama ${new Date().toISOString().slice(0, 16)}`;
  const written = await formRun(page, log, 'B 1280', { note: NOTE });
  await wait(page, 1000);
  // The created one when the form could save; else the open card already there (one «Görülüb» write at most).
  await doneRun(page, log, 'B 1280', { note: ' AG5 canli bagladi ', match: written?.length ? NOTE : null });
  await page.setViewportSize({ width: 390, height: 900 });
  width = 390;
  await wait(page, 800);
  await formRun(page, log, 'B 390', { save: false });
  await doneRun(page, log, 'B 390', { write: false });
  show('B writes (ids)', log.writes);
  show('B created', written);
  show('B contract', log.contract);
  show('B parse', log.parse);
} else {
  const { page, log } = await openAs('sahib@shoomla.az');
  await go(page, '/agronomy');
  show(`M ${width} head`, await head(page));
  await formRun(page, log, `M ${width} sahib`, { note: ' küləksiz səhər ' });
  await formRun(page, log, `M ${width} S2 new target`, { other: ' Yeni zərərverici ' });
  await openForm(page);
  show(`M ${width} S2 target list after`, await selects(page).nth(2).evaluate((s) => [...s.options].map((o) => o.textContent)));
  await page.getByRole('button', { name: 'İmtina' }).click();
  await doneRun(page, log, `M ${width} D`);
  await doneRun(page, log, `M ${width} D2`, { write: false });
  show(`M ${width} contract`, log.contract);
  show(`M ${width} parse`, log.parse);
  const aq = await openAs('aqronom@shoomla.az');
  await go(aq.page, '/agronomy');
  const made = await formRun(aq.page, aq.log, `M ${width} R aqronom`);
  const no = /docNo (AQ-\d+)/.exec(made?.[0] ?? '')?.[1];
  if (no) {
    const card = aq.page.locator('li', { hasText: no }).first();
    show(`M ${width} R card`, `${(await card.innerText()).replace(/\n/g, ' | ').slice(0, 200)} buttons ${await card.getByRole('button').count()}`);
  }
}
await browser.close();
