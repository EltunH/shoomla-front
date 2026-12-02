// Gate FF round 1: FF-1b, the Operator's plan drawer with a second kvartal (the split note with the share, Q540 a).
// Usage: node scripts/parity/gates/ff/ff1b-probe.mjs [width]
import { dialog, go, open, show, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { WRAP, logOf } from './wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
try {
  const { page: p } = await open(browser, { email: 'operator@shoomla.az', width, init: WRAP });
  await go(p, '/field-work');
  await p.getByRole('button', { name: 'Yeni iş qeydi' }).first().waitFor();
  await wait(p, 800);
  await p.getByRole('button', { name: 'Yeni iş qeydi' }).first().click();
  const d = dialog(p);
  await d.getByText(/Günəmuzd haqqı · \d+ nəfər/).waitFor();
  await d.getByRole('button', { name: /kvartal əlavə|Kvartal əlavə|\+ .*kvartal/i }).first().click();
  await wait(p, 600);
  const controls = await d.locator('select, [role="combobox"]').evaluateAll((els) =>
    els.map((el) => `${el.tagName} ${el.getAttribute('aria-label') ?? el.id} = ${el.value ?? ''} [${[...(el.options ?? [])].map((o) => o.value).slice(0, 6).join(',')}]`),
  );
  show('FF-1b controls', controls);
  const kv = d.locator('[role="combobox"][id*="-kv-"]');
  const n = await kv.count();
  show('FF-1b kvartal comboboxes', n);
  if (n > 1) {
    await kv.nth(1).click();
    await wait(p, 400);
    const options = p.locator('[role="option"]:visible');
    show('FF-1b options', (await options.allInnerTexts()).map(clean).slice(0, 5));
    await options.filter({ hasNotText: '1-ci kvartal' }).first().click();
    await wait(p, 1800);
    const note = d.getByText(/Eyni briqada/).first();
    show('FF-1b split note', (await note.count()) ? clean(await note.innerText()) : 'none');
    show('FF-1b footer', clean(await d.getByText(/Günəmuzd haqqı · \d+ nəfər/).locator('..').innerText()));
    show('FF-1b last preview', (await logOf(p, 'POST /v1/work-entries/preview')).slice(-1));
  }
  await p.context().close();
} finally {
  await browser.close();
}
