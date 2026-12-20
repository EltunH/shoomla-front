// Clickable rows audit, group ops (Materials + Field Work). Usage: node scripts/parity/clickable/ops-check.mjs
// Needs the app dev server on http://localhost:5173 (MSW). Writes scripts/parity/clickable/out/ops-check.txt.
// For each list: open it, take the first row / card, click with page.mouse at the centre of a part that is NOT the
// name, record the cursor under the pointer and whether the expected thing opened.
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const az = JSON.parse(readFileSync(join(here, '../../../src/shared/i18n/locales/az.json'), 'utf8'));
const T = {
  balanceTitle: az.materials.tara.balance.rowTitle,
  typeTitle: az.materials.tara.types.rowTitle,
  staffTitle: az.fieldWork.attendance.staffOpen,
};
const BASE = 'http://localhost:5173';
const lines = [];
const log = (s) => {
  lines.push(s);
};

/** Marks the target with data-ck and returns its centre plus what sits under that point. */
async function probe(page, finder, arg) {
  const handle = await page.evaluateHandle(finder, arg);
  const el = handle.asElement();
  if (!el) return null;
  return el.evaluate((node) => {
    node.scrollIntoView({ block: 'center' });
    const r = node.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const hit = document.elementFromPoint(x, y);
    const owner = hit?.closest('button,a,tr,[role="button"]');
    return {
      x,
      y,
      text: (node.textContent || '').trim().slice(0, 40),
      hit: hit ? hit.tagName.toLowerCase() : 'none',
      owner: owner ? owner.tagName.toLowerCase() : 'none',
      cursor: hit ? getComputedStyle(hit).cursor : 'none',
    };
  });
}

async function check(page, id, label, width, finder, before, after, arg = null) {
  try {
    const p = await probe(page, finder, arg);
    if (!p) {
      log(`${id} | ${label} | ${width} | target not found`);
      return;
    }
    const b = before ? await before() : null;
    await page.mouse.click(p.x, p.y);
    await page.waitForTimeout(600);
    const res = await after(b);
    log(
      `${id} | ${label} | ${width} | clicked «${p.text}» hit=${p.hit} owner=${p.owner} cursor=${p.cursor} | ${res}`,
    );
  } catch (error) {
    log(`${id} | ${label} | ${width} | error ${String(error).slice(0, 160)}`);
  }
}

const dialogOpen = (page) => async () => {
  const n = await page.getByRole('dialog').count();
  const title = n ? ((await page.getByRole('dialog').last().textContent()) || '').trim().slice(0, 50) : '';
  return n ? `OPENED dialog «${title}»` : 'NOTHING (no dialog)';
};
const closeDialogs = async (page) => {
  for (let i = 0; i < 3 && (await page.getByRole('dialog').count()); i += 1) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }
};

async function run(width) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(`${BASE}/materials`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.getByRole('heading', { name: 'Materiallar & Anbar' }).waitFor();
  await page.waitForTimeout(1500);

  // Category card «İnventar» (P:2912): click its description line.
  await check(
    page,
    'OPS-1',
    'stock category card',
    width,
    () =>
      [...document.querySelectorAll('button[aria-pressed]')]
        .find((b) => b.textContent.includes('İnventar'))
        ?.querySelector('span span span:nth-of-type(2)'),
    null,
    async () => {
      const v = await page.locator('button[aria-pressed]', { hasText: 'İnventar' }).first().getAttribute('aria-pressed');
      if (v === 'true') await page.locator('button[aria-pressed]', { hasText: 'İnventar' }).first().click();
      return v === 'true' ? 'OPENED (card active)' : 'NOTHING';
    },
  );
  // State card «Anbarda» (P:2948).
  await check(
    page,
    'OPS-2',
    'stock state card',
    width,
    () => {
      const b = [...document.querySelectorAll('button[aria-pressed]')].find((x) => x.textContent.includes('Anbarda'));
      return b?.querySelector('.tnum') || b?.lastElementChild;
    },
    null,
    async () => {
      const loc = page.locator('button[aria-pressed]', { hasText: 'Anbarda' }).first();
      const v = await loc.getAttribute('aria-pressed');
      if (v === 'true') await loc.click();
      return v === 'true' ? 'OPENED (card active)' : 'NOTHING';
    },
  );
  // Material row (P:2981): click the last figure of the first row.
  await check(
    page,
    'OPS-3',
    'stock material row',
    width,
    () => {
      const btn = document.querySelector('button.absolute.inset-0[aria-expanded]');
      const row = btn?.parentElement;
      return row ? row.lastElementChild : null;
    },
    null,
    async () => {
      const v = await page.locator('button.absolute.inset-0[aria-expanded]').first().getAttribute('aria-expanded');
      return v === 'true' ? 'OPENED (row expanded)' : 'NOTHING';
    },
  );
  // Machine mirror row (P:2931): open «Texnika», click the sub line of the first machine.
  await page.locator('button[aria-pressed]', { hasText: 'Texnika' }).first().click();
  await page.waitForTimeout(800);
  await check(
    page,
    'OPS-4',
    'stock machine mirror row',
    width,
    () => {
      const a = document.querySelector('a[href$="/machinery"]:not(nav a)');
      return a?.querySelector('span.min-w-0 > span:last-child') || a?.lastElementChild;
    },
    null,
    async () => (page.url().includes('/machinery') ? `OPENED ${page.url()}` : `NOTHING (${page.url()})`),
  );

  // Tara tab.
  await page.goto(`${BASE}/materials`);
  await page.getByRole('heading', { name: 'Materiallar & Anbar' }).waitFor();
  await page.getByRole('button', { name: 'Tara', exact: true }).click();
  await page.waitForTimeout(1500);
  await check(
    page,
    'OPS-5',
    'tara balance row',
    width,
    (title) => {
      const b = [...document.querySelectorAll(`li > button[title="${title}"]`)][0];
      return b?.lastElementChild;
    },
    null,
    dialogOpen(page),
    T.balanceTitle,
  );
  await closeDialogs(page);
  await check(
    page,
    'OPS-6',
    'tara type row',
    width,
    (title) => {
      const b = document.querySelector(`li > button.absolute[title="${title}"]`);
      return b?.parentElement?.children[3];
    },
    null,
    dialogOpen(page),
    T.typeTitle,
  );
  await closeDialogs(page);
  await check(
    page,
    'OPS-7',
    'tara journal row',
    width,
    () => document.querySelector('tr[tabindex="0"][title] td:nth-child(3)'),
    null,
    dialogOpen(page),
  );
  await closeDialogs(page);

  // Field work journal (P:1398).
  await page.goto(`${BASE}/field-work`);
  await page.getByLabel('Başlanğıc tarixi').fill('2026-10-01');
  await page.waitForTimeout(2000);
  await check(
    page,
    'OPS-8',
    'field work journal row',
    width,
    () => {
      const tr = document.querySelector('tbody tr.cursor-pointer');
      if (!tr) return null;
      return [...tr.children].find((td, i) => i >= 2 && !td.querySelector('button,a') && td.textContent.trim());
    },
    null,
    dialogOpen(page),
  );
  await closeDialogs(page);

  // Attendance staff row (P:1295) and the entry row of its modal (P:1350).
  await page.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
  await page.waitForTimeout(1500);
  // October 2026 holds the seed's lines; find a staff row whose modal lists entries.
  await page.locator('#attendance-month').fill('2026-10');
  await page.waitForTimeout(1500);
  const staffN = await page.locator(`button[title="${T.staffTitle}"]`).count();
  let done9 = false;
  for (let i = 0; i < Math.min(staffN, 10); i += 1) {
    await check(
      page,
      'OPS-9',
      `attendance staff row #${i}`,
      width,
      ({ title, i: k }) => document.querySelectorAll(`button[title="${title}"]`)[k]?.children[1],
      null,
      dialogOpen(page),
      { title: T.staffTitle, i },
    );
    const hasEntry = await page.evaluate(() => {
      const d = [...document.querySelectorAll('[role="dialog"]')].pop();
      return !!d && [...d.querySelectorAll('button.min-h-11')].some((x) => x.querySelector('.tnum'));
    });
    if (hasEntry) {
      await check(
        page,
        'OPS-10',
        'attendance staff modal entry row',
        width,
        () => {
          const d = [...document.querySelectorAll('[role="dialog"]')].pop();
          const b = d && [...d.querySelectorAll('button.min-h-11')].find((x) => x.querySelector('.tnum'));
          return b?.querySelector('.tnum');
        },
        async () => ((await page.getByRole('dialog').last().textContent()) || '').trim().slice(0, 40),
        async (b) => {
          const now = ((await page.getByRole('dialog').last().textContent()) || '').trim().slice(0, 40);
          return now !== b ? `OPENED (dialog now «${now}»)` : 'NOTHING (same dialog)';
        },
      );
      done9 = true;
      break;
    }
    await closeDialogs(page);
  }
  if (!done9) log(`OPS-10 | attendance staff modal entry row | ${width} | no staff with entries in 2026-10`);
  await closeDialogs(page);
  await browser.close();
}

for (const w of [1280, 390]) await run(w);
mkdirSync(join(here, 'out'), { recursive: true });
writeFileSync(join(here, 'out/ops-check.txt'), `${lines.join('\n')}\n`);
console.log(`done ${lines.length} lines`);
