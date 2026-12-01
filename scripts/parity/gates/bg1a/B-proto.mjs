// Gate BG1a round 1, checker B: prototype (owner data) facts for İtki səbəbləri and Sortlar: rows, `_nrmNm` duplicates,
// the base sort edit and its «override» marker, the Mühasib view. Usage (SHOOMLA_OWNER_DATA set):
// node scripts/parity/gates/bg1a/B-proto.mjs [width]
import { chromium } from '../../proto.mjs';
import { openAs, tab, toasts, show, wait } from '../../s3-rc/rc1-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const listText = (p) =>
  p.evaluate(() => {
    const t = document.querySelector('table');
    if (t && t.getClientRects().length) return [...t.querySelectorAll('tbody tr')].map((tr) => tr.innerText.replace(/\s*\n\s*/g, ' | '));
    return [...document.querySelectorAll('main div, div')].filter((d) => d.getClientRects().length && /Aktiv|aktiv/.test(d.innerText) && d.children.length >= 2 && d.innerText.length < 120).slice(0, 14).map((d) => d.innerText.replace(/\n/g, ' · '));
  });
const modalText = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && e.getClientRects().length && /Ləğv et|Yadda saxla|Əlavə et|Mənbə/.test(e.innerText)).at(-1);
    return c ? c.innerText.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 24) : null;
  });
const addOne = async (p, primary, placeholder, value) => {
  if (!(await modalText(p))) {
    await p.getByText(primary, { exact: true }).first().click();
    await wait(p, 500);
  }
  await p.getByPlaceholder(placeholder).fill(value);
  await wait(p, 150);
  await p.getByText('Əlavə et', { exact: true }).last().click();
  await wait(p, 600);
  const out = { value, toasts: await toasts(p), open: Boolean(await modalText(p)) };
  return out;
};
try {
  const p = await openAs(browser, width);
  await tab(p, width, 'losses');
  show('losses rows', await listText(p));
  for (const v of ['Quruma.', 'saxta dolu', 'Qu']) show('losses add', await addOne(p, 'Yeni səbəb', 'məs. Dolu', v));
  await p.getByText('Ləğv et', { exact: true }).last().click().catch(() => {});
  await wait(p, 400);
  await tab(p, width, 'varieties');
  show('varieties rows', (await listText(p)).length);
  for (const v of ['GOLDEN-DELICIOUS', 'Fuji.']) show('varieties add', await addOne(p, 'Yeni sort', 'məs. Qırmızı Aport', v));
  await p.getByText('Ləğv et', { exact: true }).last().click().catch(() => {});
  await wait(p, 400);
  // Golden Delicious detail before and after a base edit of «Yetişmə».
  await p.getByText('Golden Delicious', { exact: true }).first().click();
  await wait(p, 600);
  show('detail before', await modalText(p));
  await p.getByText('Redaktə et', { exact: true }).last().click();
  await wait(p, 600);
  await p.getByPlaceholder('məs. Payız').fill('Yay');
  await p.getByText('Yadda saxla', { exact: true }).last().click();
  await wait(p, 700);
  await p.getByText('Golden Delicious', { exact: true }).first().click();
  await wait(p, 600);
  show('detail after ripen Yay', await modalText(p));
  await p.context().close();

  const m = await openAs(browser, width, 'test@agroshefa.az');
  await tab(m, width, 'varieties');
  show('Mühasib banner', await m.evaluate(() => [...document.querySelectorAll('div')].map((d) => d.innerText).find((t) => /yalnız baxış/.test(t) && t.length < 200) ?? null));
  await m.context().close();
} finally {
  await browser.close();
}
