// Gate FW check order round 2: the toast click over every Drawer / Modal kind after the G-1 fix (`data-toast`), and
// Escape / overlay click unchanged. Surfaces: plan drawer (/field-work), a finance drawer (/finance), a confirm modal
// (registry deactivate), the attendance dialog (/field-work «Davamiyyət tabeli»). The toast is fired through the page's
// own toast store (same Toaster card as any feature toast).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-order/r2-surfaces.mjs [width]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const mod = (p, part, body, arg) =>
  p.evaluate(
    async ({ part, body, arg }) => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes(part));
      const m = await import(url);
      return new Function('m', 'arg', body)(m, arg);
    },
    { part, body, arg },
  );
const browser = await chromium.launch();
const p = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
const dialogs = () => p.locator('[role="dialog"], [role="alertdialog"]');
const openCount = () => dialogs().count();

async function login() {
  await p.goto('http://localhost:5173/field-work');
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
}
async function clickToast(kind) {
  await mod(p, '/src/shared/ui/toast.ts', `m.toastStore.clear(); m.toast.${kind}('gate round 2 toast'); return 0;`);
  await p.waitForTimeout(400);
  const t = p.locator('[data-toaster] [data-toast]').first();
  const box = await t.boundingBox();
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await p.waitForTimeout(700);
  return { toastsLeft: await p.locator('[data-toaster] [data-toast]').count() };
}
/** A typed marker in the first text input of the top dialog, read back after the click. */
async function mark() {
  const input = dialogs().last().locator('input:not([type]):not([readonly]):not([disabled]):not([role="combobox"]), input[type="text"]:not([readonly]):not([disabled]):not([role="combobox"]), textarea').first();
  if (!(await input.count())) return null;
  await input.fill('gate-r2');
  return input;
}
async function check(name, open, { outside } = {}) {
  await open();
  const n0 = await openCount();
  show(`${name} opened`, await dialogs().last().evaluate((d) => (d.getAttribute('aria-label') || d.querySelector('h2')?.innerText || d.innerText).slice(0, 60)));
  const input = await mark();
  for (const kind of ['error', 'success']) {
    const r = await clickToast(kind);
    show(`${name} toast ${kind} click`, {
      dialogsBefore: n0,
      dialogsAfter: await openCount(),
      kept: input ? await input.inputValue().catch(() => 'gone') : 'no input',
      ...r,
    });
  }
  await p.keyboard.press('Escape');
  await p.waitForTimeout(600);
  show(`${name} Escape`, { dialogsAfter: await openCount() });
  if ((await openCount()) >= n0) {
    // Escape kept it (by design for some); close it for the next step.
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
  }
  if (outside) {
    await open();
    await p.mouse.click(outside[0], outside[1]);
    await p.waitForTimeout(600);
    show(`${name} overlay click at ${outside}`, { dialogsBefore: n0, dialogsAfter: await openCount() });
    if (await openCount()) {
      await p.keyboard.press('Escape');
      await p.waitForTimeout(400);
    }
  }
}

try {
  await login();
  const side = width >= 768 ? [40, 450] : null;
  await check(
    'plan drawer',
    async () => {
      await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click();
      await p.getByRole('dialog', { name: 'Yeni əməliyyat' }).waitFor();
      await p.waitForTimeout(800);
    },
    { outside: side },
  );
  await check(
    'attendance dialog',
    async () => {
      if (!(await p.getByRole('button', { name: /Davamiyyət yaz/ }).count())) {
        await p.getByRole('button', { name: /Davamiyyət tabeli/ }).first().click();
        await p.waitForTimeout(600);
      }
      await p.getByRole('button', { name: /Davamiyyət yaz/ }).first().click();
      await p.waitForTimeout(700);
    },
    { outside: [8, 8 + 450] },
  );
  await p.goto('http://localhost:5173/finance');
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1000);
  const btns = await p.getByRole('button').evaluateAll((b) => b.map((x) => x.innerText.trim()).filter((t) => /Yeni|^\+/.test(t)));
  show('finance buttons', btns);
  await check(
    'finance drawer',
    async () => {
      await p.getByRole('button', { name: btns[0] }).first().click();
      await p.waitForTimeout(900);
    },
    { outside: side },
  );
  await p.goto('http://localhost:5173/registry/customers');
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1000);
  await check(
    'confirm modal (deactivate)',
    async () => {
      await p.getByRole('switch', { name: /aktivlik/ }).first().click();
      await p.waitForTimeout(600);
    },
    { outside: [8, 450] },
  );
  show('confirm modal title seen', await p.locator('body').innerText().then((t) => /deaktiv edilsin/.test(t)));
} catch (e) {
  console.error(String(e).slice(0, 400));
} finally {
  await browser.close();
}
