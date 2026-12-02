// Gate FX5 round 2: re-check of the G-4 fix (24f14398) live on the app (http://localhost:5173, MSW mock). Per import
// dialog that calls `checkImportCaps`: a small file sent and written; the JSON body calibrated so the write body
// (dryRun false) is exactly 100 KB (102 400 UTF-8 bytes): its dry run sent; one byte more stopped with no request;
// the same with 2-byte «ə» filler (about 51 000 characters); 20 001 rows → the row text. Bodies are measured from the
// request the page really sends (Playwright `postDataBuffer`). Step X: an exact-100 KB WRITE (many valid rows).
// Step M: the four catalogue mocks over / at the body cap by a direct fetch; the journal import (unchanged).
// Usage: timeout 280 node scripts/parity/gates/fx5/R2-caps.mjs [width] [dialog regex] > scripts/parity/gates/fx5/out/R2-caps-<width>-<tag>.txt
import { dialog, go, open, overflow, show, toastAfter, tr, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
const CAP = 100 * 1024;
const lines = (count, line) => Array.from({ length: count }, (_, index) => line(index)).join('\n');

const D = {
  materials: { path: '/registry/materials', route: 'materials', head: 'Ad;Vahid', row: (n) => `${n};kq`, small: 'R2 material' },
  workers: { path: '/registry/workers', route: 'worker-categories', head: 'Kateqoriya adı;Kişi ₼/gün;Qadın ₼/gün', row: (n) => `${n};5;5`, small: 'R2 kateqoriya' },
  varieties: { path: '/registry/varieties', route: 'varieties', head: 'Sort adı;Məhsul', row: (n) => `${n};Alma`, small: 'R2 sort' },
  tasks: { path: '/registry/tasks', route: 'task-types', head: 'Ad;Vahid', row: (n) => `${n};cərgə`, small: 'R2 iş növü' },
  customers: { path: '/registry/customers', route: 'parties', head: 'Ad', row: (n) => n, small: 'R2 müştəri' },
  suppliers: { path: '/registry/suppliers', route: 'parties', head: 'Ad', row: (n) => n, small: 'R2 təchizatçı' },
  landowners: { path: '/registry/landowners', route: 'parties', head: 'Ad', row: (n) => n, small: 'R2 torpaq sahibi' },
  stock: { path: '/materials', route: 'opening-stock', head: 'Material;Miqdar', row: (n) => `${n};1`, small: 'Karbamid' },
};

const browser = await launch();
async function page(path, email = 'sahib@shoomla.az') {
  const { page: p, log } = await open(browser, { email, width });
  const sent = [];
  p.on('response', (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/imports/') || r.request().method() !== 'POST') return;
    const buf = r.request().postDataBuffer();
    const text = buf ? buf.toString('utf8') : '';
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {}
    sent.push({ route: u.pathname.slice('/v1/imports/'.length), status: r.status(), bytes: buf ? buf.length : 0, dryRun: json?.dryRun, chars: json?.csv?.length ?? null });
  });
  await go(p, path);
  await wait(p, 700);
  return { p, log, sent };
}
const failureOf = (p) => dialog(p).getByText(/^Yoxlama alınmadı:/).textContent({ timeout: 300 }).catch(() => null);
const saveOf = async (p) => {
  const b = dialog(p).getByRole('button', { name: /^Yaz — / });
  return [await b.textContent().catch(() => null), await b.isEnabled().catch(() => null)];
};

/** Pastes `text`; waits for a new import POST answer or (after the debounce) a failure line; reports both. */
async function paste(p, sent, text) {
  const before = sent.length;
  await dialog(p).getByRole('textbox').first().evaluate((el, value) => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, text);
  const t0 = Date.now();
  await wait(p, 900);
  while (Date.now() - t0 < 25_000) {
    if (sent.length > before) break;
    if (Date.now() - t0 > 2500 && (await failureOf(p))) break;
    await wait(p, 250);
  }
  await wait(p, 900);
  const posts = sent.slice(before);
  // Wait for the preview to settle after a sent dry run.
  for (let i = 0; i < 40 && posts.length && !(await saveOf(p))[0]; i += 1) await wait(p, 250);
  return { posts, failure: await failureOf(p), save: await saveOf(p) };
}
const brief = (r) => ({
  posts: r.posts.map((x) => `${x.route} ${x.status} bytes=${x.bytes} dryRun=${x.dryRun} csvChars=${x.chars}`),
  failure: r.failure,
  save: r.save,
});
async function openImport(p, d) {
  const name = d.route === 'opening-stock' ? 'İmport' : 'İmport';
  await p.getByRole('button', { name, exact: true }).first().click();
  await wait(p, 600);
}

try {
  for (const [key, d] of Object.entries(D)) {
    if (only && !only.test(key)) continue;
    const tag = `${key} ${width}`;
    try {
      const { p, log, sent } = await page(d.path);
      // 1. A small file: sent and written.
      await openImport(p, d);
      let r = await paste(p, sent, `${d.head}\n${d.row(d.small)}`);
      show(`${tag} small dry run`, brief(r));
      const before = sent.length;
      await dialog(p).getByRole('button', { name: /^Yaz — / }).click().catch((e) => show(`${tag} small Yaz`, String(e).split('\n')[0]));
      show(`${tag} small toast`, await toastAfter(p));
      await wait(p, 800);
      show(`${tag} small write`, sent.slice(before).map((x) => `${x.route} ${x.status} bytes=${x.bytes} dryRun=${x.dryRun}`));
      show(`${tag} small dialogs after write`, await p.locator('[role="dialog"]').count());
      await wait(p, 4000);
      if (await p.locator('[role="dialog"]').count()) {
        await p.keyboard.press('Escape');
        await wait(p, 400);
      }
      // 2. Calibration and the exact cap (ASCII filler in the first cell).
      await openImport(p, d);
      r = await paste(p, sent, `${d.head}\n${d.row('z'.repeat(200))}`);
      const b0 = r.posts[0]?.bytes;
      show(`${tag} calib`, brief(r));
      if (!b0) throw new Error('no calibration post');
      // The check measures the write body (dryRun false): one byte more than the dry run sent (true).
      const pad = 200 + (CAP - (b0 + 1));
      r = await paste(p, sent, `${d.head}\n${d.row('z'.repeat(pad))}`);
      show(`${tag} exact (write body = dry run + 1 = ${CAP})`, brief(r));
      show(`${tag} exact overflow`, await overflow(p));
      r = await paste(p, sent, `${d.head}\n${d.row('z'.repeat(pad + 1))}`);
      show(`${tag} exact+1`, brief(r));
      // 3. Multi-byte: the same bytes in «ə» (2 bytes each), about half the characters.
      const mb = 'ə'.repeat(Math.floor(pad / 2)) + 'z'.repeat(pad % 2);
      r = await paste(p, sent, `${d.head}\n${d.row(mb)}`);
      show(`${tag} ə exact (chars ${mb.length})`, brief(r));
      r = await paste(p, sent, `${d.head}\n${d.row(`${mb}z`)}`);
      show(`${tag} ə exact+1`, brief(r));
      // 4. 20 001 rows: the row text first.
      r = await paste(p, sent, `${d.head}\n${lines(20_001, (i) => d.row(`r${i}`))}`);
      show(`${tag} rows 20001`, brief(r));
      show(`${tag} overflow`, await overflow(p));
      await p.keyboard.press('Escape');
      await wait(p, 400);
      show(`${tag} Escape dialogs`, await p.locator('[role="dialog"]').count());
      show(`${tag} /v1>=400`, log.bad.filter((b) => !b.includes('auth/refresh')));
      await p.context().close();
    } catch (e) {
      show(`${tag} FAILED`, String(e).split('\n')[0]);
    }
  }

  // X. An exact-100 KB write: many valid rows, the last name padded so the write body is 102 400 bytes.
  for (const key of ['customers', 'workers']) {
    if (!only || !only.test(`X${key}`)) continue;
    const d = D[key];
    const tag = `X ${key} ${width}`;
    try {
      const { p, log, sent } = await page(d.path);
      await openImport(p, d);
      const name = (i, extra = '') => `R2 ə ${String(i).padStart(5, '0')}${extra}`;
      const file = (n, extra = '') => `${d.head}\n${lines(n, (i) => d.row(name(i, i === n - 1 ? extra : '')))}`;
      const n0 = 3000;
      let r = await paste(p, sent, file(n0));
      const b0 = r.posts[0]?.bytes;
      r = await paste(p, sent, file(n0 + 1));
      const b1 = r.posts[0]?.bytes;
      const c = b1 - b0;
      const T = CAP - 1;
      const n = n0 + 1 + Math.floor((T - b1) / c);
      r = await paste(p, sent, file(n));
      const bn = r.posts[0]?.bytes;
      const extra = 'z'.repeat(T - bn);
      show(`${tag} calib`, { b0, b1, c, n, bn, extra: extra.length });
      r = await paste(p, sent, file(n, extra));
      show(`${tag} exact dry run`, brief(r));
      const before = sent.length;
      await dialog(p).getByRole('button', { name: /^Yaz — / }).click().catch((e) => show(`${tag} Yaz`, String(e).split('\n')[0]));
      const t0 = Date.now();
      while (Date.now() - t0 < 40_000 && (await p.locator('[role="dialog"]').count())) await wait(p, 500);
      show(`${tag} ms from Yaz to the dialog closed`, Date.now() - t0);
      show(`${tag} last requests`, log.reqs.slice(-6));
      show(`${tag} Yaz button`, await saveOf(p));
      show(`${tag} page answers (ms)`, await (async () => { const s = Date.now(); await p.evaluate(() => 1); return Date.now() - s; })());
      show(`${tag} toast`, await toastAfter(p));
      await wait(p, 1500);
      show(`${tag} dialogs after write / last row listed`, [await p.locator('[role="dialog"]').count(), await p.getByText(/^R2 ə \d{5}z+$/).count()]);
      show(`${tag} write`, sent.slice(before).map((x) => `${x.route} ${x.status} bytes=${x.bytes} dryRun=${x.dryRun}`));
      show(`${tag} /v1>=400`, log.bad.filter((b) => !b.includes('auth/refresh')));
      await p.context().close();
    } catch (e) {
      show(`${tag} FAILED`, String(e).split('\n')[0]);
    }
  }

  // M. The four catalogue mocks by a direct fetch (no auth header: the body cap answers before the guard), and the
  // journal import (rows as JSON, only the answered 400).
  if (!only || only.test('M')) {
    const { p, log, sent } = await page('/registry/varieties');
    const res = await p.evaluate(async (cap) => {
      const out = [];
      for (const route of ['materials', 'worker-categories', 'varieties', 'task-types']) {
        const make = (bytes) => {
          const shell = JSON.stringify({ farmId: 'f1', csv: '', dryRun: true });
          const room = bytes - new TextEncoder().encode(shell).length;
          const csv = 'Ad\n' + 'ə'.repeat(Math.floor((room - 4) / 2)) + 'z'.repeat((room - 4) % 2);
          return JSON.stringify({ farmId: 'f1', csv, dryRun: true });
        };
        for (const bytes of [cap, cap + 1]) {
          const body = make(bytes);
          // The app's API base (.env.development VITE_API_BASE_URL + `/v1`), served by the MSW worker.
          const r = await fetch(`http://localhost:3000/v1/imports/${route}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body });
          const j = await r.json().catch(() => null);
          out.push(`${route} body=${new TextEncoder().encode(body).length} chars(csv)=${JSON.parse(body).csv.length} -> ${r.status} ${j?.error?.code ?? ''}`);
        }
      }
      return out;
    }, CAP);
    for (const line of res) show('M mock', line);
    // Journal import: a large paste is sent and the 400 answer is the size text.
    await go(p, '/field-work');
    await p.getByRole('button', { name: tr('fieldWork.import.label'), exact: true }).first().click();
    await wait(p, 700);
    const head = 'Tarix;İş növü;Kvartal;Briqada;Say;Fakt;Qeyd';
    let r = await paste(p, sent, `${head}\n20.08.2026;Ot biçini;Alma bağı · 2-ci kvartal;Daimi briqada;3;12;R2`);
    show('M journal small', brief(r));
    r = await paste(p, sent, `${head}\n${lines(1200, () => `20.08.2026;Ot biçini;Alma bağı · 2-ci kvartal;Daimi briqada;3;12;${'ə'.repeat(40)}`)}`);
    show('M journal large', brief(r));
    show('M journal overflow', await overflow(p));
    show('M /v1>=400', log.bad.filter((b) => !b.includes('auth/refresh')));
    await p.context().close();
  }
} finally {
  await browser.close();
}
