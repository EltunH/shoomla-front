// Group BW8f sub-slice BW8f3 (docs/inventory/drafts/bw8f-plantings.md F3-1 .. F3-18): tree losses, moves, replant, «yeri
// doldurulub» and the loss void on the backend contract (`CreatePlantingLossRequestDTO`, `MoveTreesRequestDTO`,
// `ReplantLossRequestDTO`, `DELETE …/losses/{lossId}?farmId` 200 with the loss), the row-trees and replant-check reads
// that stay called (pending), measured on http://localhost:5173 (dev server: npx vite). The Sahib on Quba «Alma bağı ·
// 1-ci kvartal» (f1k1): a loss of Fuji by a picked reason, a loss by a typed reason on row 63 (the row-trees read), a move
// of 20 trees to 2-ci kvartal, a move onto Fuji's rows of 3-cü kvartal (the intended 409), the replant of Fuji's loss, the
// «yeri doldurulub» mark of Rozblov's, the void of a loss in «Tarixçə» and of the row-63 loss from the land row detail,
// then the readers of the same data (the card badge, «Tarixçə», the land row card, the registry «İtki səbəbləri»). Prints
// every loss write (method, path, query keys, body keys), the row-trees / replant-check reads, every /v1 answer >= 400
// (the intended refusal among them), every console error, the texts read, overflow.
// Usage: node scripts/parity/s3-bw/bw8f3-app.mjs [width] > scripts/parity/s3-bw/out/bw8f3-app-<width>.txt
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
  p.evaluate(() => ({
    page: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  }));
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
const lines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[aria-live=polite] [role=alert], [aria-live=polite] [role=status]')].map((t) =>
      t.innerText.replace(/\s+/g, ' ').trim(),
    ),
  );

/** Logs the loss writes, the row-trees / replant-check reads, /v1 answers >= 400 and console errors of a page. */
function watch(p) {
  const log = { bad: [], calls: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!/^\/v1\/plantings\/[^/]+\/(losses|moves|row-trees)/.test(url.pathname)) return;
    const method = r.method();
    const keys = [...new Set(url.searchParams.keys())].join(',');
    let body = '';
    try {
      const json = r.postDataJSON();
      if (json) body = ` body {${Object.keys(json).toSorted().join(',')}}`;
    } catch {}
    log.calls.push(`${method} ${url.pathname} ?${keys}${body}`);
  });
  p.on('response', async (r) => {
    const url = r.url();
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
  show(`${tag} calls`, [...new Set(log.calls)]);
  show(`${tag} bad`, log.bad);
  log.calls.length = 0;
  log.bad.length = 0;
};

const dialog = () => page.getByRole('dialog');
const panel = () => page.getByRole('region', { name: 'Alma · 1-ci kvartal' });
const openLoss = async () => {
  await go(page, '/plantings?parcel=f1k1');
  const loss = panel().getByRole('button', { name: 'İtki / köçür', exact: true });
  // The card stays open after a write; a click on its row would close it.
  if (!(await loss.isVisible())) await panel().getByRole('button', { name: /^Fuji/ }).click();
  await loss.click();
  await dialog().getByLabel('Səbəb', { exact: true }).waitFor();
  await wait(page, 800);
};
const submit = async (name) => {
  const button = dialog().getByRole('button', { name, exact: true });
  for (let i = 0; i < 20 && (await button.isDisabled()); i += 1) await wait(page, 300);
  await button.click();
  await wait(page, 1500);
};
const historyLines = async () => {
  await go(page, '/plantings?parcel=f1k1&tab=history');
  await wait(page, 800);
  return panel()
    .locator('li li')
    .allInnerTexts()
    .then((all) => all.map((text) => text.replace(/\s+/g, ' ').trim()));
};

console.log(`== width ${width} ==`);
page = await openApp(browser, '/plantings', width, 900, 'sahib@shoomla.az');
const log = watch(page);
await page.reload();
await page.waitForLoadState('networkidle');
await wait(page, 1200);
if (!new URL(page.url()).pathname.startsWith('/plantings')) await go(page, '/plantings');
await pickFarm(page, 'Quba Bağı');

await step('F3-1 Fuji loss 5, picked «Quruma», no rows', async () => {
  await openLoss();
  show('F3-1 reasons', await dialog().getByLabel('Səbəb', { exact: true }).locator('option').allInnerTexts());
  show('overflow dialog', await overflow(page));
  await dialog().getByLabel(/^İtən ağac sayı/).fill('5');
  await submit('İtkini qeyd et');
  show('F3-1 toasts', await toasts(page));
  show('F3-1 card badges', await panel().getByText(/itki|ağac$|köçürülüb/).allInnerTexts());
});
flush(log, 'F3-1');

await step('F3-2 / F3-7 Fuji loss 3 on row 63, typed «Su basması»', async () => {
  await openLoss();
  await dialog().getByLabel(/^Cərgə №si/).fill('63');
  await wait(page, 1200);
  show('F3-7 range', await dialog().getByText(/^Cərgə 63:/).allInnerTexts());
  await dialog().getByLabel(/^İtən ağac sayı/).fill('3');
  await dialog().getByLabel('Səbəb', { exact: true }).selectOption({ label: '+ Başqa səbəb…' });
  await dialog().getByLabel('+ Başqa səbəb…').fill('Su basması');
  await submit('İtkini qeyd et');
  show('F3-2 toasts', await toasts(page));
});
flush(log, 'F3-2');

await step('F3-12 move 20 Fuji trees rows 64-68 → 2-ci kvartal rows 1-2', async () => {
  await openLoss();
  await dialog().getByRole('button', { name: 'Başqa yerə köçürmə', exact: true }).click();
  await dialog().getByLabel(/^Köçən ağac sayı/).fill('20');
  await dialog().getByLabel(/^Köhnə yerdə cərgə/).fill('64-68');
  await dialog().getByLabel(/^Hara/).selectOption({ label: 'Alma · 2-ci kvartal' });
  await dialog().getByLabel(/^Yeni yerdə cərgə/).fill('1-2');
  show('overflow move', await overflow(page));
  await submit('Köçürməni qeyd et');
  show('F3-12 toasts', await toasts(page));
});
flush(log, 'F3-12');

await step('F3-13 move 5 Fuji trees → 3-cü kvartal rows 30-31 (Fuji stands there): the intended 409', async () => {
  await openLoss();
  await dialog().getByRole('button', { name: 'Başqa yerə köçürmə', exact: true }).click();
  await dialog().getByLabel(/^Köçən ağac sayı/).fill('5');
  await dialog().getByLabel(/^Hara/).selectOption({ label: 'Alma · 3-cü kvartal' });
  await dialog().getByLabel(/^Yeni yerdə cərgə/).fill('30-31');
  await submit('Köçürməni qeyd et');
  show('F3-13 toasts', await toasts(page));
  await page.keyboard.press('Escape');
  await wait(page, 600);
});
flush(log, 'F3-13');

await step('F1 readers: «Tarixçə» after the writes', async () => {
  show('history', await historyLines());
});
flush(log, 'history');

await step('F3-14 replant Fuji 150 @ 60-62', async () => {
  await panel().getByRole('button', { name: 'Yenidən əkin', exact: true }).first().click();
  await wait(page, 1200);
  show('F3-14 dialog', lines(await dialog().innerText()));
  show('overflow replant', await overflow(page));
  await submit('Əkildi qeyd et');
  show('F3-14 toasts', await toasts(page));
});
flush(log, 'F3-14');

await step('F3-16 Rozblov «yeri doldurulub»', async () => {
  await go(page, '/plantings?parcel=f1k1&tab=history');
  // Rozblov's loss is the last line with «Yenidən əkin» (the typed row-63 loss of Fuji comes first).
  await panel().getByRole('button', { name: 'Yenidən əkin', exact: true }).last().click();
  await wait(page, 1200);
  show('F3-16 dialog', lines(await dialog().innerText()));
  await submit('Yeri doldurulub — işarələ');
  show('F3-16 toasts', await toasts(page));
});
flush(log, 'F3-16');

await step('F3-17 void the 5-tree «Quruma» loss in «Tarixçə»', async () => {
  await go(page, '/plantings?parcel=f1k1&tab=history');
  const trash = panel().getByRole('button', { name: /Yanlış yazılmış itki qeydini sil/ });
  show('trash count', await trash.count());
  await trash.first().click();
  await wait(page, 800);
  show('F3-17 dialog', lines(await dialog().innerText()));
  show('overflow void', await overflow(page));
  await dialog().getByRole('textbox').fill('say səhv yazılıb');
  await submit('Ləğv et');
  show('F3-17 toasts', await toasts(page));
  show('history', await historyLines());
});
flush(log, 'F3-17');

await step('F3-18 land row 63: the typed loss, its void', async () => {
  await go(page, '/orchards/f1k1?row=63');
  await wait(page, 1200);
  const card = page.getByTestId('row-card');
  show('row 63 losses', await card.getByTestId('row-loss').allInnerTexts());
  await card.getByRole('button', { name: /Yanlış yazılmış itki qeydini sil/ }).first().click();
  await wait(page, 800);
  show('F3-18 dialog', lines(await dialog().innerText()));
  await dialog().getByRole('textbox').fill('say səhv yazılıb');
  await submit('Ləğv et');
  show('F3-18 toasts', await toasts(page));
  show('row 63 losses after', await card.getByTestId('row-loss').allInnerTexts());
  show('overflow land', await overflow(page));
});
flush(log, 'F3-18');

await step('readers: land row 61 card, registry «İtki səbəbləri»', async () => {
  await go(page, '/orchards/f1k1?row=61');
  await wait(page, 1200);
  show('row 61 losses', await page.getByTestId('row-card').getByTestId('row-loss').allInnerTexts());
  await go(page, '/registry/losses');
  await wait(page, 1200);
  show(
    'registry losses',
    await page.evaluate(() =>
      [...document.querySelectorAll('main table tbody tr')].map((tr) => tr.querySelector('td')?.textContent),
    ),
  );
  show('overflow registry', await overflow(page));
});
flush(log, 'readers');

await page.close();
await browser.close();
