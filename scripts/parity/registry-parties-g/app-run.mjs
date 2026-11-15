// Group registry parties: the app live (MSW mock), the counterpart of proto-run.mjs. Parts: D = detail of every party of
// the three lists (AR-09), X = the delete dialog from the detail «Sil», then «Ləğv et» (AR-10), A = «Bütün bağlar» (AR-03).
// Usage: node scripts/parity/registry-parties-g/app-run.mjs [width] [email] [parts, e.g. DXA]
// Waits on elements and network idle, never a fixed time.
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const parts = process.argv[4] ?? 'DXA';
const phone = width < 820;
const log = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();

const dialogDump = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].at(-1);
    if (!d) return null;
    const r = d.getBoundingClientRect();
    const caption = [...d.querySelectorAll('p')].find((e) => /canlı|live/i.test(e.textContent));
    const cs = caption && getComputedStyle(caption);
    const block = caption?.parentElement;
    const bs = block && getComputedStyle(block);
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      caption: cs && `${cs.fontSize}/${cs.fontWeight}/${cs.color}/${cs.letterSpacing}/${cs.textTransform}`,
      block: bs && `${bs.borderTopColor}/${bs.marginTop}/${bs.paddingTop}`,
      buttons: [...d.querySelectorAll('button')]
        .filter((b) => b.offsetParent)
        .map((b) => {
          const s = getComputedStyle(b);
          return `${b.innerText.trim() || b.getAttribute('aria-label') || 'x'}|${s.backgroundColor}|${s.color}|${s.cursor}|${b.disabled ? 'disabled' : ''}`;
        }),
    };
  });
// Network idle, then no running CSS transition (a button fading from its disabled grey to red was read mid-way).
const settle = async (p) => {
  await p.waitForLoadState('networkidle').catch(() => {});
  await p
    .waitForFunction(() => document.getAnimations().every((a) => !(a instanceof CSSTransition)))
    .catch(() => {});
};
const closeDialog = async (p) => {
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => !document.querySelector('[role="dialog"], [role="alertdialog"]'));
};

async function pickFarm(p, name) {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await settle(p);
}

const names = (p) =>
  p.evaluate((phone) => {
    if (phone) return [...document.querySelectorAll('main ul li button.text-start')].map((b) => b.innerText.split('\n')[0]);
    return [...document.querySelectorAll('main table tbody tr')].map((r) => r.cells[0]?.innerText.trim());
  }, phone);

try {
  for (const seg of ['customers', 'suppliers', 'landowners']) {
    const p = await openApp(browser, `/registry/${seg}`, width, 900, email);
    await p.locator(phone ? 'main ul li' : 'main table tbody tr').first().waitFor();
    log(`L ${seg} head`, (await p.locator('main').innerText()).split('\n').slice(0, 6));
    const list = await names(p);
    log(`L ${seg} rows`, list);
    if (parts.includes('D') || parts.includes('X')) {
      for (const [i, name] of list.entries()) {
        if (phone && i > 1) break;
        await (phone
          ? p.locator('main ul li button.text-start').nth(i)
          : p.locator('main table tbody tr').nth(i).getByRole('button').first()
        ).click();
        await p.getByRole('dialog').waitFor();
        await settle(p);
        if (parts.includes('D')) log(`D ${seg} ${name}`, await dialogDump(p));
        const del = p.getByRole('dialog').getByRole('button', { name: /^Sil$/ });
        if (parts.includes('X') && (await del.isVisible().catch(() => false))) {
          await del.click();
          await p.getByText('Silinsin?').waitFor();
          await settle(p);
          log(`X ${seg} ${name}`, await dialogDump(p));
          await p.getByRole('button', { name: 'Ləğv et' }).click();
          await p.waitForFunction(() => !document.querySelector('[role="alertdialog"]'));
        }
        if (await p.getByRole('dialog').isVisible().catch(() => false)) await closeDialog(p);
      }
    }
    if (parts.includes('A')) {
      await pickFarm(p, 'Bütün bağlar');
      await p.locator('main').getByText(/yalnız baxış|view only/).first().waitFor();
      log(`A ${seg} head`, (await p.locator('main').innerText()).split('\n').slice(0, 14));
      const all = await names(p);
      log(`A ${seg} rows`, all);
      if (all.length && !phone) {
        await p.locator('main table tbody tr').first().getByRole('button').first().click();
        await p.getByRole('dialog').waitFor();
        await settle(p);
        log(`A ${seg} detail #0`, await dialogDump(p));
        await closeDialog(p);
      }
    }
    log(`overflow ${seg}`, await p.evaluate(() => `${document.documentElement.scrollWidth}/${innerWidth}`));
    await p.context().close();
  }
} catch (error) {
  console.error('FAILED', error);
  process.exitCode = 1;
} finally {
  await browser.close();
}
