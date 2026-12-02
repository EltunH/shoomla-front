// Gate FF round 1: what FF-c-4 (mock loss void reason 5 .. 200, 422 `details.field: reason`) does to the app's own
// «İtki qeydi ləğv edilsin?» dialog when the reason is longer than 200 (prototype input P:6704 has no limit).
// Usage: node scripts/parity/gates/ff/c4-loss-void.mjs [width]
import { dialog, go, open, show, toastAfter, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { WRAP, logOf } from './wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP });
  await go(p, '/orchards/f1k1?row=61');
  const card = p.getByTestId('row-card');
  await card.waitFor();
  await card.getByRole('button', { name: /Yanlış yazılmış itki qeydini sil/ }).first().click();
  const d = dialog(p);
  const field = d.getByRole('textbox');
  await field.fill('say səhv yazılıb '.repeat(15));
  show('reason maxlength / length', [await field.getAttribute('maxlength'), (await field.inputValue()).length]);
  await d.getByRole('button', { name: 'Ləğv et' }).click();
  show('toast', await toastAfter(p));
  await wait(p, 500);
  show('DELETE answers', await logOf(p, 'DELETE /v1/plantings/'));
  show('dialog still open', (await dialog(p).count()) > 0);
  await p.context().close();
} finally {
  await browser.close();
}
