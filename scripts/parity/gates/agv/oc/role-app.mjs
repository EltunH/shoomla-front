// Usage: node scripts/parity/gates/agv/oc/role-app.mjs [width] - «Yeni rol» (OC-7, OC-7b, OC-7c) edge set on the app.
import { box, openApp, save, withBrowser } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const height = width < 500 ? 844 : 900;
const log = [];
const posts = [];
await withBrowser(async (browser) => {
  const page = await openApp(browser, '/registry/users', width, height);
  page.on('request', (r) => {
    if (r.method() === 'POST' && /role/i.test(r.url())) posts.push({ url: r.url(), body: r.postData() });
  });
  await page.waitForTimeout(1500);
  log.push({ url: page.url() });
  const add = page.getByRole('button', { name: 'Yeni rol' });
  log.push({ addCount: await add.count() });
  await add.first().scrollIntoViewIfNeeded();
  const open = async () => {
    await add.first().click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor({ timeout: 5000 });
    return dialog;
  };
  let dialog = await open();
  const input = dialog.getByRole('textbox');
  const save = dialog.getByRole('button', { name: /Yarat|Saxla|Əlavə et/ });
  log.push({ dialog: await dialog.innerText(), saveName: await save.allInnerTexts(), focused: await input.evaluate((el) => el === document.activeElement) });
  log.push({ dialogBox: await box(dialog), input: await input.evaluate((el) => ({ maxLength: el.maxLength, placeholder: el.placeholder })) });
  const state = async (label) => {
    await page.waitForTimeout(300);
    const err = await dialog.locator('[id$="-error"], [role="alert"], .text-danger').allInnerTexts().catch(() => []);
    log.push({ label, value: await input.inputValue().catch(() => null), saveDisabled: await save.first().isDisabled().catch(() => 'gone'), err, dialogOpen: (await page.getByRole('dialog').count()) > 0 });
  };
  await state('empty');
  await input.fill(' ');
  await state('space');
  await input.fill('a');
  await state('one char');
  await input.fill(' ab ');
  await state('two chars trimmed');
  await input.fill('x'.repeat(70));
  await state('70 typed (fill)');
  await input.fill('');
  await input.pressSequentially('y'.repeat(65), { delay: 0 });
  await state('65 pressed');
  for (const name of ['Aqronom', 'AQRONOM', 'aqronom ', 'Baxış', 'baxis', 'Operator (briqadir)', 'operator briqadir', 'Operator', 'Mühasib', 'Sahib', 'Owner', 'Viewer']) {
    await input.fill(name);
    const before = posts.length;
    await save.first().click();
    await state(`system name «${name}» save (posts +${posts.length - before})`);
  }
  // typed input then Escape: asks first (Q717 a)
  await input.fill('Test rol');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  log.push({ escTyped: await page.getByRole('dialog').allInnerTexts() });
  const back = page.getByRole('button', { name: 'Formaya qayıt' });
  if (await back.count()) await back.click();
  await page.waitForTimeout(300);
  log.push({ afterBack: await input.inputValue().catch(() => 'gone') });
  // outside click with typed input
  await page.mouse.click(5, height - 5);
  await page.waitForTimeout(400);
  log.push({ outsideTyped: await page.getByRole('dialog').allInnerTexts() });
  if (await back.count()) await back.click();
  // a custom role that exists in the seed (duplicate → 422 under the field)
  const existing = await page.locator('th, [role="columnheader"]').allInnerTexts();
  log.push({ matrixHeaders: existing });
  // double click save on a fresh unique name
  await input.fill('Qapı nəzarətçisi');
  const before = posts.length;
  await save.first().dblclick();
  await page.waitForTimeout(1500);
  log.push({ dblclickPosts: posts.length - before, dialogOpen: (await page.getByRole('dialog').count()) > 0, toast: await page.locator('[data-sonner-toast], [role="status"]').allInnerTexts().catch(() => []) });
  // same value again → duplicate of a custom role (backend 422 3.10.5-unique)
  dialog = await open();
  const input2 = dialog.getByRole('textbox');
  await input2.fill('QAPI  nezaretcisi');
  const b2 = posts.length;
  await dialog.getByRole('button', { name: /Yarat|Saxla|Əlavə et/ }).first().click();
  await page.waitForTimeout(1200);
  log.push({ sameAgain: await dialog.innerText().catch(() => 'gone'), posts: posts.length - b2 });
  await input2.fill('');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  log.push({ escEmpty: await page.getByRole('dialog').count() });
  await page.screenshot({ path: new URL(`./out/role-${width}.png`, import.meta.url).pathname.slice(1) });
  await page.context().close();
});
log.push({ posts });
save(`role-app-${width}.json`, log);
console.log(JSON.stringify(log, null, 1).slice(0, 9000));
