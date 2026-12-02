// AU5 fix round 1, prototype side (127.0.0.1:8090, owner data SHOOMLA_OWNER_DATA), nothing saved outside the headless tab:
// G-8 a sale whose party is cleared in the tab's own storage (the form needs a party, P:15654, so the owner data has
// none): what its search row reads (P:14340 `r.party||r.cat`); G-6 the header's children and gaps at 1280 (the search
// box `flex:1; max-width:340px` gets what they leave); G-3 the list right after a new text (synchronous, P:14326-14327);
// G-4 a hovered row's tint (P:210 `.agri-row`).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/au5/fix-r1/p-proto.mjs > scripts/parity/gates/au5/fix-r1/out/p-proto.txt
import { openProto } from '../../../proto.mjs';
import { show, wait } from '../../bg5/lib.mjs';
import { launch } from '../../bg5/lock.mjs';

const browser = await launch();
const box = (p) => p.locator('header input[placeholder^="Axtarış"]');
const rows = (p) =>
  p.evaluate(() => {
    const dd = document
      .querySelector('header input[placeholder^="Axtarış"]')
      ?.parentElement?.querySelector('div[style*="max-height"]');
    return dd ? [...dd.querySelectorAll('div.agri-row')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()) : null;
  });
try {
  const p = await openProto(browser, 1280);
  // G-6: the header row's direct children (x, width) and its gap / padding.
  show(
    'G-6 header',
    await p.evaluate(() => {
      const input = document.querySelector('header input[placeholder^="Axtarış"]');
      const wrap = input.parentElement;
      const row = wrap.parentElement;
      const cs = getComputedStyle(row);
      return {
        row: { width: Math.round(row.getBoundingClientRect().width), gap: cs.gap, padding: cs.padding },
        children: [...row.children]
          .filter((c) => c.getBoundingClientRect().width > 0)
          .map((c) => {
            const r = c.getBoundingClientRect();
            return `${Math.round(r.x)}+${Math.round(r.width)} ${c.tagName.toLowerCase()} «${(c.innerText || c.getAttribute('title') || '').replace(/\s+/g, ' ').slice(0, 30)}» flex:${getComputedStyle(c).flex}`;
          }),
      };
    }),
  );
  // G-3: one key after another, the list read at once.
  await box(p).fill('bakı');
  await wait(p, 300);
  show('G-3 «bakı»', await rows(p));
  await box(p).fill('zzzz');
  show('G-3 «zzzz» at once', await rows(p));
  await wait(p, 300);
  // G-4: hover row 2 then read every row's background.
  await box(p).fill('Sİ-0');
  await wait(p, 300);
  await p.locator('header div[style*="max-height"] div.agri-row').nth(1).hover();
  await wait(p, 200);
  show(
    'G-4 row backgrounds',
    await p.evaluate(() =>
      [...document.querySelectorAll('header div[style*="max-height"] div.agri-row')].map((r) => getComputedStyle(r).backgroundColor),
    ),
  );
  await box(p).fill('');
  // G-8: clear the party of the first product sale in the tab's storage and reload.
  const doc = await p.evaluate(() => {
    // The canonical store (`shoomlaDemo.v1` is the marketing copy, sources/CLAUDE.md).
    for (const key of ['agriUserData.v1']) {
      let value;
      try {
        value = JSON.parse(localStorage.getItem(key));
      } catch {
        continue;
      }
      if (!value || !Array.isArray(value.userFin)) continue;
      const sale = value.userFin.find((r) => r.kind === 'gelir' && r.product && r.party);
      if (!sale) continue;
      const before = { docNo: sale.docNo, party: sale.party, cat: sale.cat ?? null, product: sale.product };
      sale.party = '';
      localStorage.setItem(key, JSON.stringify(value));
      return { key, before };
    }
    return null;
  });
  show('G-8 cleared', doc);
  if (doc) {
    await p.reload();
    await wait(p, 1500);
    const login = p.getByRole('button', { name: 'Daxil ol' });
    if (await login.count()) {
      await login.click();
      await wait(p, 1500);
    }
    await box(p).fill(doc.before.docNo);
    await wait(p, 300);
    show(`G-8 «${doc.before.docNo}» rows`, await rows(p));
  }
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
