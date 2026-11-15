// Group registry parties (AR-09 detail «Mənbə» / «Əlaqəli qeydlər», AR-10 delete usage states, AR-03 «Bütün bağlar»
// list): the prototype live, owner data. Map: wiki/prototype/Registry Parties Logic.md, Registry Logic.md §5-§6.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/registry-parties-g/proto-run.mjs [width]
// Writes nothing: every dialog is cancelled; the owner data file is only read. Waits on elements, never a fixed time.
import { chromium, openProto } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 820;
const log = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();

const OVERLAY = (p) =>
  p.evaluate(() => {
    const ov = [...document.querySelectorAll('div')]
      .filter(
        (d) =>
          getComputedStyle(d).position === 'fixed' &&
          /rgba\(15, 23, 42, 0\.5\)/.test(getComputedStyle(d).backgroundColor),
      )
      .at(-1);
    if (!ov) return null;
    const card = ov.firstElementChild;
    const r = card.getBoundingClientRect();
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      buttons: [...card.querySelectorAll('button')]
        .filter((b) => b.offsetParent)
        .map((b) => {
          const s = getComputedStyle(b);
          return `${b.innerText.trim() || b.title || 'x'}|${s.backgroundColor}|${s.color}|${s.cursor}`;
        }),
    };
  });
const waitOverlay = (p, open = true) =>
  p.waitForFunction(
    (open) =>
      [...document.querySelectorAll('div')].some(
        (d) =>
          getComputedStyle(d).position === 'fixed' &&
          /rgba\(15, 23, 42, 0\.5\)/.test(getComputedStyle(d).backgroundColor),
      ) === open,
    open,
  );

async function goReg(p, sub) {
  if (phone) {
    await p.locator('button:visible').first().click();
    await p.locator('.agri-nav', { hasText: 'Reyestr' }).waitFor();
  }
  const subItem = p.locator('aside div', { hasText: new RegExp(`^${sub}$`) }).last();
  if (!(await subItem.isVisible().catch(() => false))) {
    await p.locator('.agri-nav', { hasText: 'Reyestr' }).click();
    await subItem.waitFor();
  }
  // The sub-nav slides open under the rail rows; a real click is intercepted mid-animation, the handler is the same.
  await subItem.dispatchEvent('click');
  await p.locator('main table, main [style*="cursor: pointer"]').first().waitFor();
  await p.locator('main', { hasText: sub }).first().waitFor();
  if (phone) await p.mouse.click(380, 600).catch(() => {});
}

async function pickFarm(p, name) {
  await p
    .locator('button')
    .filter({ hasText: /Quba Bağı|Şamaxı|Bütün bağlar|Test/ })
    .first()
    .click();
  const option = p.getByText(name, { exact: true }).last();
  await option.waitFor();
  await option.click();
  await p.locator('button').filter({ hasText: name }).first().waitFor();
}

const tableDump = (p) =>
  p.evaluate(() => {
    const t = document.querySelector('main table');
    if (!t) return null;
    return {
      head: [...t.querySelectorAll('thead th')].map((th) => th.innerText.trim()),
      rows: [...t.querySelectorAll('tbody tr')].map((r) =>
        [...r.cells].map((c) => c.innerText.trim().replace(/\n/g, ' ')).join(' | '),
      ),
    };
  });
const mainHead = (p) =>
  p.evaluate(() => {
    const m = document.querySelector('main');
    return m.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 14);
  });

async function detailOf(p, rowIndex) {
  await p.locator('main table tbody tr').nth(rowIndex).locator('td').first().click();
  await waitOverlay(p, true);
  const d = await OVERLAY(p);
  return d;
}
async function closeOverlay(p) {
  const card = p.locator('div').filter({ has: p.locator('button') });
  await p
    .locator('button:visible')
    .filter({ hasText: /^Ləğv et$/ })
    .last()
    .click()
    .catch(async () => {
      // the detail × (no text) is the first button of the card
      await p.evaluate(() => {
        const ov = [...document.querySelectorAll('div')]
          .filter(
            (d) =>
              getComputedStyle(d).position === 'fixed' &&
              /rgba\(15, 23, 42, 0\.5\)/.test(getComputedStyle(d).backgroundColor),
          )
          .at(-1);
        ov?.firstElementChild.querySelector('button').click();
      });
    });
  void card;
  await waitOverlay(p, false);
}

try {
  const p = await openProto(browser, width);
  for (const [sub] of [['Müştərilər'], ['Təchizatçılar'], ['Torpaq sahibləri']]) {
    await goReg(p, sub);
    log(`L ${sub} head`, await mainHead(p));
    const table = await tableDump(p);
    log(`L ${sub} table`, table);
    if (phone || !table) continue;
    // AR-09 detail and AR-10 delete state of every row of the active farm
    for (let i = 0; i < table.rows.length; i += 1) {
      const d = await detailOf(p, i);
      log(`D ${sub} #${i}`, d);
      const del = p.locator('button:visible').filter({ hasText: /^Sil$/ }).last();
      if (await del.isVisible().catch(() => false)) {
        await del.click();
        await p.getByText('Silinsin?').waitFor();
        log(`X ${sub} #${i}`, await OVERLAY(p));
        await closeOverlay(p);
      } else {
        await closeOverlay(p);
      }
    }
  }
  // AR-03 «Bütün bağlar»
  await pickFarm(p, 'Bütün bağlar');
  for (const sub of ['Müştərilər', 'Təchizatçılar', 'Torpaq sahibləri']) {
    await goReg(p, sub);
    log(`A ${sub} head`, await mainHead(p));
    const table = await tableDump(p);
    log(`A ${sub} table`, table);
    if (phone) {
      log(
        `A ${sub} cards`,
        await p.evaluate(() =>
          [...document.querySelectorAll('main div')]
            .filter((d) => d.style.cursor === 'pointer' && d.innerText.includes('\n'))
            .slice(0, 6)
            .map((d) => {
              const r = d.getBoundingClientRect();
              return `${d.innerText.replace(/\n/g, ' / ')} | ${Math.round(r.width)}x${Math.round(r.height)}`;
            }),
        ),
      );
      continue;
    }
    if (table?.rows.length) {
      log(`A ${sub} detail #0`, await detailOf(p, 0));
      await closeOverlay(p);
      if (table.rows.length > 1) {
        log(`A ${sub} detail #1`, await detailOf(p, 1));
        await closeOverlay(p);
      }
    }
  }
  log('overflow', await p.evaluate(() => `${document.documentElement.scrollWidth}/${innerWidth}`));
} catch (error) {
  console.error('FAILED', error);
  process.exitCode = 1;
} finally {
  await browser.close();
}
