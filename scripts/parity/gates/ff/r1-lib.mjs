// FF group gate round 1 (checker): shared helpers for r1-mock.mjs / r1-roles.mjs / r1-backend.mjs. Writes no repo file.
import { go, show, wait } from '../bg5/lib.mjs';

export const LINE = 'Təchizatçısız';
export const CARD = 'Verəcək — kənar';
// Keep the mock module URLs in the resource timing list (the dev server loads hundreds of modules).
export const INIT = () => performance.setResourceTimingBufferSize(10000);

/** Run `fn(db, event)` inside the page against the page's own mock db (the instance the MSW handlers read). */
export const inDb = (p, body, arg) =>
  p.evaluate(
    async ({ body, arg }) => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const dbUrl = names.find((n) => /\/src\/mocks\/db\.ts(\?|$)/.test(n));
      const finUrl = names.find((n) => /\/src\/mocks\/finance\.ts(\?|$)/.test(n));
      if (!dbUrl || !finUrl) return 'module url not listed';
      const { db } = await import(dbUrl);
      const { event } = await import(finUrl);
      // eslint-disable-next-line no-new-func
      return new Function('db', 'event', 'arg', body)(db, event, arg);
    },
    { body, arg },
  );

/** Seed party-less OWED CAPEX events `[farmId, docNo, amount]` (a tara purchase on credit without a supplier). */
export const seed = (p, rows) =>
  inDb(
    p,
    `db.financeEvents = [...arg.map(([farmId, docNo, amount]) => event({ farmId, docNo, kind: 'CAPEX',
      categoryId: 'fc-f1-well-water', amount, payment: 'OWED', partyId: null, note: 'Gate FF r1 ' + docNo,
      assignedById: 'emp-f1-1' })), ...db.financeEvents]; return db.financeEvents.length;`,
    rows,
  );

export const kassa = async (p) => {
  await go(p, '/');
  await go(p, '/finance?tab=cash');
  await wait(p, 700);
  await p.getByRole('button', { name: new RegExp(`^${CARD}`) }).first().click();
  await wait(p, 1300);
};

/** The «Verəcək — kənar» card's text (smallest button holding the label). */
export const cardOf = (p) =>
  p.evaluate((label) => {
    const hits = [...document.querySelectorAll('main button')].filter((b) => b.innerText.includes(label));
    hits.sort((a, b) => a.innerText.length - b.innerText.length);
    return hits[0]?.innerText.replace(/\s+/g, ' ').trim() ?? 'none';
  }, CARD);

/** Every payables row: name, chip, amount, amount right edge, visible «Ödə»; plus the line's hidden parts. */
export const rows = (p) =>
  p.evaluate((LINE) => {
    const head = [...document.querySelectorAll('main h3')].find((h) => h.innerText.startsWith('Verəcək'));
    const sec = head?.closest('section');
    if (!sec) return { section: false };
    const all = [...sec.querySelectorAll('[data-row]')];
    const r = (el) => Math.round(el.getBoundingClientRect().right * 10) / 10;
    const out = all.map((row) => {
      const name = row.children[0].children[0].childNodes[0]?.textContent?.trim();
      const chip = row.children[0].children[1]?.firstElementChild?.innerText.trim();
      const amt = row.children[1];
      const pay = [...row.querySelectorAll('button')].filter((b) => getComputedStyle(b).visibility !== 'hidden');
      return `${name} | ${chip} | ${amt.innerText.trim()} | right ${r(amt)} | visibleBtn ${pay.map((b) => b.innerText.trim()).join('+') || 0}`;
    });
    const line = all.find((row) => row.children[0].children[0].innerText.trim() === LINE);
    let lineInfo = null;
    if (line) {
      const btns = [...line.querySelectorAll('button')];
      lineInfo = {
        index: `${all.indexOf(line) + 1} of ${all.length}`,
        buttonsInDom: btns.length,
        btnVisibility: btns.map((b) => `${getComputedStyle(b).visibility} inertAncestor=${Boolean(b.closest('[inert]'))} w=${Math.round(b.getBoundingClientRect().width)}`),
        wrappers: [...line.children].slice(2).map((c) => `${c.tagName} display=${getComputedStyle(c).display} aria-hidden=${c.getAttribute('aria-hidden')} inert=${c.inert}`),
        lineBox: `${Math.round(line.getBoundingClientRect().width)}x${Math.round(line.getBoundingClientRect().height)}`,
      };
    }
    const empty = sec.innerText.includes('Seçilmiş bağda açıq verəcək yoxdur.');
    const chips = [...sec.querySelectorAll('button[aria-pressed]')].map((b) => `${b.innerText.trim()}${b.getAttribute('aria-pressed') === 'true' ? '*' : ''}`);
    return { rows: out, line: lineInfo, emptyText: empty, chips };
  }, LINE);

/** Click where the hidden «Ödə» copy sits; then the dialogs open and what the point hits. */
export const clickHidden = async (p) => {
  const at = await p.evaluate((LINE) => {
    const line = [...document.querySelectorAll('main [data-row]')].find((row) => row.children[0].children[0].innerText.trim() === LINE);
    const b = line?.querySelector('button');
    if (!b) return null;
    const r = b.getBoundingClientRect();
    if (!r.width) return null;
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const hit = document.elementFromPoint(x, y);
    return { x, y, hit: `${hit?.tagName} ${hit === b || b.contains(hit) ? 'the hidden button' : 'other'}` };
  }, LINE);
  if (!at) return 'no hidden button box';
  await p.mouse.click(at.x, at.y);
  await wait(p, 600);
  const dialogs = await p.locator('[role="dialog"], [role="alertdialog"]').count();
  if (dialogs) await p.keyboard.press('Escape');
  return `${at.hit}; dialogs after click ${dialogs}`;
};

/** Tab through the section from its first chip; every focus stop that is inside the line row. */
export const tabStops = async (p) => {
  await p.evaluate(() => {
    const head = [...document.querySelectorAll('main h3')].find((h) => h.innerText.startsWith('Verəcək'));
    head?.closest('section')?.querySelector('button[aria-pressed]')?.focus();
  });
  const stops = [];
  for (let i = 0; i < 60; i += 1) {
    await p.keyboard.press('Tab');
    const s = await p.evaluate((LINE) => {
      const a = document.activeElement;
      const line = [...document.querySelectorAll('main [data-row]')].find((row) => row.children[0].children[0].innerText.trim() === LINE);
      const sec = a?.closest('section');
      return { inLine: Boolean(line?.contains(a)), inSection: Boolean(sec?.querySelector('h3')?.innerText.startsWith('Verəcək')), t: (a?.innerText || a?.getAttribute('aria-label') || '').trim().slice(0, 30) };
    }, LINE);
    if (s.inLine) stops.push(`IN LINE: ${s.t}`);
    if (!s.inSection) {
      stops.push(`left section at «${s.t}» after ${i + 1} tabs`);
      break;
    }
  }
  return stops;
};

/** The line row's accessibility tree (Playwright aria snapshot). */
export const ariaOfLine = async (p) => {
  const row = p.locator('main [data-row]').filter({ hasText: LINE });
  return (await row.count()) ? (await row.first().ariaSnapshot()).replace(/\n/g, ' / ') : 'no line';
};

export const report = async (p, tag) => {
  show(`${tag} card`, await cardOf(p));
  show(`${tag} rows`, await rows(p));
  show(`${tag} overflow`, await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
};
