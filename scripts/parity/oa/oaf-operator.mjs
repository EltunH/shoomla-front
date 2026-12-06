// OAF note (gate OA «Not verified»): which «₼» figures the Operator (money toggle off) sees on /field-work. Mock 5173,
// read only. Prints every leaf text with «₼» and its nearest row / card text, at 1280, on the journal and the first
// detail. Usage: node scripts/parity/oa/oaf-operator.mjs > scripts/parity/oa/out/oaf-operator.txt
import { go, open, show, wait } from '../gates/bg5/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';

const browser = await launch();
const marks = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('body *')]
      .filter((e) => e.children.length === 0 && (e.textContent ?? '').includes('₼'))
      .map((e) => {
        const box = e.closest('tr, [data-row], li, article, section, dl, div');
        const label = box?.closest('tr, [data-row], li, article, section')?.textContent ?? box?.textContent ?? '';
        return `${e.textContent.trim()} <= ${label.replace(/\s+/g, ' ').trim().slice(0, 160)}`;
      }),
  );
try {
  const { page: p, log } = await open(browser, { email: 'operator@shoomla.az', width: 1280 });
  await go(p, '/field-work');
  await wait(p, 1500);
  show('journal url', p.url());
  show('journal ₼ marks', await marks(p));
  const detail = p.getByRole('button', { name: /Ətraflı|Bax/ }).first();
  if (await detail.count()) {
    await detail.click();
    await wait(p, 1200);
    show('detail ₼ marks', await marks(p));
  } else show('detail', 'no detail button found');
  show('mock /v1>=400', log.bad);
  await p.context().close();
} finally {
  await browser.close();
}
