// S3 B5 (audit D-3, D-4, D-6) app side: the «Yeni gəlir» drawer stock line, warning box and «Qəbul edən» options.
// Same states as `proto.mjs` of this folder. Dev server 5173 (MSW). A page load resets the mock DB.
// Usage: node scripts/parity/s3-b5/app.mjs [width] [stock|warn|recv|all] [email]
import { chromium, login, show, pickFarm } from '../s3-b4/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const email = process.argv[4] ?? 'sahib@shoomla.az';
const on = (k) => part === 'all' || part === k;
const browser = await chromium.launch();

const drawerOf = (p) => p.getByRole('dialog', { name: 'Yeni gəlir' });
async function openDrawer(p) {
  await p.getByRole('button', { name: /Yeni gəlir/ }).first().click();
  await drawerOf(p).waitFor();
  await p.waitForTimeout(500);
  return drawerOf(p);
}
async function options(p, d, label) {
  const box = d.getByRole('combobox', { name: label });
  await box.click();
  await p.waitForTimeout(300);
  const items = await p.getByRole('listbox').getByRole('option').allInnerTexts();
  await p.keyboard.press('Escape');
  await p.waitForTimeout(150);
  return items.map((x) => x.trim());
}
async function pick(p, d, label, text) {
  const box = d.getByRole('combobox', { name: label });
  await box.click();
  await box.fill(text);
  await p.waitForTimeout(300);
  await p.getByRole('listbox').getByRole('option').filter({ hasText: text }).first().click();
  await p.waitForTimeout(500);
}
const watched = async (d) =>
  (await d.innerText())
    .split('\n')
    .map((x) => x.trim())
    .filter((x) => /^Bu sezon|ÇOXDUR|Jurnaldakı|Sərbəst yazılan|əkmə qeydi yoxdur/.test(x));

try {
  if (on('stock') || on('warn')) {
    const p = await login(browser, { width, email, path: '/finance?tab=income' });
    const d = await openDrawer(p);
    const sorts = (await options(p, d, /^Məhsul & sort/)).filter((x) => !x.startsWith('Digər'));
    show('S0 sorts', sorts);
    const qty = d.getByRole('textbox', { name: /^Miqdar/ });
    const price = d.getByRole('textbox', { name: /^Qiymət/ });
    for (const label of sorts) {
      const name = label.split(' · ')[0];
      await pick(p, d, /^Məhsul & sort/, name.split(' — ')[0]);
      show(`S1 «${name}» no qty`, await watched(d));
      for (const q of ['1', '99999']) {
        await qty.fill(q);
        await price.fill('1');
        await p.waitForTimeout(900);
        show(`S1 «${name}» qty ${q}`, await watched(d));
      }
      await qty.fill('');
    }
    await pick(p, d, /^Məhsul & sort/, 'Digər');
    show('W1 Digər məhsul (sale)', await watched(d));
    await d.getByRole('button', { name: 'Xidmət / Digər gəlir' }).click();
    await p.waitForTimeout(400);
    show('W2 other kind, product still Digər', await watched(d));
    await p.context().close();
  }

  if (on('recv')) {
    for (const farm of ['Quba Bağı', 'Şamaxı Bağı']) {
      const p = await login(browser, { width, email, path: '/finance?tab=income' });
      if (farm !== 'Quba Bağı') await pickFarm(p, farm);
      const d = await openDrawer(p);
      show(`R ${farm} cash`, await options(p, d, /^Qəbul edən/));
      await d.getByRole('button', { name: 'Nisyə (borc)' }).click();
      await p.waitForTimeout(300);
      show(`R ${farm} nisyə no beh`, await d.getByRole('combobox', { name: /^Qəbul edən/ }).count());
      await p.context().close();
    }
  }
} finally {
  await browser.close();
}
