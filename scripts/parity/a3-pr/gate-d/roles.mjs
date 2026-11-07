// Gate A3-PR D: who gets «Sil» and the confirm. App demo logins; prototype Sahib and qa-baxis (view role: the save is
// refused with a toast, P:7580-7585).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-d/roles.mjs [proto|app]
import { chromium, open, show, read, toasts, isOpen, protoNav } from './lib.mjs';

const side = process.argv[2] ?? 'app';
const browser = await chromium.launch();
const emails =
  side === 'app'
    ? ['sahib', 'menecer', 'muhasib', 'aqronom', 'operator', 'baxis'].map((n) => `${n}@shoomla.az`)
    : ['sahib@agroshefa.az', 'qa-baxis@qa.az'];
try {
  for (const email of emails) {
    const p = await open(browser, side, 1280, { email, noNav: true });
    if (side === 'proto') {
      const nav = p.locator('.agri-nav', { hasText: 'Əkmələr & Mövsümlər' });
      if (!(await nav.count())) {
        show(email, 'no Əkmələr nav');
        await p.context().close();
        continue;
      }
      await protoNav(p, 1280);
      // Şaftalı «2-ci kvartal» Redhaven: a plain delete in the owner data.
      await p.locator('[data-screen-label="Kvartallar"] .agri-row').nth(6).click();
      await p.waitForTimeout(600);
      const m = p.locator('[data-screen-label="Kvartal detalı"] .agri-row');
      const idx = (await m.allInnerTexts()).findIndex((t) => /^Redhaven/.test(t));
      await m.nth(idx).click();
      await p.waitForTimeout(400);
      await m.nth(idx).locator('xpath=..').getByRole('button', { name: /^Sil$/ }).click();
      await p.waitForTimeout(500);
      const d = await read(p);
      show(`${email} dialog`, d && { card: `${d.card.w}x${d.card.h}`, label: d.label?.text, sil: d.buttons.at(-1)?.backgroundColor });
      await p.getByRole('button', { name: /^Sil$/ }).last().click();
      await p.waitForTimeout(500);
      show(`${email} after Sil: toasts / open`, [await toasts(p), await isOpen(p)]);
      await p.context().close();
      continue;
    }
    const parcel = p.getByRole('button', { name: /^2-ci kvartal$/ });
    if (!(await parcel.count())) {
      show(email, { url: p.url(), parcel: false });
      await p.context().close();
      continue;
    }
    await parcel.first().click();
    await p.waitForTimeout(700);
    const cards = p.locator('li [aria-expanded]');
    if (await cards.count()) await cards.first().click();
    await p.waitForTimeout(400);
    const sil = p.locator('li').getByRole('button', { name: /^Sil$/ });
    const n = await sil.count();
    let d = null;
    if (n) {
      await sil.first().click();
      await p.waitForTimeout(1000);
      const r = await read(p);
      d = r && { card: `${r.card.w}x${r.card.h}`, block: r.block?.text.slice(0, 50) ?? r.label?.text.slice(0, 40), skeleton: r.skeleton };
    }
    show(email, { sil: n, dialog: d });
    await p.context().close();
  }
} finally {
  await browser.close();
}
