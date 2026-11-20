// Group BW8e sub-slice BW8e3 (docs/inventory/drafts/bw8e-land-tenure.md E3-1 .. E3-19): the kvartal writes on the
// backend contract, measured on http://localhost:5173 (dev server: npx vite). The Sahib: a create with step 4 (the
// create body without `trellis`, then POST /parcels/{id}/trellis), the edit of f1k1 (note cleared, sections off), the
// edit of f1k3 to 35 rows (the 423 clip, «Razıyam» with `applyImpact`), f1k1 to 50 rows (blocked: Fuji has a loss),
// Şamaxı f2k3 without sections (blocked: section plantings), «Sil» of f2k4 (no records: the hard delete, 200), «Sil» of
// f1k2 (the archive PATCH) and its restore from the archive section; then the readers of the same parcels: the Əkinlər
// list, the field-work kvartal picker. Prints every /v1/parcels* write and /links read (path + query keys + body keys),
// the impact dialogs' texts and buttons, every /v1 answer >= 400, every console error, overflow.
// Usage: node scripts/parity/s3-bw/bw8e3-app.mjs [width] > scripts/parity/s3-bw/out/bw8e3-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
const overflow = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const scrollers = d
      ? [d, ...d.querySelectorAll('*')].filter(
          (e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible',
        )
      : [];
    return {
      page: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      dialogScrollX: scrollers.map(
        (e) => `${e.tagName}.${String(e.className).slice(0, 40)} ${e.scrollWidth}/${e.clientWidth}`,
      ),
    };
  });
/** Client-side navigation (a reload would reseed the mock database). */
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1500);
};
const pickFarm = async (p, name) => {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 1500);
};

/** Logs the parcel writes, the links reads, the trellis write, /v1 answers >= 400 and console errors. */
function watch(p) {
  const log = { bad: [], seen: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    const isParcelWrite = r.method() !== 'GET' && /^\/v1\/parcels(\/[^/]+)?(\/trellis)?$/.test(url.pathname);
    const isLinks = /^\/v1\/parcels\/[^/]+\/links$/.test(url.pathname);
    if (!isParcelWrite && !isLinks) return;
    const keys = [...new Set(url.searchParams.keys())].join(',');
    let body = '';
    try {
      const json = r.postDataJSON();
      if (json) {
        body = ` body=${Object.keys(json).toSorted().join(',')}`;
        const nulls = Object.entries(json)
          .filter(([, value]) => value === null)
          .map(([key]) => key);
        if (nulls.length) body += ` nulls=${nulls.join(',')}`;
        if ('rowGroups' in json) body += ` rowGroups=${JSON.stringify(json.rowGroups)}`;
        if ('applyImpact' in json) body += ` applyImpact=${json.applyImpact}`;
        if ('materialNote' in json) body += ` materialNote=${JSON.stringify(json.materialNote)}`;
        if ('status' in json) body += ` status=${json.status}`;
      }
    } catch {}
    log.seen.push(`${r.method()} ${url.pathname} ?${keys}${body}`);
  });
  p.on('response', async (r) => {
    const url = r.url();
    const path = new URL(url).pathname;
    if (r.request().method() === 'DELETE' && path.startsWith('/v1/parcels/'))
      log.seen.push(`answer ${r.status()} DELETE ${path}`);
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 220);
      } catch {}
      log.bad.push(`${r.status()} ${r.request().method()} ${url.replace(/^https?:\/\/[^/]+/, '')} ${body}`);
    }
  });
  p.on('console', (m) => {
    if (m.type() === 'error') log.bad.push(`console: ${m.text().slice(0, 200)}`);
  });
  return log;
}
const flush = (log, tag) => {
  show(`${tag} requests`, [...new Set(log.seen)]);
  show(`${tag} bad`, log.bad);
  log.seen.length = 0;
  log.bad.length = 0;
};

const dialog = () => page.getByRole('dialog').last();
const field = (label) => dialog().getByLabel(label, { exact: false }).first();
/** The wizard's primary after its preview and its 400 ms lock. */
const primary = async (name) => {
  const button = dialog().getByRole('button', { name, exact: true });
  await button.waitFor();
  await wait(page, 700);
  await button.click();
  await wait(page, 900);
};
const openEdit = async (path) => {
  await go(page, path);
  await page.getByRole('button', { name: 'Redaktə' }).first().click();
  await wait(page, 1200);
};
/** The impact modal: title, its lines, its buttons. */
const impactOf = () =>
  page.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    return {
      title: d?.querySelector('h2')?.textContent,
      lines: [...(d?.querySelectorAll('li') ?? [])].map((li) => li.textContent.replace(/\s+/g, ' ')),
      buttons: [...(d?.querySelectorAll('button') ?? [])].map((b) => b.textContent.trim()).filter(Boolean),
    };
  });
const toasts = () =>
  page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
const editRows = async (path, rows) => {
  await openEdit(path);
  await primary('Növbəti');
  await field('Cərgə sayı').fill(rows);
  await primary('Növbəti');
  await primary('Növbəti');
  await primary('Yadda saxla');
  await wait(page, 1200);
};

console.log(`== width ${width} ==`);
page = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
const log = watch(page);
await page.reload();
await page.waitForLoadState('networkidle');
await wait(page, 1200);
if (!new URL(page.url()).pathname.startsWith('/orchards')) await go(page, '/orchards');

await step('E3-1, E3-2, E3-4 create Alma 20 × 150 m with step 4', async () => {
  await pickFarm(page, 'Quba Bağı');
  await go(page, '/orchards');
  await page.getByRole('button', { name: 'Kvartal əlavə et' }).first().click();
  await wait(page, 1000);
  await field('Meyvə').click();
  await page.getByRole('option', { name: 'Alma' }).click();
  await primary('Növbəti');
  await field('Cərgə sayı').fill('20');
  await field('Uzunluq (m)').fill('150');
  show('overflow wizard rows', await overflow(page));
  await primary('Növbəti');
  await primary('Növbəti');
  show('overflow wizard step 4', await overflow(page));
  await primary('Kvartal yarat');
  await wait(page, 1500);
  show('created at', new URL(page.url()).pathname);
  show('created heading', await page.locator('main h2').first().textContent());
  show('toasts', await toasts());
});
flush(log, 'create');

await step('E3-8 edit f1k1: note cleared, sections off', async () => {
  await openEdit('/orchards/f1k1');
  await primary('Növbəti');
  await primary('Növbəti');
  await dialog().getByRole('checkbox').first().click();
  await primary('Növbəti');
  await field('Qeyd').fill('');
  await primary('Yadda saxla');
  await wait(page, 1500);
  show('f1k1 dialogs open', await page.getByRole('dialog').count());
});
flush(log, 'edit f1k1');

await step('E3-9 f1k3 to 35 rows: the clip, «Razıyam»', async () => {
  await editRows('/orchards/f1k3', '35');
  show('impact', await impactOf());
  show('overflow impact', await overflow(page));
  await dialog().getByRole('button', { name: /^Razıyam/ }).click();
  await wait(page, 1500);
  show('f1k3 dialogs open', await page.getByRole('dialog').count());
});
flush(log, 'impact f1k3');

await step('E3-11 f1k1 to 50 rows: blocked (Fuji has a loss)', async () => {
  await editRows('/orchards/f1k1', '50');
  show('blocked', await impactOf());
  show('overflow blocked', await overflow(page));
  await dialog().getByRole('button', { name: /^Geri qayıt/ }).click();
  await wait(page, 500);
  await dialog().getByRole('button', { name: 'Ləğv et' }).click();
  await wait(page, 800);
});
flush(log, 'blocked f1k1');

await step('E3-11 Şamaxı f2k3 without blocks: blocked (section plantings)', async () => {
  await pickFarm(page, 'Şamaxı Bağı');
  await openEdit('/orchards/f2k3');
  await primary('Növbəti');
  await primary('Növbəti');
  await dialog().getByRole('checkbox').first().click();
  await primary('Növbəti');
  await primary('Yadda saxla');
  await wait(page, 1200);
  show('blocked f2k3', await impactOf());
  await dialog().getByRole('button', { name: /^Geri qayıt/ }).click();
  await wait(page, 500);
  await dialog().getByRole('button', { name: 'Ləğv et' }).click();
  await wait(page, 800);
});
flush(log, 'blocked f2k3');

await step('E3-14 «Sil» f2k4: no records, the hard delete', async () => {
  await go(page, '/orchards/f2k4');
  await page.getByRole('button', { name: 'Sil' }).first().click();
  await wait(page, 1000);
  show('delete dialog', await impactOf());
  show('overflow delete', await overflow(page));
  await dialog().getByRole('button', { name: 'Sil', exact: true }).click();
  await wait(page, 1500);
  show('after delete at', new URL(page.url()).pathname);
  show('toasts', await toasts());
});
flush(log, 'delete f2k4');

await step('E3-17, E3-18 «Sil» f1k2: archive, then restore', async () => {
  await pickFarm(page, 'Quba Bağı');
  await go(page, '/orchards/f1k2');
  await page.getByRole('button', { name: 'Sil' }).first().click();
  await wait(page, 1000);
  await dialog().getByRole('textbox').fill('ab');
  // aria-disabled while the reason is short, still clickable to say why (P:13239).
  await dialog().getByRole('button', { name: 'Arxivə göndər' }).click({ force: true });
  await wait(page, 600);
  show('short reason toasts', await toasts());
  await dialog().getByRole('textbox').fill('ağaclar çıxarıldı');
  show('overflow archive', await overflow(page));
  await dialog().getByRole('button', { name: 'Arxivə göndər' }).click();
  await wait(page, 1500);
  show('after archive at', new URL(page.url()).pathname);
  await page.getByText(/^Arxivdə: /).first().click();
  await wait(page, 600);
  show('archive row', await page.getByTestId('archived-row').first().innerText());
  await page.getByRole('button', { name: 'Geri qaytar' }).first().click();
  await wait(page, 600);
  await dialog().getByRole('button', { name: 'Geri qaytar' }).click();
  await wait(page, 1500);
  show('archive left', await page.getByText(/^Arxivdə: /).count());
});
flush(log, 'archive f1k2');

await step('readers: Əkinlər and the field-work kvartal picker', async () => {
  await go(page, '/plantings');
  await wait(page, 1500);
  show(
    'plantings rows with f1k3 Fuji',
    (await page.evaluate(() =>
      [...document.querySelectorAll('main tr, main li')]
        .filter((e) => e.offsetParent !== null)
        .map((e) => e.innerText.replace(/\s+/g, ' ').trim()),
    )).filter((row) => /Fuji/.test(row)).slice(0, 6),
  );
  show('overflow plantings', await overflow(page));
  await go(page, '/field-work');
  await wait(page, 1500);
  show('overflow field-work', await overflow(page));
});
flush(log, 'readers');

await page.context().close();
await browser.close();
