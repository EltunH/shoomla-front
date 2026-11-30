// Group BW8h sub-slice BW8h3 (docs/inventory/drafts/bw8h-materials-tara.md H3-1 .. H3-16): the stocktake, the stock
// transfer and the opening stock import on the backend contract. Measured on http://localhost:5173 (dev server: npx
// vite). The Sahib on Quba Bağı: «Sayım» of Topaz 7,5 → 6 L with a reason (the body `{clientUuid, farmId, lines}`, the
// toast from the answer's sign), an equal count (no reason key); «Transfer» 2 L Topaz to Şamaxı (pending routes); the
// opening «İmport» (a broken file: 422 IM-rows per line; a clean file with a repeated line: «faylda təkrar»; «Yaz»).
// The other readers of the same data: the Anbar lines of Topaz / Anker, the finance Ziyan «Material» picker, the
// field-work «Tamamla» batch picker, Şamaxı's Topaz. Then «Bütün bağlar», the Operator, the Viewer and the Mühasib (no
// «Sayım», «Transfer», «İmport»). After every step it prints the watched calls (method, path, body keys), the /v1
// answers >= 400 and the console errors, the texts and overflow.
// Usage: node scripts/parity/s3-bw/bw8h3-app.mjs [width] > scripts/parity/s3-bw/out/bw8h3-app-<width>.txt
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
  p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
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
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[aria-live=polite] [role=alert], [aria-live=polite] [role=status]')].map((t) =>
      t.innerText.replace(/\s+/g, ' ').trim(),
    ),
  );

const WATCHED = /^\/v1\/(stocktakes|stock-transfers|imports|materials\/(stock|batches))/;
function watch(p) {
  const log = { bad: [], calls: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!WATCHED.test(url.pathname)) return;
    const query = [...url.searchParams.entries()]
      .map(([key, value]) => (key === 'farmId' ? `${key}=${value}` : key))
      .join('&');
    let body = '';
    try {
      const json = r.postDataJSON();
      if (json) {
        body = ` body {${Object.keys(json).toSorted().join(',')}}`;
        if (Array.isArray(json.lines)) {
          body += ` lines [${json.lines.map((line) => `{${Object.keys(line).toSorted().join(',')}}`).join(',')}]`;
        }
        if (typeof json.csv === 'string') body += ` dryRun=${String(json.dryRun)} csv ${JSON.stringify(json.csv)}`;
      }
    } catch {}
    log.calls.push(`${r.method()} ${url.pathname} ?${query}${body}`);
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 300);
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
  show(`${tag} calls`, [...new Set(log.calls)]);
  show(`${tag} bad`, log.bad);
  log.calls.length = 0;
  log.bad.length = 0;
};
const openAs = async (email, path = '/materials') => {
  page = await openApp(browser, path, width, 900, email);
  const log = watch(page);
  await wait(page, 1500);
  if (!new URL(page.url()).pathname.startsWith(path)) await go(page, path);
  return log;
};

const stockSection = () =>
  page.locator('section', { has: page.getByRole('heading', { name: 'Anbarda' }) });
/** The opened lines of a material row of «Anbarda» (clicked at its start: at 390 the row buttons sit on its centre). */
const linesOf = async (name) => {
  const button = stockSection().getByRole('button', { name }).first();
  const atStart = { position: { x: 8, y: 8 } };
  await button.click(atStart);
  await wait(page, 400);
  const lines = await button
    .locator('xpath=../..')
    .evaluate((row) => [...row.children].slice(1).map((line) => line.innerText.replace(/\s+/g, ' ').trim()));
  await button.click(atStart);
  return [clean(await button.innerText()), ...lines.map(clean)];
};
/** A row action («Sayım» / «Transfer») of a material row of «Anbarda». */
const rowAction = async (name, action) => {
  const row = stockSection().getByRole('button', { name }).first().locator('xpath=..');
  await row.getByRole('button', { name: action }).click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await wait(page, 600);
  return dialog;
};

async function stocktake(log, tag, counted, reason) {
  const dialog = await rowAction(/^Topaz 100 EC/, 'Sayım');
  show(`${tag} title`, clean(await dialog.getByRole('heading').first().innerText()));
  show(`${tag} system`, clean(await dialog.getByRole('group', { name: 'Sistemdə' }).innerText()));
  await dialog.getByLabel(/^Fiziki sayım/).fill(counted);
  await wait(page, 1200);
  show(`${tag} difference`, clean(await dialog.locator('[aria-live=polite]').first().innerText()));
  const reasonField = dialog.getByLabel(/^Fərqin səbəbi/);
  show(`${tag} reason field`, await reasonField.count());
  if (reason) await reasonField.fill(reason);
  const save = dialog.getByRole('button', { name: 'Yadda saxla' });
  show(`${tag} save enabled`, await save.isEnabled());
  show(`${tag} overflow`, await overflow(page));
  await save.click();
  await wait(page, 1500);
  show(`${tag} dialog open`, await dialog.isVisible());
  show(`${tag} toasts`, await toasts(page));
  flush(log, tag);
}

async function importText(log, tag, text, write) {
  await page.getByRole('button', { name: 'İmport' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await dialog.getByRole('textbox').first().fill(text);
  await wait(page, 2500);
  show(`${tag} counts`, clean(await dialog.getByText(/yeni · \d+ dəyişiksiz/).innerText()));
  show(
    `${tag} rows`,
    (await dialog.getByRole('list', { name: 'Önizləmə' }).getByRole('listitem').allInnerTexts()).map(clean),
  );
  const save = dialog.getByRole('button', { name: /^Yaz — / });
  show(`${tag} save`, `${clean(await save.innerText())} enabled=${String(await save.isEnabled())}`);
  show(`${tag} overflow`, await overflow(page));
  if (write) {
    await save.click();
    await wait(page, 2000);
    show(`${tag} toasts`, await toasts(page));
  } else {
    await dialog.getByRole('button', { name: 'Bağla' }).click();
    await wait(page, 500);
  }
  flush(log, tag);
}

console.log(`== width ${width} ==`);
let log = await openAs('sahib@shoomla.az');
await pickFarm(page, 'Quba Bağı');
flush(log, 'open');
await step('Topaz before', async () => show('Topaz lines before', await linesOf(/^Topaz 100 EC/)));

await step('H3-1 stocktake shortage', () => stocktake(log, 'H3-1 shortage', '6', 'dağılıb'));
await step('H3-2 stocktake equal', () => stocktake(log, 'H3-2 equal', '6'));
await step('Topaz after count', async () => {
  show('Topaz lines after count', await linesOf(/^Topaz 100 EC/));
  flush(log, 'Topaz after count');
});

await step('H3-8 transfer 2 L to Şamaxı', async () => {
  const dialog = await rowAction(/^Topaz 100 EC/, 'Transfer');
  await dialog.getByLabel(/^Miqdar/).fill('2');
  const pick = async (label, query, option) => {
    await dialog.getByRole('combobox', { name: label }).fill(query);
    await dialog.getByRole('option', { name: option }).click();
  };
  await pick(/^İstəyən/, 'vasif', 'Vasif Məmmədov');
  await pick(/^Təhvil verən/, 'elşən', 'Elşən Quliyev');
  await wait(page, 1500);
  const split = dialog.getByText('PARTİYA BÖLGÜSÜ', { exact: false }).locator('xpath=..');
  show('H3-8 split', clean(await split.innerText().catch(() => 'n/a')));
  const submit = dialog.getByRole('button', { name: 'Transfer et' });
  show('H3-8 save enabled', await submit.isEnabled());
  show('H3-8 overflow', await overflow(page));
  await submit.click();
  await wait(page, 1500);
  show('H3-8 dialog open', await dialog.isVisible());
  show('H3-8 toasts', await toasts(page));
  flush(log, 'H3-8 transfer');
  show('Topaz lines after transfer', await linesOf(/^Topaz 100 EC/));
});

await step('H3-13 import broken file', () =>
  importText(
    log,
    'H3-13 broken',
    'Material;Miqdar;Qiymət (₼/vahid);Qeyd\nYoxdur;5\nAnker;abc\nAnker;0\nTros;2;1.5.0\n;5\nAnker;2',
    false,
  ),
);
await step('H3-10 .. H3-15 import clean file and write', () =>
  importText(
    log,
    'H3-15 clean',
    'Material;Miqdar;Qiymət (₼/vahid);Qeyd\nParsinka (stolba);10;7;"canlı; yoxlama"\nAnker;3,5\nanker;3.5;0\nTros;1 000,0004;0,805',
    true,
  ),
);
await step('H3-11 import the same file again (dry run only)', () =>
  importText(
    log,
    'H3-11 again',
    'Material;Miqdar;Qiymət (₼/vahid);Qeyd\nParsinka (stolba);10;7\nAnker;3,5\nTros;2',
    false,
  ),
);
await step('Anbar after import', async () => {
  show('Anker lines', await linesOf(/^Anker/));
  show('Parsinka lines', await linesOf(/^Parsinka/));
  flush(log, 'Anbar after import');
});

await step('finance Ziyan «Material» picker', async () => {
  await go(page, '/finance?tab=write-offs');
  await wait(page, 1500);
  const main = clean(await page.locator('main').innerText());
  show('finance Ziyan Topaz lines', main.match(/[^.]{0,60}Topaz[^.]{0,60}/g)?.slice(0, 4) ?? []);
  await page.getByRole('button', { name: 'Yeni', exact: true }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Ziyan qeydi' });
  await dialog.waitFor();
  await dialog.getByRole('combobox', { name: 'Kateqoriya' }).selectOption('MATERIAL');
  await wait(page, 800);
  await dialog.getByRole('combobox', { name: /^Material/ }).click();
  await wait(page, 800);
  show(
    'Ziyan picker Topaz / Anker',
    (await dialog.getByRole('option').allInnerTexts()).map(clean).filter((o) => /Topaz|Anker/.test(o)),
  );
  show('Ziyan overflow', await overflow(page));
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  flush(log, 'finance Ziyan');
});

await step('field-work «Tamamla» batch picker', async () => {
  await go(page, '/field-work');
  const clear = page.getByRole('button', { name: 'Təmizlə' });
  if (await clear.count()) await clear.first().click();
  await wait(page, 1000);
  await page.locator('tr', { hasText: 'Sİ-014' }).getByRole('button', { name: 'Tamamla' }).click();
  const dialog = page.getByRole('dialog', { name: /Tamamla|tamamla/ });
  await dialog.waitFor();
  await wait(page, 1500);
  await dialog.getByLabel('Material seç', { exact: false }).first().click();
  await wait(page, 600);
  show(
    'complete picker Topaz / Anker',
    (await dialog.getByRole('option').allInnerTexts()).map(clean).filter((o) => /Topaz|Anker|Parsinka/.test(o)),
  );
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  flush(log, 'complete picker');
});

await step('Şamaxı Topaz (the transfer arrived)', async () => {
  await go(page, '/materials');
  await pickFarm(page, 'Şamaxı Bağı');
  show('Şamaxı Topaz lines', await linesOf(/^Topaz 100 EC/));
  flush(log, 'Şamaxı');
});

await step('H3-16 «Bütün bağlar»', async () => {
  await pickFarm(page, 'Bütün bağlar');
  show(
    'H3-16 all farms write buttons',
    await page.getByRole('button', { name: /^(Sayım|Transfer|İmport)$/ }).count(),
  );
  show('H3-16 overflow', await overflow(page));
  flush(log, 'H3-16');
});
await page.context().close();

for (const email of ['operator@shoomla.az', 'baxis@shoomla.az', 'muhasib@shoomla.az']) {
  await step(`H1-14 ${email}`, async () => {
    log = await openAs(email);
    await wait(page, 1500);
    show(
      `${email} write buttons`,
      await page.getByRole('button', { name: /^(Sayım|Transfer|İmport)$/ }).count(),
    );
    show(`${email} overflow`, await overflow(page));
    flush(log, email);
    await page.context().close();
  });
}
await browser.close();
