import { chromium, APP_URL, openProto } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/proto.mjs';
export { chromium, APP_URL, openProto };

/** App page logged in; `init` runs before every document (farm scope, fetch patches). */
export async function app(browser, { path = '/plantings', width = 1280, email = 'sahib@shoomla.az', init, initArg } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  if (init) await context.addInitScript(init, initArg);
  const page = await context.newPage();
  await page.goto(APP_URL + path);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  return page;
}

export const allFarms = () => {
  if (location.port === '5173')
    localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: 'all' }, version: 1 }));
};

export async function go(page, path) {
  await page.goto(APP_URL + path);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(700);
}
