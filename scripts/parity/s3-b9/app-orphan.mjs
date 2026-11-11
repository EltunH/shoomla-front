// S3 B9b app side: the seed orphan «Anker» (rows 1–90 of 84) on Materiallar › Anbar, as `proto-orphan.mjs`.
// Usage: node scripts/parity/s3-b9/app-orphan.mjs [width] [view|return|loss] [email]
import { chromium, login, show } from '../s3-b4/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'view';
const email = process.argv[4] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();
const style = (loc) =>
  loc.evaluate((e) => {
    const c = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    return `${e.innerText.trim()} | ${Math.round(r.width)}x${Math.round(r.height)} ${c.fontSize}/${c.fontWeight} ${c.color} ${c.backgroundColor} ${c.borderTopColor} p${c.padding} r${c.borderRadius} | title=${e.title}`;
  });
try {
  const p = await login(browser, { width, email, path: '/materials' });
  const sec = p.getByRole('heading', { name: 'Sahədə işlək' }).locator('xpath=ancestor::section[1]');
  await sec.waitFor();
  await p.waitForTimeout(600);
  show('V0 chip', await style(sec.getByText('diqqət', { exact: true })));
  await sec.getByRole('button', { name: /^Anker/ }).click();
  await p.waitForTimeout(300);
  show('V1 place chip', await style(sec.getByText('silinmiş cərgəyə istinad', { exact: true })));
  for (const name of ['anbara qaytar', 'ziyan yaz']) {
    const b = sec.getByRole('button', { name, exact: true });
    show(`V2 pill ${name}`, (await b.count()) ? await style(b) : null);
  }
  if (part === 'return' || part === 'loss') {
    await sec.getByRole('button', { name: part === 'return' ? 'anbara qaytar' : 'ziyan yaz', exact: true }).click();
    const d = p.getByRole('dialog');
    await d.waitFor();
    show('D0 dialog', await d.evaluate((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} | ${e.innerText.replace(/\s+/g, ' ')}`; }));
    const qty = d.getByRole('textbox');
    for (const v of ['', '0', '99999', '-5', '50']) {
      await qty.fill(v); await p.waitForTimeout(150);
      show(`D1 qty «${v}»`, await d.evaluate((e) => [...e.querySelectorAll('[role="alert"], p')].map((x) => x.innerText).filter((x) => /Maks|Az yazsan/.test(x))));
    }
    await qty.fill('50');
    await d.getByRole('button', { name: part === 'return' ? 'Anbara qaytar' : 'Ziyan yaz', exact: true }).click();
    await p.waitForTimeout(900);
    show('D2 toast', await p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast], li[role="status"], [role="status"]')].map((e) => e.innerText.trim()).filter(Boolean)));
    show('D3 group', (await sec.innerText()).split('\n').map((x) => x.trim()).filter(Boolean).filter((x) => /Anker|cərgə 1–90|ədəd/.test(x)).slice(0, 8));
  }
  show('S scroll', await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]));
} finally {
  await browser.close();
}
