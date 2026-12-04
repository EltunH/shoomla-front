// Group AG slice AG6: the builder's own live run on the app of docs/inventory/drafts/ag6-agronomy-worklog-eval.md
// (AG6-1 .. AG6-30, B6-1 .. B6-18), measured like ag6-agronomy-worklog-eval-proto.mjs (W1 / W2 «İş qeydinə çevir», A
// «Bütün bağlar», E1 / E2 «Təkrar», E3 «Təsirli oldu», J injected records, R the Aqronom) plus the Menecer.
// Usage: node scripts/parity/ag/ag6-agronomy-worklog-eval-app.mjs [appUrl] [width] [part] > scripts/parity/ag/out/ag6-agronomy-worklog-eval-app-<part>-<width>.txt
//   appUrl: http://localhost:5173 (MSW mock, default) | http://localhost:5180 (real backend: one Sahib login, no write)
//   part: all (default, mock; writes only into the page's own mock) | backend (1280 then 390 in one session, reads only:
//   the real backend has no executed row and its one recommendation is closed, so no AG6 button shows there)
// Every step is guarded: a missing element prints its error and the run goes on; an open dialog is closed in `finally`.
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
  await context.addInitScript(() => performance.setResourceTimingBufferSize(10000));
  const page = await context.newPage();
  const log = { writes: [], reads: [], contract: [], parse: [] };
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const text = m.text().split('\n')[0].slice(0, 300);
    if (text.includes('does not match the contract')) log.contract.push(text);
    else if (/zod|parse|schema/i.test(text)) log.parse.push(text);
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    const method = r.request().method();
    if (method === 'GET' && u.pathname === '/v1/agro-tasks') log.reads.push(`${r.status()} GET ${u.pathname}${u.search}`);
    if (method !== 'POST' || u.pathname.endsWith('/preview')) return;
    if (!/^\/v1\/(agro-tasks|work-entries)/.test(u.pathname)) return;
    const j = await r.json().catch(() => null);
    log.writes.push(`${r.status()} POST ${u.pathname} body ${r.request().postData()?.slice(0, 400)} → id ${j?.data?.id ?? '-'} docNo ${j?.data?.docNo ?? j?.data?.entries?.[0]?.docNo ?? '-'} ${j?.error ? JSON.stringify(j.error) : ''}`);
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
const nav = async (p, label) => {
  const link = p.locator('nav a:visible', { hasText: label }).first();
  // A phone hides the sidebar behind «Menyunu aç».
  if (!(await link.count())) await p.getByRole('button', { name: 'Menyunu aç' }).click();
  await p.locator('nav a:visible', { hasText: label }).first().click({ timeout: 8000 });
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
};
const S = (el) => {
  if (!el) return null;
  const c = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  return `«${(el.innerText ?? el.value ?? '').trim().replace(/\n/g, ' | ').slice(0, 110)}» ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} fs ${c.fontSize} fw ${c.fontWeight} col ${c.color} bg ${c.backgroundColor} bd ${c.borderTopColor} dis ${el.disabled ?? '-'} busy ${el.getAttribute('aria-busy')}`;
};
const ev = (p, fn, arg) => p.evaluate(([src, f, a]) => new Function('S', 'a', `return (${f})(S, a)`)(new Function(`return ${src}`)(), a), [S.toString(), fn.toString(), arg]);
const toasts = (p) => ev(p, () => [...document.querySelectorAll('[data-sonner-toast], [role="status"], [role="alert"]')].map((t) => t.innerText.replace(/\n/g, ' ')).filter(Boolean));
const head = (p) => ev(p, () => [...document.querySelectorAll('h1, h1 + p, h1 ~ span')].map((e) => e.innerText.slice(0, 80)));
const switcher = (p) => ev(p, () => document.querySelector('button[aria-label*=": "]')?.getAttribute('aria-label') ?? null);
/** A card by its number (exact), on the given orchard when two orchards share the number. */
const cardOf = (p, docNo, farm) =>
  p
    .locator('ul[aria-label="Aqronom tövsiyələri"] > li')
    .filter({ has: p.locator('[data-docno]', { hasText: new RegExp(`^${docNo}$`) }) })
    .filter(farm ? { hasText: farm } : {})
    .first();
const cardText = async (p, docNo) => {
  const card = cardOf(p, docNo);
  return `${(await card.innerText()).replace(/\n/g, ' | ').slice(0, 420)} [buttons: ${(await card.getByRole('button').allInnerTexts()).join(', ')}]`;
};
const buttons = (p, docNo) => ev(p, (S, t) => [...[...document.querySelectorAll('ul[aria-label="Aqronom tövsiyələri"] > li')].find((li) => li.querySelector('[data-docno]')?.innerText === t)?.querySelectorAll('button') ?? []].map(S), docNo);

async function step(tag, fn, p) {
  try {
    await fn();
  } catch (error) {
    show(`${tag} ERROR`, String(error).split('\n')[0].slice(0, 200));
  } finally {
    if (p && (await p.locator(DIALOG).count())) {
      const close = p.locator(DIALOG).getByRole('button', { name: /^(Ləğv et|İmtina)$/ }).first();
      if (await close.count()) await close.click().catch(() => undefined);
      await wait(p, 500);
    }
  }
}

/** The drawer «İş qeydinə çevir» opens: title, orchard, the line's pickers, the plan text, its box. */
const drawer = (p) =>
  ev(p, (S) => {
    const d = document.querySelector('div[role="dialog"]');
    if (!d) return null;
    const field = (sel) => d.querySelector(sel)?.value ?? null;
    const byLabel = (re) => {
      const label = [...d.querySelectorAll('label')].find((l) => re.test(l.innerText.trim()));
      return label ? (document.getElementById(label.htmlFor)?.value ?? null) : null;
    };
    return {
      title: d.querySelector('h2')?.innerText,
      box: S(d).split('» ')[1],
      farm: d.querySelector('select')?.value,
      kvartal: byLabel(/^kvartal seçin$/i),
      task: byLabel(/^iş növü seçin$/i),
      sorts: [...d.querySelectorAll('button')].find((b) => /^Sort|sort/i.test(b.innerText))?.innerText ?? null,
      planText: field('input[aria-label^="Səhər planı"], textarea[aria-label^="Səhər planı"]'),
    };
  });

/** Mock states the seed lacks (J): executed copies of AQ-005 with a target not listed, text-only, and one for E2. */
const injectMock = (p) =>
  p.evaluate(async () => {
    const names = performance.getEntriesByType('resource').map((e) => e.name);
    const dbUrl = names.find((n) => /\/src\/mocks\/db\.ts(\?|$)/.test(n));
    if (!dbUrl) return { error: 'db module url not listed' };
    const { db } = await import(dbUrl);
    const base = db.agroTasks.find((r) => r.id === 'ag-f1-4');
    const copy = (extra) => db.agroTasks.push({ ...structuredClone(base), evaluation: null, ...extra });
    copy({ id: 'ag6-j1', docNo: 'AQ-091', parcelId: 'f1k2', target: 'Xüsusi zərər', method: null, materials: [{ ...base.materials[0], dose: null }] });
    copy({ id: 'ag6-j2', docNo: 'AQ-092', parcelId: 'f1k2', target: null, method: null, materials: [], text: 'Yalnız mətnli tövsiyə J2' });
    copy({ id: 'ag6-e2', docNo: 'AQ-093', parcelId: 'f1k1', target: 'Qidalanma çatışmazlığı', method: 'FERTIGATION' });
    const fert = db.agroTasks.find((r) => r.id === 'ag-f1-7');
    fert.varieties = [{ id: 'var-f1-golden', name: 'Golden' }, { id: 'var-f1-fuji', name: 'Fuji' }];
    return { base: Boolean(base), rows: db.agroTasks.length };
  });

async function toWork(p, log, tag, docNo, { save = false, farm } = {}) {
  const before = log.writes.length;
  if (!(await p.evaluate(() => location.pathname.startsWith('/agronomy')))) await nav(p, 'Aqronomluq');
  await cardOf(p, docNo, farm).getByRole('button', { name: 'İş qeydinə çevir' }).click();
  await p.waitForSelector(DIALOG);
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
  show(`${tag} drawer`, await drawer(p));
  show(`${tag} page`, await ev(p, () => `${location.pathname} h1 ${document.querySelector('h1')?.innerText}`));
  if (save) {
    await p.locator(DIALOG).getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(p, 1800);
    show(`${tag} save toasts`, await toasts(p));
    show(`${tag} dialog after save`, await p.locator(DIALOG).count());
  }
  show(`${tag} writes`, log.writes.slice(before));
}

if (part === 'backend' || part === 'backend-390') {
  // `backend-390`: the phone part alone (a rerun after a failed 390 step; one more login).
  const { page, log } = await openAs('sahib@shoomla.az');
  for (const w of part === 'backend' ? [1280, 390] : [390]) {
    width = w;
    await page.setViewportSize({ width: w, height: 900 });
    await step(`B ${w} list`, async () => {
      await nav(page, 'Aqronomluq');
      show(`B ${w} head`, await head(page));
      show(`B ${w} cards`, await ev(page, () => [...document.querySelectorAll('ul[aria-label="Aqronom tövsiyələri"] > li')].map((li) => `${li.innerText.replace(/\n/g, ' | ').slice(0, 160)} [buttons: ${[...li.querySelectorAll('button')].map((b) => b.innerText.trim()).join(', ')}]`)));
      show(`B ${w} AG6 buttons on page`, await ev(page, () => [...document.querySelectorAll('button')].map((b) => b.innerText.trim()).filter((t) => ['İş qeydinə çevir', 'Təsirli oldu', 'Təkrar lazımdır'].includes(t))));
    }, page);
    await step(`B ${w} field work`, async () => {
      await nav(page, 'Sahə işləri');
      show(`B ${w} field work page`, await ev(page, () => `${location.pathname} h1 ${document.querySelector('h1')?.innerText} dialogs ${document.querySelectorAll('div[role="dialog"]').length}`));
    }, page);
  }
  show('B reads', log.reads);
  show('B writes', log.writes);
  show('B contract', log.contract);
  show('B parse', log.parse);
} else {
  const { page, log } = await openAs('sahib@shoomla.az');
  await step('M nav', () => nav(page, 'Aqronomluq'));
  show(`M ${width} inject`, await injectMock(page).catch((e) => String(e)));
  await step('M refetch', async () => {
    await nav(page, 'Sahə işləri');
    await nav(page, 'Aqronomluq');
  });
  show(`M ${width} head`, await head(page));
  await step('W text-only', () => toWork(page, log, `M ${width} B6-1 AQ-002`, 'AQ-002'), page);
  await step('W spray', () => toWork(page, log, `M ${width} B6-2 AQ-003`, 'AQ-003'), page);
  await step('W5 back', async () => {
    await nav(page, 'Aqronomluq');
    show(`M ${width} B6-5 AQ-003 after close`, await cardText(page, 'AQ-003'));
    show(`M ${width} AQ-003 buttons`, await buttons(page, 'AQ-003'));
  }, page);
  await step('W fertigation save', async () => {
    await toWork(page, log, `M ${width} B6-3/B6-6 AQ-008`, 'AQ-008', { save: true });
    await nav(page, 'Aqronomluq');
    show(`M ${width} B6-6 AQ-008 after save`, await cardText(page, 'AQ-008'));
    show(`M ${width} head after save`, await head(page));
  }, page);
  await step('E3 effective', async () => {
    show(`M ${width} E3 buttons before`, await buttons(page, 'AQ-005'));
    const before = log.writes.length;
    const button = cardOf(page, 'AQ-005').getByRole('button', { name: 'Təsirli oldu' });
    await button.dblclick();
    await wait(page, 1800);
    show(`M ${width} E3 writes`, log.writes.slice(before));
    show(`M ${width} E3 toasts`, await toasts(page));
    show(`M ${width} E3 card`, await cardText(page, 'AQ-005'));
  }, page);
  for (const [tag, text] of [['J1 AQ-091', 'AQ-091'], ['J2 text-only', 'AQ-092'], ['E1 AQ-093', 'AQ-093']]) {
    await step(tag, async () => {
      await cardOf(page, text).getByRole('button', { name: 'Təkrar lazımdır' }).click();
      await page.waitForSelector(DIALOG);
      await page.waitForLoadState('networkidle');
      await wait(page, 900);
      show(`M ${width} ${tag} form`, await ev(page, () => {
        const d = document.querySelector('div[role="dialog"]');
        return [...d.querySelectorAll('select, input')].map((el) => `${el.getAttribute('aria-label') ?? el.id}=${el.value}`).concat([...d.querySelectorAll('button[aria-pressed="true"]')].map((b) => `pressed ${b.innerText}`));
      }));
    }, page);
  }
  await step('E1 plain save after İmtina', async () => {
    const before = log.writes.length;
    await page.getByRole('button', { name: '+ Tövsiyə yaz' }).click();
    await page.waitForSelector(DIALOG);
    await wait(page, 900);
    const selects = page.locator(`${DIALOG} select`);
    await selects.nth(1).selectOption({ index: 1 });
    await selects.nth(2).selectOption({ label: 'Monilioz' });
    await page.locator(`${DIALOG} select[aria-label="Preparat"]`).first().selectOption({ index: 1 });
    await page.locator(DIALOG).getByRole('button', { name: 'Tövsiyəni yaz' }).click();
    await wait(page, 1500);
    show(`M ${width} E1 writes (no repeatOfId)`, log.writes.slice(before));
    show(`M ${width} E1 AQ-093 after`, await cardText(page, 'AQ-093'));
  }, page);
  await step('E2 repeat save', async () => {
    const before = log.writes.length;
    await cardOf(page, 'AQ-093').getByRole('button', { name: 'Təkrar lazımdır' }).click();
    await page.waitForSelector(DIALOG);
    await wait(page, 900);
    await page.locator(`${DIALOG} select`).nth(2).selectOption({ value: '__other' });
    await page.getByLabel('Yeni hədəf').fill('Yeni təkrar hədəfi');
    await page.getByLabel('Prioritet').selectOption('NORMAL');
    await page.locator(DIALOG).getByRole('button', { name: 'Tövsiyəni yaz' }).dblclick();
    await wait(page, 1800);
    show(`M ${width} E2 writes`, log.writes.slice(before));
    show(`M ${width} E2 toasts`, await toasts(page));
    show(`M ${width} E2 old card`, await cardText(page, 'AQ-093'));
    const made = /docNo (AQ-\d+)/.exec(log.writes.slice(before).join(' '))?.[1];
    if (made) show(`M ${width} E2 new card`, await cardText(page, made));
    show(`M ${width} E2 head`, await head(page));
  }, page);
  await step('A all orchards', async () => {
    show(`M ${width} A switcher before`, await switcher(page));
    await page.locator('button[aria-label*=": Quba Bağı"]').first().click();
    await page.getByRole('menuitemradio', { name: /Bütün bağlar/ }).first().click();
    await page.waitForLoadState('networkidle');
    await wait(page, 1500);
    show(`M ${width} A switcher`, await switcher(page));
    await toWork(page, log, `M ${width} A AQ-003 Quba`, 'AQ-003', { farm: 'Quba Bağı' });
    show(`M ${width} A switcher after`, await switcher(page));
  }, page);
  show(`M ${width} contract`, log.contract);
  show(`M ${width} parse`, log.parse);
  for (const email of ['aqronom@shoomla.az', 'menecer@shoomla.az']) {
    const other = await openAs(email);
    await step(`R ${email}`, async () => {
      await nav(other.page, 'Aqronomluq');
      show(`M ${width} R ${email} AG6 buttons`, await ev(other.page, () => [...document.querySelectorAll('ul[aria-label="Aqronom tövsiyələri"] > li')].map((li) => `${li.querySelector('[data-docno]')?.innerText}: ${[...li.querySelectorAll('button')].map((b) => b.innerText.trim()).join(', ')}`).filter((t) => !t.endsWith(': '))));
    }, other.page);
    await other.context.close();
  }
}
await browser.close();
