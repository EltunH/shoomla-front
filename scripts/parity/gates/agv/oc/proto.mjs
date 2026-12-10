// Usage: SHOOMLA_OWNER_DATA=... node scripts/parity/gates/agv/oc/proto.mjs [width] - prototype Gəlir head note
// (P:1445-1455, P:12700-12705) and «Yeni rol» (P:16344, P:16591) with the owner's data.
import { box, openProto, save, withBrowser } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const height = width < 500 ? 844 : 900;
const log = [];
await withBrowser(async (browser) => {
  const page = await openProto(browser, width, height);
  const click = async (text) => {
    const el = page.getByText(text, { exact: true }).first();
    if (!(await el.isVisible().catch(() => false))) {
      const menu = page.locator('button[title*="Menyu"], button[aria-label*="enu"]').first();
      if (await menu.count()) await menu.click().catch(() => {});
      await page.waitForTimeout(400);
    }
    await page.getByText(text, { exact: true }).first().click();
    await page.waitForTimeout(1200);
  };
  await click('Maliyyə');
  await click('Gəlir').catch((e) => log.push({ gelir: String(e).slice(0, 120) }));
  const head = page.getByText(/^Satış xülasəsi/).first();
  const card = head.locator('xpath=..');
  log.push({ card: (await card.innerText().catch((e) => String(e))).slice(0, 800) });
  const note = page.getByText(/^(Canlı maya|Maya dəyəri =)/).first();
  log.push({ note: await box(note).catch((e) => String(e).slice(0, 200)) });
  // «Yeni rol»
  await click('Reyestr').catch((e) => log.push({ reg: String(e).slice(0, 120) }));
  await click('Sistem girişi & Rollar').catch((e) => log.push({ users: String(e).slice(0, 120) }));
  await page.getByText('Yeni rol', { exact: false }).first().click().catch((e) => log.push({ add: String(e).slice(0, 120) }));
  await page.waitForTimeout(800);
  const input = page.locator('input[placeholder="məs. Mühasib"]').first();
  log.push({ roleInput: await input.evaluate((el) => ({ maxLength: el.maxLength, focused: el === document.activeElement })).catch((e) => String(e).slice(0, 120)) });
  for (const name of ['Aqronom', 'Mühasib', 'Operator', 'Menecer']) {
    await input.fill(name).catch(() => {});
    await page.getByRole('button', { name: /Yarat|Saxla|Əlavə et/ }).last().click().catch((e) => log.push({ save: String(e).slice(0, 120) }));
    await page.waitForTimeout(700);
    const body = await page.locator('body').innerText();
    const m = body.match(/«[^»]*» adlı rol artıq var\.?/);
    log.push({ name, refused: m ? m[0] : null, formOpen: await input.isVisible().catch(() => false) });
    if (!(await input.isVisible().catch(() => false))) {
      await page.getByText('Yeni rol', { exact: false }).first().click().catch(() => {});
      await page.waitForTimeout(600);
    }
  }
  await page.context().close();
});
save(`proto-${width}.json`, log);
console.log(JSON.stringify(log, null, 1).slice(0, 5000));
