// S3 B11e1 on the prototype: «Tara sayımı» at a party and on another farm, the type delete save, and «Say balansı köhnə
// qaldı» after a finance cancel of a tara money record (MS-049 ↔ TA-013). Quba Bağı, Sahib, owner data.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/count-proto.mjs [width]
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';
import { finTab } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 350) => p.waitForTimeout(ms);
const card = (p) => p.locator('div.agri-modal-card').last();
const modal = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('div.agri-modal-card')].at(-1);
    if (!c) return null;
    const r = c.getBoundingClientRect();
    const vis = (e) => e.offsetParent !== null;
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean).filter((t) => t.length < 200),
      selects: [...c.querySelectorAll('select')].map((s) => `${s.value}=${s.options[s.selectedIndex]?.text} [${[...s.options].map((o) => o.text).join(' / ')}]`),
      buttons: [...c.querySelectorAll('button')].filter(vis).map((b) => { const s = getComputedStyle(b); const q = b.getBoundingClientRect(); return `${b.innerText.trim()} ${Math.round(q.width)}x${Math.round(q.height)} ${s.backgroundColor} ${s.color} ${s.fontSize}/${s.fontWeight} pad ${s.padding} rad ${s.borderRadius}`; }),
    };
  });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).zIndex === '130').map((e) => e.innerText.replace(/\n+/g, ' ').trim()).filter(Boolean));
const toTara = async (p) => {
  await protoNav(p, width, 'Materiallar & Anbar');
  await p.getByRole('button', { name: /^Tara$/ }).first().click();
  await wait(p, 700);
};

try {
  const p = await openProto(browser, width);
  await toTara(p);
  // P. count at a party, then on another farm
  await p.getByRole('button', { name: /^Sayım$/ }).click();
  await wait(p);
  const sel = (i) => card(p).locator('select').nth(i);
  await sel(1).selectOption({ label: 'Bim' });
  await wait(p);
  show('P0 Bim at Quba', await modal(p));
  await sel(0).selectOption({ label: 'Fermer dostu' });
  await wait(p);
  show('P1 Fermer dostu', await modal(p));
  await sel(0).selectOption({ label: 'Şamaxı Bağı' });
  await wait(p);
  show('P2 Şamaxı Bağı (type was Bim)', await modal(p));
  await sel(0).selectOption({ label: 'Test' });
  await wait(p);
  show('P3 Test farm', await modal(p));
  await card(p).getByRole('button', { name: /^İmtina$/ }).click();
  await wait(p);

  // X. delete save
  const rowOf = (name) => p.locator('div, tr').filter({ hasText: new RegExp(`^${name}`) });
  const trash = p.locator('button[title="Sil (yalnız qəbzsiz növ)"]');
  show('X0 trash count', await trash.count());
  const names = await p.evaluate(() => [...document.querySelectorAll('button[title="Sil (yalnız qəbzsiz növ)"]')].map((b) => b.closest('div[style*="display:flex"], tr')?.innerText.split('\n')[0]));
  show('X0 rows', names);
  const idx = names.findIndex((n) => /dwadsaw/.test(n ?? ''));
  await trash.nth(idx).click();
  await wait(p);
  show('X3 modal', await modal(p));
  await card(p).getByRole('button', { name: /^Sil$/ }).click();
  await wait(p, 600);
  show('X3 toasts', await toasts(p));
  show('X3 dwadsaw rows left', await p.evaluate(() => [...document.querySelectorAll('button[title="Sil (yalnız qəbzsiz növ)"]')].length));
  void rowOf;

  // S. stale balance after a finance cancel
  await protoNav(p, width, 'Maliyyə');
  await wait(p, 500);
  await finTab(p, 'Məsrəf');
  await p.locator('input[placeholder^="axtar: tərəf"]').fill('MS-049');
  await wait(p, 600);
  const hit = await p.evaluate(() => {
    const row = [...document.querySelectorAll('tr')].find((e) => /MS-049/.test(e.innerText));
    if (!row) return null;
    row.setAttribute('data-pwrow', '1');
    return row.innerText.replace(/\n+/g, ' | ');
  });
  show('S0 MS-049 row', hit);
  show('S0 row buttons', await p.locator('[data-pwrow="1"] button').evaluateAll((b) => b.map((x) => `${x.innerText.trim()}|${x.title}`)));
  const cancelBtn = p.locator('[data-pwrow="1"] button[title="Ləğv et"]');
  show('S0 cancel buttons', await cancelBtn.count());
  if (await cancelBtn.count()) {
    await cancelBtn.first().click();
    await wait(p);
    show('S1 cancel modal', await modal(p));
    await card(p).locator('textarea').fill('test ləğv');
    await card(p).locator('textarea').dispatchEvent('change');
    await wait(p);
    await card(p).getByRole('button').last().click();
    await wait(p, 900);
    show('S2 toasts', await toasts(p));
    show('S2 stale modal', await modal(p));
    if (await modal(p)) {
      await card(p).getByRole('button', { name: /Sayıma keç/ }).click();
      await wait(p, 900);
      show('S3 after Sayıma keç', await modal(p));
    }
  }
} finally {
  await browser.close();
}
