// Group LF pre-gate reader checks: a read-only probe of a drawer's controls (labels, roles, options), used to write
// the lfx-*.mjs selectors. Nothing is saved.
// Usage: node scripts/parity/s3-lf/lfx-probe.mjs <path> <button name> [width=1280] [email] > <outside the repo>
import { chromium, dlg, show, spa, start, wait } from './lfx-lib.mjs';

const [path, button, w, email] = process.argv.slice(2);
const width = Number(w ?? 1280);
const browser = await chromium.launch();
try {
  const p = await start(browser, path.split('#')[0], width, email ?? 'sahib@shoomla.az');
  await spa(p, path.split('#')[0]);
  await p.getByRole('button', { name: button }).first().click();
  await wait(p, 1500);
  show('controls', await dlg(p).evaluate((d) => [...d.querySelectorAll('input, select, textarea, button, [role=combobox], [role=switch], [role=checkbox]')]
    .filter((e) => e.getClientRects().length)
    .map((e) => {
      const label = e.getAttribute('aria-label') ?? e.labels?.[0]?.innerText?.trim() ?? '';
      const opts = e.tagName === 'SELECT' ? ` [${[...e.options].map((o) => o.text).slice(0, 8).join(' / ')}]` : '';
      return `${e.tagName}${e.type ? `:${e.type}` : ''}${e.getAttribute('role') ? `#${e.getAttribute('role')}` : ''} «${label.slice(0, 60)}» ph «${e.placeholder ?? ''}» txt «${e.tagName === 'BUTTON' ? e.innerText.trim().slice(0, 40) : ''}» val «${e.value ?? ''}»${opts}`;
    })));
} finally {
  await browser.close();
}
