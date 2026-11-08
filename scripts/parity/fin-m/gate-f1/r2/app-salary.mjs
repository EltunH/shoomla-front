// Gate F1 round 2 (app): Məsrəf › «Maaş hesabla» › every «Ödə — qalıq …» / «Ödə» (previous months) button, the payment
// it opens (head, intro, amount, preview body with `recordId`), then «Çıxar» on its record.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-f1/r2/app-salary.mjs [width] [email] [create]
// `create` first runs the month for the first employee as owed (no money now), so the row shows «Ödə — qalıq».
import { chromium, openApp } from '../../../a3-sz/gate-s1/lib.mjs';
import { card, layers, show } from '../lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();
const wait = (p, ms = 1300) => p.waitForTimeout(ms);
const previews = [];
const brief = async (p) => {
  const c = await card(p);
  return c && {
    title: c.title?.split(' | ')[0],
    intro: c.intro?.split(' | ')[0],
    amount: c.amountInput,
    min: c.dateMin,
    over: c.text.find((t) => /Əminsinizsə davam edin\.$/.test(t)) ?? null,
    picks: c.text.filter((t) => /^(SEÇİLİB|Seç|Çıxar)$|^[A-ZƏİ]{2}-\d+$/.test(t)).join(' '),
    preview: previews.at(-1),
  };
};
try {
  const p = await openApp(browser, width, email, '/finance?tab=opex');
  p.on('response', async (r) => {
    if (r.request().method() === 'POST' && /\/payments\/preview$/.test(r.url())) {
      const body = JSON.parse(r.request().postData() ?? '{}');
      delete body.farmId;
      previews.push({ body, open: (await r.json().catch(() => null))?.data?.open });
    }
  });
  await wait(p, 1500);
  await p.getByRole('button', { name: 'Maaş hesabla' }).first().click();
  await wait(p);
  let dialog = p.locator('[role="dialog"]').last();
  if (process.argv[4] === 'create') {
    // the test's path (F1 M-6): first employee only, «Veriləcək», early reason, payer, «Təsdiqlə»
    const boxes = await dialog.getByRole('checkbox').all();
    for (const box of boxes.slice(1)) await box.click();
    await dialog.getByRole('button', { name: 'Veriləcək', exact: true }).click();
    await dialog.getByRole('textbox', { name: 'Səbəb (məcburi)' }).fill('tez yazılır');
    await dialog.getByPlaceholder('işçi axtar…').first().click();
    await p.getByRole('option').first().click();
    await wait(p);
    await dialog.getByRole('button', { name: 'Təsdiqlə' }).click();
    await wait(p, 1800);
    if (!(await p.locator('[role="dialog"]').count())) {
      await p.getByRole('button', { name: 'Maaş hesabla' }).first().click();
      await wait(p);
    }
    dialog = p.locator('[role="dialog"]').last();
  }
  const pays = dialog.getByRole('button', { name: /^Ödə( — qalıq|$)/ });
  const labels = await pays.allInnerTexts();
  show('salary pay buttons', labels);
  show('salary rows', await dialog.evaluate((d) => d.innerText.split('\n').filter((t) => /MW-|qalıq|əvvəlki/.test(t)).slice(0, 12)));
  if (labels.length) {
    await pays.first().click();
    await wait(p, 1800);
    show('layers', await layers(p));
    show('S1 payment', await brief(p));
    const out = p.locator('[role="dialog"] li').filter({ has: p.getByRole('button', { name: 'Çıxar' }) });
    if (await out.count()) {
      await out.first().getByRole('button', { name: 'Çıxar' }).click();
      await wait(p, 1500);
      show('S2 after Çıxar', await brief(p));
    }
  }
} finally {
  await browser.close();
}
