// M1: replant dialog, loss void dialog and planting delete confirm on the prototype (owner data).
// Map: wiki/prototype/Plantings Loss Replant Logic.md.
// Owner data states used: Quba Bağı «2-ci kvartal» row 3 (Fuji loss 1, no free place → blocked replant), QA-SEZON
// «1-ci kvartal» Armud row 5 (Konfrans loss 40, 40 free places).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/m1-plantings/loss-replant-delete.mjs [width]
import { chromium, openProto, protoNav, protoFarm } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

/** The top prototype modal (fixed overlay rgba(15,23,42,.44)): card box, texts, inputs, buttons. */
const dialog = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.offsetParent !== null;
    const ov = [...document.querySelectorAll('div')].filter((e) => {
      const c = getComputedStyle(e);
      return c.position === 'fixed' && c.backgroundColor === 'rgba(15, 23, 42, 0.44)' && e.innerText.trim();
    });
    const root = ov.at(-1);
    if (!root) return null;
    const card = root.querySelector('.agri-modal-card') ?? root.firstElementChild;
    const r = card.getBoundingClientRect();
    return {
      z: getComputedStyle(root).zIndex,
      box: `${Math.round(r.width)}x${Math.round(r.height)} max ${getComputedStyle(card).maxWidth} pad ${getComputedStyle(card).padding} bt ${getComputedStyle(card).borderTopWidth}`,
      text: root.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      inputs: [...root.querySelectorAll('input, textarea, select')].filter(vis).map((i) => `${i.type || i.tagName}=${i.value}|${i.placeholder ?? ''}`),
      buttons: [...root.querySelectorAll('button')].filter(vis).map((b) => {
        const c = getComputedStyle(b);
        return `${b.innerText.trim()} ${c.backgroundColor} ${c.color} ${c.cursor} h${Math.round(b.getBoundingClientRect().height)}`;
      }),
    };
  });
const toast = (p) =>
  p.evaluate(() => {
    const t = [...document.querySelectorAll('div')].find((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).zIndex === '130');
    return t ? t.innerText.trim() : '';
  });
const set = async (loc, v) => {
  await loc.fill(v);
  await loc.dispatchEvent('change');
  await loc.page().waitForTimeout(250);
};
const history = (p) =>
  p.evaluate(() => {
    const h = [...document.querySelectorAll('div')].find((e) => e.innerText.startsWith('İTKİ TARİXÇƏSİ'));
    if (!h) return null;
    return [...h.nextElementSibling.children].map((r) => ({
      txt: r.innerText.split('\n')[0].trim(),
      buttons: [...r.querySelectorAll('button')].map((b) => `${b.innerText.trim() || '(icon)'} «${b.title}»`),
    }));
  });

/** Bağlar & Torpaq → kvartal → row; returns the loss history block of the row detail. */
async function openRow(p, kvLabel, product, row) {
  await protoNav(p, width, 'Bağlar & Torpaq');
  const kv = p.getByText(kvLabel, { exact: true });
  for (let i = 0; i < (await kv.count()); i++) {
    const t = await kv.nth(i).evaluate((e) => {
      // The nearest ancestor that is one list row (label + product line), not the whole list.
      let n = e;
      while (n.parentElement && n.parentElement.innerText.length < 200) n = n.parentElement;
      return n.innerText;
    });
    if (t.includes(product)) {
      await kv.nth(i).click();
      break;
    }
  }
  await p.waitForTimeout(600);
  await p.locator('span', { hasText: new RegExp(`^Cərgə ${row}$`) }).first().click();
  await p.waitForTimeout(600);
  return history(p);
}
/** Əkmələr → parcel row → the planting rows of the panel. */
async function openPanel(p, kvRe) {
  await protoNav(p, width);
  await p.locator('.agri-row').filter({ hasText: kvRe }).first().click();
  await p.waitForTimeout(600);
  return p.locator('[data-screen-label="Kvartal detalı"] .agri-row');
}
/** Expand planting row i, click «Sil», log the confirm, optionally press its «Sil». */
async function delAsk(p, members, i, tag, confirm) {
  await members.nth(i).click();
  await p.waitForTimeout(400);
  await p.getByRole('button', { name: /^Sil$/ }).last().click();
  await p.waitForTimeout(400);
  show(`${tag} delete confirm`, await dialog(p));
  if (confirm) {
    await p.getByRole('button', { name: /^Sil$/ }).last().click();
    await p.waitForTimeout(400);
    show(`${tag} toast after Sil`, await toast(p));
    show(`${tag} open after Sil`, Boolean(await dialog(p)));
  }
  if (await dialog(p)) await p.getByRole('button', { name: /^İmtina$/ }).last().click();
  await p.waitForTimeout(300);
}

try {
  // A. Blocked replant (no free place), mark filled, delete confirm blocked by work entries.
  const a = await openProto(browser, width);
  show('A1 Quba 2-ci kvartal row 3 history', await openRow(a, '2-ci kvartal', 'Alma', 3));
  await a.getByRole('button', { name: /Yenidən əkin/ }).first().click();
  await a.waitForTimeout(500);
  show('A2 replant blocked', await dialog(a));
  await a.keyboard.press('Escape');
  await a.mouse.click(5, 5);
  await a.waitForTimeout(300);
  show('A3 open after Escape + outside click', Boolean(await dialog(a)));
  await a.getByRole('button', { name: /^Yeri doldurulub — işarələ$/ }).click();
  await a.waitForTimeout(400);
  show('A4 toast after mark filled', await toast(a));
  show('A5 open after mark filled', Boolean(await dialog(a)));
  show('A6 history after mark filled', await history(a));
  const am = await openPanel(a, /2-ci kvartal/);
  const amt = await am.allInnerTexts();
  show('A7 Quba 2-ci kvartal planting rows', amt.map((t) => t.replace(/\n+/g, ' | ')));
  const fuji = amt.findIndex((t) => /^Fuji/.test(t));
  if (fuji >= 0) await delAsk(a, am, fuji, 'A8 Fuji', true);

  // B. Open replant form: defaults, edge inputs, save; then delete the new planting → the loss reopens.
  const b = await openProto(browser, width);
  await protoFarm(b, 'QA-SEZON');
  show('B1 QA-SEZON 1-ci kvartal row 5 history', await openRow(b, '1-ci kvartal', 'Armud', 5));
  await b.getByRole('button', { name: /Yenidən əkin/ }).first().click();
  await b.waitForTimeout(500);
  show('B2 replant open', await dialog(b));
  const qty = b.locator('input[type="number"]').last();
  const date = b.locator('input[type="date"]').last();
  for (const v of ['', '0', '-1', '1.5', '41', '40']) {
    await set(qty, v);
    const d = await dialog(b);
    show(`B3 qty «${v}»`, { err: d.text.filter((t) => /Maksimum|gələcəkdə/.test(t)), save: d.buttons.at(-1) });
  }
  for (const v of ['2099-01-01', '']) {
    await set(date, v);
    const d = await dialog(b);
    show(`B4 date «${v}»`, { err: d.text.filter((t) => /Maksimum|gələcəkdə/.test(t)), save: d.buttons.at(-1) });
  }
  await b.getByRole('button', { name: /^Əkildi qeyd et$/ }).click();
  await b.waitForTimeout(300);
  show('B5 open after save with empty date', Boolean(await dialog(b)));
  await b.getByRole('button', { name: /^İmtina$/ }).last().click();
  await b.waitForTimeout(300);
  show('B6 open after İmtina', Boolean(await dialog(b)));
  await b.getByRole('button', { name: /Yenidən əkin/ }).first().click();
  await b.waitForTimeout(400);
  show('B7 reopen inputs (form reset)', (await dialog(b)).inputs);
  await set(b.locator('input[type="number"]').last(), '25');
  await b.getByRole('button', { name: /^Əkildi qeyd et$/ }).click();
  await b.waitForTimeout(400);
  show('B8 toast after save', await toast(b));
  show('B9 open after save', Boolean(await dialog(b)));
  show('B10 history after save', await history(b));
  const bm = await openPanel(b, /Konfrans/);
  const bmt = await bm.allInnerTexts();
  show('B11 Armud 1-ci kvartal planting rows', bmt.map((t) => t.replace(/\n+/g, ' | ')));
  const last = bmt.map((t, i) => (/^Konfrans/.test(t) ? i : -1)).filter((i) => i >= 0).at(-1);
  if (last != null) await delAsk(b, bm, last, 'B12 new Konfrans', true);
  show('B13 row 5 history after deleting the replant', await openRow(b, '1-ci kvartal', 'Armud', 5));

  // C. Loss void: reason gate, Escape / outside, save.
  const c = await openProto(browser, width);
  await protoFarm(c, 'QA-SEZON');
  await openRow(c, '1-ci kvartal', 'Armud', 5);
  await c.locator('button[title^="Yanlış yazılmış itki"]').first().click();
  await c.waitForTimeout(400);
  show('C1 void open', await dialog(c));
  const reason = c.locator('input[placeholder^="məs. say səhv"]');
  for (const v of ['', 'abcd', '   abcd   ']) {
    await set(reason, v);
    await c.getByRole('button', { name: /^Ləğv et$/ }).click();
    await c.waitForTimeout(300);
    show(`C2 reason «${v}» toast`, await toast(c));
    show(`C2 reason «${v}» open`, Boolean(await dialog(c)));
    await c.waitForTimeout(1600);
  }
  await c.keyboard.press('Escape');
  await c.mouse.click(5, 5);
  await c.waitForTimeout(300);
  show('C3 open after Escape + outside click', Boolean(await dialog(c)));
  await c.getByRole('button', { name: /^İmtina$/ }).last().click();
  await c.waitForTimeout(300);
  await c.locator('button[title^="Yanlış yazılmış itki"]').first().click();
  await c.waitForTimeout(300);
  show('C4 reopen reason value (reset)', (await dialog(c)).inputs);
  await set(c.locator('input[placeholder^="məs. say səhv"]'), '  abcde  ');
  await c.getByRole('button', { name: /^Ləğv et$/ }).click();
  await c.waitForTimeout(400);
  show('C5 toast after void', await toast(c));
  show('C6 open after void', Boolean(await dialog(c)));
  show('C7 history after void', await history(c));
} finally {
  await browser.close();
}
