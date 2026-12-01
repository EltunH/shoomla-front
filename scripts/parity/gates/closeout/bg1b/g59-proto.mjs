// BG1b closeout G-59, prototype side: the day-labour category form with a women's rate of «.» / «,» / «..» (an optional
// field). Reads the save button state (P:16424-16435 caOk), saves, and reads the stored row (P:16551-16553 `nn`).
// Throw-away browser context seeded from the owner data; the owner file is never touched.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/closeout/bg1b/g59-proto.mjs [width=1280]
import { chromium, openAs, regTab, topModal, fillOv, clickBtn, toasts, stored, show, wait } from '../../../s3-rs/rs-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const saveBtn = async (p) => (await topModal(p))?.buttons.find((b) => /^Əlavə et/.test(b));

try {
  for (const women of ['.', ',', '..', '12.']) {
    const p = await openAs(browser, width);
    await regTab(p, width, 'workers');
    await p.locator('main button', { hasText: /^\s*Yeni kateqoriya\s*$/ }).first().click();
    await wait(p, 500);
    const name = `QA Nöqtə ${women}`;
    await fillOv(p, 0, name);
    await fillOv(p, 1, '25');
    await fillOv(p, 2, women);
    const fields = (await topModal(p))?.fields;
    show(`G59 women «${women}» field`, fields?.[3]);
    show(`G59 women «${women}» save`, await saveBtn(p));
    await clickBtn(p, 'Əlavə et');
    await wait(p, 700);
    show(`G59 women «${women}» open after save`, Boolean(await topModal(p)));
    show(`G59 women «${women}» toasts`, await toasts(p));
    show(`G59 women «${women}» stored`, ((await stored(p, 'userRegWorkers')) ?? []).filter((w) => w.name === name));
    await p.context().close();
  }
} finally {
  await browser.close();
}
