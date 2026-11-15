// Gate RP round 1, prototype side (owner data): detail relation block, delete dialog states with computed styles,
// Escape / outside click, double click on a free «Sil», «Bütün bağlar» list (order, banner, searches, dimming of an
// inactive party, detail buttons), at one width.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gate-registry-parties-rp/proto-gate.mjs [width] [email]
import { chromium, log, openProto, settle } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3];
const phone = width < 820;
const browser = await chromium.launch();

const isOverlay = (d) =>
  getComputedStyle(d).position === 'fixed' && /rgba\(15, 23, 42, 0\.5\)/.test(getComputedStyle(d).backgroundColor);
const overlayCount = (p) =>
  p.evaluate(
    (src) => [...document.querySelectorAll('div')].filter(new Function(`return ${src}`)()).length,
    isOverlay.toString(),
  );
const waitOverlays = (p, n) =>
  p.waitForFunction(
    ([src, n]) => [...document.querySelectorAll('div')].filter(new Function(`return ${src}`)()).length === n,
    [isOverlay.toString(), n],
  );

/** The top overlay card: text, box, and the styles the inventories cite. */
const cardDump = (p) =>
  p.evaluate((src) => {
    const ov = [...document.querySelectorAll('div')].filter(new Function(`return ${src}`)()).at(-1);
    if (!ov) return null;
    const card = ov.firstElementChild;
    const st = window.__st;
    const byText = (re) =>
      [...card.querySelectorAll('div,span')].find((e) => re.test(e.textContent) && e.children.length <= 3 && e.offsetParent);
    const caption = [...card.querySelectorAll('div')].find((e) => /^Əlaqəli qeydlər/i.test(e.textContent.trim()) && !e.children.length);
    const relRow = caption?.nextElementSibling;
    const boxes = [...card.querySelectorAll('div')].filter((e) => /border/.test(e.getAttribute('style') ?? '') && /10px 13px/.test(e.getAttribute('style') ?? ''));
    return {
      box: st(card).box,
      text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      relBlock: caption && st(caption.parentElement),
      caption: caption && { ...st(caption), ls: getComputedStyle(caption).letterSpacing, tt: getComputedStyle(caption).textTransform },
      relRow: relRow && st(relRow),
      relKey: relRow && st(relRow.children[0]),
      relVal: relRow && st(relRow.children[1]),
      stateBoxes: boxes.map((b) => ({
        box: st(b),
        icon: b.querySelector('svg,i') && { ...st(b.querySelector('svg,i')), stroke: getComputedStyle(b.querySelector('svg,i')).stroke },
        text: st(b.querySelector('span')),
        strong: b.querySelector('b') && st(b.querySelector('b')),
      })),
      free: (() => {
        const e = byText(/^Heç bir qeyddə/);
        return e && st(e);
      })(),
      lead: (() => {
        const e = byText(/siyahısından silinəcək/);
        return e && st(e);
      })(),
      buttons: [...card.querySelectorAll('button')]
        .filter((b) => b.offsetParent)
        .map((b) => ({ t: b.innerText.trim() || b.title || 'x', ...st(b) })),
    };
  }, isOverlay.toString());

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
  await subItem.dispatchEvent('click');
  await p.locator('main', { hasText: sub }).first().waitFor();
  if (phone) await p.mouse.click(380, 600).catch(() => {});
  await settle(p);
}

async function pickFarm(p, name) {
  await p.locator('button').filter({ hasText: /Quba Bağı|Şamaxı|Bütün bağlar|Test/ }).first().click();
  const option = p.getByText(name, { exact: true }).last();
  await option.waitFor();
  await option.click();
  await p.locator('button').filter({ hasText: name }).first().waitFor();
  await settle(p);
}

const rowsOf = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main table tbody tr')].map((r) => ({
      cells: [...r.cells].map((c) => c.innerText.trim().replace(/\n/g, ' ')).join(' | '),
      opacity: getComputedStyle(r).opacity,
    })),
  );
const head = (p) =>
  p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 6));

async function openRowDetail(p, i) {
  const n = await overlayCount(p);
  await p.locator('main table tbody tr').nth(i).locator('td').first().click();
  await waitOverlays(p, n + 1);
  await settle(p);
}
async function closeTop(p) {
  const n = await overlayCount(p);
  const cancel = p.locator('button:visible').filter({ hasText: /^Ləğv et$/ }).last();
  if (await cancel.isVisible().catch(() => false)) await cancel.click();
  else
    await p.evaluate((src) => {
      const ov = [...document.querySelectorAll('div')].filter(new Function(`return ${src}`)()).at(-1);
      ov?.firstElementChild.querySelector('button').click();
    }, isOverlay.toString());
  await waitOverlays(p, n - 1);
}
/** Escape and a click on the backdrop corner: does the top overlay stay? */
async function dismissProbe(p) {
  const n = await overlayCount(p);
  await p.keyboard.press('Escape');
  await settle(p);
  const afterEsc = await overlayCount(p);
  if (afterEsc === n) {
    await p.mouse.click(5, 5);
    await settle(p);
  }
  return { before: n, afterEscape: afterEsc, afterOutside: await overlayCount(p) };
}

try {
  const p = await openProto(browser, width, { email });
  log('user', email ?? 'sahib (default)');
  if (!phone) {
    // Quba Bağı: one party per delete state, styles measured
    for (const [sub, idx] of [
      ['Müştərilər', [0, 2]],
      ['Təchizatçılar', [5]],
      ['Torpaq sahibləri', [0]],
    ]) {
      await goReg(p, sub);
      log(`L ${sub} head`, await head(p));
      for (const i of idx) {
        await openRowDetail(p, i);
        log(`D ${sub} #${i}`, await cardDump(p));
        if (sub === 'Müştərilər' && i === 0) log('D dismiss', await dismissProbe(p));
        const del = p.locator('button:visible').filter({ hasText: /^Sil$/ }).last();
        if (await del.isVisible().catch(() => false)) {
          await del.click();
          await p.getByText('Silinsin?').waitFor();
          await settle(p);
          log(`X ${sub} #${i}`, await cardDump(p));
          log(`X ${sub} #${i} overlays (detail closed when 1)`, await overlayCount(p));
          if (sub === 'Müştərilər' && i === 0) {
            log('X dismiss', await dismissProbe(p));
            // blocked «Sil» click: nothing happens
            await p.locator('button:visible').filter({ hasText: /^Sil$/ }).last().click({ force: true });
            await settle(p);
            log('X blocked click overlays', await overlayCount(p));
          }
          await closeTop(p);
        } else await closeTop(p);
      }
    }
    // a real delete of the free supplier «Test» (Quba) with a double click: one delete, one toast
    await goReg(p, 'Təchizatçılar');
    const before = await rowsOf(p);
    await openRowDetail(p, 5);
    await p.locator('button:visible').filter({ hasText: /^Sil$/ }).last().click();
    await p.getByText('Silinsin?').waitFor();
    await p.locator('button:visible').filter({ hasText: /^Sil$/ }).last().dblclick({ force: true }).catch(() => {});
    await settle(p);
    log('del dbl rows before/after', [before.length, (await rowsOf(p)).length]);
    log('del toast', await p.evaluate(() => document.body.innerText.match(/[^\n]*silindi[^\n]*/g)));
    // deactivate Bakı Marketləri ASC on Quba (switch), then «Bütün bağlar»
    await goReg(p, 'Müştərilər');
    const sw = p.locator('main table tbody tr').first().locator('button[title^="Aktivdir"]').first();
    if (await sw.count()) {
      await sw.click();
      await settle(p);
      log('after switch overlays', await overlayCount(p));
      if (await overlayCount(p)) log('switch confirm', await cardDump(p));
    }
    log('Quba rows after switch', await rowsOf(p));
  }
  await pickFarm(p, 'Bütün bağlar');
  for (const sub of ['Müştərilər', 'Təchizatçılar', 'Torpaq sahibləri']) {
    await goReg(p, sub);
    log(`A ${sub} head`, await head(p));
    if (phone) {
      log(
        `A ${sub} cards`,
        await p.evaluate(() =>
          [...document.querySelectorAll('main div')]
            .filter((d) => d.style.cursor === 'pointer' && d.innerText.includes('\n'))
            .slice(0, 4)
            .map((d) => `${d.innerText.replace(/\n/g, ' / ')} | ${window.__st(d).box} | op ${getComputedStyle(d).opacity}`),
        ),
      );
    } else log(`A ${sub} rows`, await rowsOf(p));
    if (sub === 'Müştərilər') {
      log(
        'A banner',
        await p.evaluate(() => {
          const el = [...document.querySelectorAll('main div')].find(
            (d) => d.innerText.startsWith('Bütün bağlar — yalnız baxış') && d.children.length <= 3,
          );
          return el && { box: window.__st(el), text: window.__st(el.querySelector('span')), b: window.__st(el.querySelector('b')), icon: window.__st(el.querySelector('svg,i')) };
        }),
      );
      const search = p.locator('main input:visible').first();
      for (const q of ['test', 'şamaxı', 'Şamaxı', 'hərəkət', 'hüquqi', '52 399', 'quba']) {
        await search.fill(q);
        await settle(p);
        log(
          `A search «${q}»`,
          await p.evaluate(() => ({
            sub: document.querySelector('main').innerText.split('\n').filter(Boolean)[1],
            rows: [...document.querySelectorAll('main table tbody tr')].map((r) => r.cells[0]?.innerText.trim()),
            cards: [...document.querySelectorAll('main div')].filter((d) => d.style.cursor === 'pointer' && d.innerText.includes('\n')).length,
          })),
        );
      }
      await search.fill('');
      await settle(p);
      if (!phone) {
        await openRowDetail(p, 0);
        log('A detail #0', await cardDump(p));
        log('A detail dismiss', await dismissProbe(p));
        if (await overlayCount(p)) await closeTop(p);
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
