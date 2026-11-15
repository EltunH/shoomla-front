// Gate RP round 1, app side (MSW mock): the counterpart of proto-gate.mjs - detail relation block, delete dialog states
// with computed styles, Escape / outside click, blocked click, the edit modal «Sil» path, a double-clicked free delete
// (DELETE requests counted), «Bütün bağlar» (order, banner, searches, detail, a delete in Quba seen from the cached
// «Bütün bağlar» list), at one width.
// Usage: node scripts/parity/gate-registry-parties-rp/app-gate.mjs [width] [email]
import { chromium, log, openApp, settle } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const phone = width < 820;
const browser = await chromium.launch();

const dialogs = (p) => p.locator('[role="dialog"], [role="alertdialog"]').count();
const dump = (p) =>
  p.evaluate(() => {
    const st = window.__st;
    const d = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].at(-1);
    if (!d) return null;
    const caption = [...d.querySelectorAll('p')].find((e) => /canlı|live/i.test(e.textContent));
    const relRow = caption?.nextElementSibling?.firstElementChild;
    const callouts = [...d.querySelectorAll('div')].filter((e) => getComputedStyle(e).borderTopWidth === '1px' && /10px 13px|13px/.test(getComputedStyle(e).paddingLeft));
    const free = [...d.querySelectorAll('p')].find((e) => /sərbəst silinir/.test(e.textContent));
    const lead = [...d.querySelectorAll('p')].find((e) => /siyahısından silinəcək/.test(e.textContent));
    return {
      role: d.getAttribute('role'),
      box: st(d).box,
      text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      relBlock: caption && st(caption.parentElement),
      caption: caption && { ...st(caption), ls: getComputedStyle(caption).letterSpacing, tt: getComputedStyle(caption).textTransform },
      relRow: relRow && st(relRow),
      relKey: relRow && st(relRow.children[0]),
      relVal: relRow && st(relRow.children[1]),
      stateBoxes: callouts.map((b) => ({
        box: st(b),
        icon: b.querySelector('svg') && { ...st(b.querySelector('svg')), stroke: getComputedStyle(b.querySelector('svg')).stroke },
        text: st(b.querySelector('p') ?? b.lastElementChild),
        strong: b.querySelector('strong') && st(b.querySelector('strong')),
      })),
      free: free && st(free),
      lead: lead && st(lead),
      buttons: [...d.querySelectorAll('button')]
        .filter((b) => b.offsetParent)
        .map((b) => ({ t: b.innerText.trim() || b.getAttribute('aria-label') || 'x', dis: b.disabled, ...st(b) })),
    };
  });

async function pickFarm(p, name) {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await settle(p);
}
const rows = (p) =>
  p.evaluate(
    (phone) =>
      phone
        ? [...document.querySelectorAll('main ul li')].map((li) => `${li.innerText.replace(/\n/g, ' / ')} | ${window.__st(li).box} | op ${getComputedStyle(li).opacity}`)
        : [...document.querySelectorAll('main table tbody tr')].map(
            (r) => `${[...r.cells].map((c) => c.innerText.trim()).join(' | ')} | op ${getComputedStyle(r).opacity}`,
          ),
    phone,
  );
const head = (p) => p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 8));

async function openRow(p, name) {
  const target = phone
    ? p.locator('main ul li button.text-start', { hasText: name }).first()
    : p.locator('main table tbody tr', { hasText: name }).first().getByRole('button').first();
  await target.click();
  await p.getByRole('dialog').waitFor();
  await settle(p);
}
async function dismissProbe(p) {
  const before = await dialogs(p);
  await p.keyboard.press('Escape');
  await settle(p);
  const afterEscape = await dialogs(p);
  if (afterEscape === before) {
    await p.mouse.click(5, 5);
    await settle(p);
  }
  return { before, afterEscape, afterOutside: await dialogs(p) };
}
async function closeAll(p) {
  for (let i = 0; i < 3 && (await dialogs(p)); i += 1) {
    const cancel = p.getByRole('button', { name: /^(Ləğv et|Bağla)$/ }).last();
    if (await cancel.isVisible().catch(() => false)) await cancel.click();
    else await p.keyboard.press('Escape');
    await settle(p);
  }
}

let deletes = 0;
try {
  const p = await openApp(browser, '/registry/customers', width, email);
  p.on('request', (r) => {
    if (r.method() === 'DELETE' && r.url().includes('/parties/')) deletes += 1;
  });
  await p.locator(phone ? 'main ul li' : 'main table tbody tr').first().waitFor();
  log('user', email);
  // prime the «Bütün bağlar» list cache first (stale-list check below)
  await pickFarm(p, 'Bütün bağlar');
  log('A customers (primed) rows', await rows(p));
  await pickFarm(p, 'Quba Bağı');
  for (const [seg, names] of [
    ['customers', ['Bakı Marketləri ASC', 'Fermer Kooperativi', 'Aaf Meyvə MMC']],
    ['suppliers', ['AgroKimya MMC', 'Yara Azerbaijan']],
    ['landowners', ['Quba Bələdiyyəsi']],
  ]) {
    if (seg !== 'customers') {
      await p.goto(`http://localhost:5173/registry/${seg}`);
      await p.locator(phone ? 'main ul li' : 'main table tbody tr').first().waitFor();
      await settle(p);
    }
    log(`L ${seg} head`, await head(p));
    log(`L ${seg} rows`, await rows(p));
    for (const name of names) {
      await openRow(p, name);
      log(`D ${seg} ${name}`, await dump(p));
      if (name === 'Bakı Marketləri ASC') {
        log('D dismiss', await dismissProbe(p));
        if (!(await dialogs(p))) await openRow(p, name);
      }
      const del = p.getByRole('dialog').getByRole('button', { name: /^Sil$/ });
      if (await del.isVisible().catch(() => false)) {
        await del.click();
        await p.getByText('Silinsin?').waitFor();
        await settle(p);
        log(`X ${seg} ${name}`, await dump(p));
        log(`X ${seg} ${name} dialogs`, await dialogs(p));
        if (name === 'Bakı Marketləri ASC') {
          log('X dismiss', await dismissProbe(p));
          if (!(await dialogs(p))) {
            await openRow(p, name);
            await p.getByRole('dialog').getByRole('button', { name: /^Sil$/ }).click();
            await p.getByText('Silinsin?').waitFor();
            await settle(p);
          }
          await p.getByRole('button', { name: /^Sil$/ }).last().click({ force: true }).catch((e) => log('blocked click', String(e).slice(0, 80)));
          await settle(p);
          log('X blocked click dialogs / deletes', [await dialogs(p), deletes]);
        }
      }
      await closeAll(p);
    }
  }
  // edit modal «Sil» path (customers, Fermer Kooperativi)
  await p.goto('http://localhost:5173/registry/customers');
  await p.locator(phone ? 'main ul li' : 'main table tbody tr').first().waitFor();
  await settle(p);
  if (!phone) {
    await p.getByRole('button', { name: 'Redaktə et: Fermer Kooperativi' }).click();
    await p.getByRole('dialog').waitFor();
    await settle(p);
    await p.getByRole('dialog').getByRole('button', { name: /^Sil$/ }).click();
    await p.getByText('Silinsin?').waitFor();
    await settle(p);
    log('E edit «Sil»', await dump(p));
    await closeAll(p);
  }
  // prime the «Bütün bağlar» cache again (a goto reloads the app), then the free delete with a double click
  await pickFarm(p, 'Bütün bağlar');
  await p.locator(phone ? 'main ul li' : 'main table tbody tr').first().waitFor();
  log('A primed again, Araz listed', (await rows(p)).some((r) => r.includes('Araz Market')));
  await pickFarm(p, 'Quba Bağı');
  await p.locator(phone ? 'main ul li' : 'main table tbody tr').first().waitFor();
  const before = (await rows(p)).length;
  await openRow(p, 'Araz Market ASC');
  await p.getByRole('dialog').getByRole('button', { name: /^Sil$/ }).click();
  await p.getByText('Silinsin?').waitFor();
  await settle(p);
  await p.getByRole('dialog').getByRole('button', { name: /^Sil$/ }).dblclick();
  await p.waitForFunction(() => !document.querySelector('[role="dialog"]'));
  await settle(p);
  log('del dbl rows before/after, DELETE requests', [before, (await rows(p)).length, deletes]);
  log('del toast', await p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast], [role="status"]')].map((t) => t.innerText)));
  // back to «Bütün bağlar» within the 30 s stale time: is the deleted party still listed?
  await pickFarm(p, 'Bütün bağlar');
  await p.locator(phone ? 'main ul li' : 'main table tbody tr').first().waitFor();
  const all = await rows(p);
  log('A after Quba delete: Araz still listed', all.some((r) => r.includes('Araz Market')));
  log('A customers head', await head(p));
  log('A customers rows', all);
  log(
    'A banner',
    await p.evaluate(() => {
      const el = [...document.querySelectorAll('main div')].find((d) => d.innerText.startsWith('Bütün bağlar — yalnız baxış') && d.children.length <= 3);
      return el && { box: window.__st(el), text: window.__st(el.querySelector('p') ?? el), b: window.__st(el.querySelector('strong')), icon: window.__st(el.querySelector('svg')), iconName: el.querySelector('svg')?.getAttribute('class') };
    }),
  );
  const search = p.locator('main').getByRole('searchbox').first();
  for (const q of ['test', 'şamaxı', 'hərəkət', 'hüquqi', 'quba']) {
    await search.fill(q);
    await settle(p);
    await p.waitForLoadState('networkidle');
    log(`A search «${q}»`, { sub: (await head(p))[1], rows: (await rows(p)).map((r) => r.split(' | ')[0]) });
  }
  await search.fill('');
  await settle(p);
  if (!phone) {
    await p.locator('main table tbody tr').first().getByRole('button').first().click();
    await p.getByRole('dialog').waitFor();
    await settle(p);
    log('A detail #0', await dump(p));
    log('A detail dismiss', await dismissProbe(p));
    await closeAll(p);
  } else {
    await p.locator('main ul li button.text-start').first().click();
    await p.getByRole('dialog').waitFor();
    await settle(p);
    log('A detail #0 (390)', await dump(p));
    await closeAll(p);
  }
  for (const seg of ['suppliers', 'landowners']) {
    await p.goto(`http://localhost:5173/registry/${seg}`);
    await settle(p);
    log(`A ${seg} head`, await head(p));
    log(`A ${seg} rows`, await rows(p));
  }
  log('overflow', await p.evaluate(() => `${document.documentElement.scrollWidth}/${innerWidth}`));
} catch (error) {
  console.error('FAILED', error);
  process.exitCode = 1;
} finally {
  await browser.close();
}
