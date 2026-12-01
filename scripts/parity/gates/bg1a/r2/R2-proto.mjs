// Gate BG1a round 2: the prototype half of the re-checked controls, owner data, Sahib (and the Mühasib login for the
// reader texts): units creates with a base unit's name (G-1, G-27), «Yeni kateqoriya» with a used / unused base
// category (G-9), the task norm cell and detail on an orchard and under «Bütün bağlar» (G-15, G-16), the varieties
// list under «Bütün bağlar» (G-11).
// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/bg1a/r2/R2-proto.mjs [width=1280]
import { chromium, protoFarm } from '../../../a3-pl/gate/h.mjs';
import { openAs, tab, toasts, show, wait } from '../../../s3-rc/rc1-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const modalText = (p) =>
  p.evaluate(() => {
    const m = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'fixed' && Number(getComputedStyle(d).zIndex) >= 80 && d.getClientRects().length).at(-1);
    return m ? m.innerText.replace(/\s+/g, ' ').slice(0, 400) : null;
  });
const view = (p) => p.evaluate(() => {
  const main = document.querySelector('main');
  const vis = (e) => e.getClientRects().length > 0;
  const table = [...main.querySelectorAll('table')].filter(vis).at(-1);
  if (table) {
    return [...table.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => {
      const i = td.querySelector('input'); if (i) return `input[${i.value}|${i.placeholder}]`;
      const b = td.querySelector('button'); if (b && !td.innerText.trim()) return `btn(${b.title})`;
      return td.innerText.trim().replace(/\n/g, ' ');
    }).join(' | '));
  }
  return [...main.querySelectorAll('div')].filter((d) => vis(d) && d.style.borderRadius === '12px' && d.innerText.length < 200).map((d) => {
    const i = d.querySelector('input');
    return `${d.innerText.replace(/\n+/g, ' | ')}${i ? ` input[${i.value}|${i.placeholder}]` : ''}`;
  });
});
const closeModal = async (p) => {
  const cancel = p.locator('button', { hasText: /^(Ləğv et|Bağla)$/ }).last();
  if (await cancel.count()) await cancel.click(); else await p.keyboard.press('Escape');
  await wait(p, 400);
};
const detailNorm = async (p, name) => {
  await p.locator('main').getByText(name, { exact: true }).first().click(); await wait(p, 700);
  const t = await modalText(p);
  // The detail closes by its first button (the × / «Bağla», as A-units-proto.mjs).
  await p.locator('div[style*="position: fixed"] button').first().click().catch(() => {});
  await wait(p, 400);
  return t?.match(/Norma — adambaşı\/gün (.{0,60})/)?.[1] ?? t?.slice(0, 160) ?? null;
};
try {
  const p = await openAs(browser, width);
  // G-1 / G-27: units.
  await tab(p, width, 'units');
  for (const [name, short] of [['Kiloqram', 'k2'], ['kq', 'kq'], ['Hektar', 'h2'], ['Kilo', 'kq']]) {
    await p.getByRole('button', { name: 'Yeni vahid' }).click(); await wait(p, 500);
    const inputs = p.locator('input[placeholder="məs. Litr"], input[placeholder="məs. l"]');
    await inputs.nth(0).fill(name); await inputs.nth(1).fill(short); await wait(p, 200);
    await p.getByRole('button', { name: 'Əlavə et' }).click(); await wait(p, 700);
    show(`U create «${name}» / «${short}»`, { modal: (await modalText(p))?.slice(0, 120) ?? null, toasts: await toasts(p) });
    if (await modalText(p)) await p.getByRole('button', { name: 'Ləğv et' }).click().catch(() => {});
    await wait(p, 300);
  }
  // G-9: product categories (the chip strip's «Yeni kateqoriya» is a desktop control).
  await tab(p, width, 'products');
  if (width >= 960) {
    for (const typed of ['Üzüm', 'Meyvə', 'ÜZÜM']) {
      await p.locator('main button', { hasText: 'Yeni kateqoriya' }).click(); await wait(p, 600);
      await p.locator('div[style*="position: fixed"] input').last().fill(typed); await wait(p, 200);
      await p.getByRole('button', { name: 'Əlavə et' }).last().click(); await wait(p, 700);
      show(`PC «${typed}»`, { modal: (await modalText(p))?.slice(0, 120) ?? null, toasts: await toasts(p) });
      if (await modalText(p)) await closeModal(p);
    }
  }
  // G-15 / G-16: tasks on Quba, then «Bütün bağlar».
  await tab(p, width, 'tasks');
  show('T Quba rows', await view(p));
  show('T Quba detail Budama', await detailNorm(p, 'Budama'));
  show('T Quba detail Dərmanlama', await detailNorm(p, 'Dərmanlama'));
  await protoFarm(p, 'Bütün bağlar');
  await tab(p, width, 'tasks');
  show('T Bütün bağlar rows', await view(p));
  show('T Bütün bağlar detail Budama', await detailNorm(p, 'Budama'));
  // G-11: varieties under «Bütün bağlar».
  await tab(p, width, 'varieties');
  show('V Bütün bağlar rows', await view(p));
  await p.context().close();
  // Reader texts (Mühasib).
  const q = await openAs(browser, width, 'test@agroshefa.az');
  await tab(q, width, 'tasks');
  show('T Mühasib Quba rows', (await view(q)).slice(0, 9));
  show('T Mühasib Quba detail Budama', await detailNorm(q, 'Budama'));
  await protoFarm(q, 'Bütün bağlar');
  await tab(q, width, 'tasks');
  show('T Mühasib Bütün bağlar rows', (await view(q)).slice(0, 9));
  await q.context().close();
} finally {
  await browser.close();
}
