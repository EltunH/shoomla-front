// Gate S2 round 1, Q67 c: monthly staff named in the wage record party. Before the sign-in the page's own MSW db
// gets staff on Sİ-009 (two crew categories; the seed has no line with a crew and staff). «one» adds a staff member to
// Sİ-009 cut to its first crew category. Reads the Məsrəf row, its
// record detail, the Maya Xərc-izahat row, and both searches by «Rauf».
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/gate-s2/wage-party.mjs
//   [width] [two|one|gone] [email]
import { open, signIn, withDb, hScroll, show } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const mode = process.argv[3] ?? 'two';
const email = process.argv[4] ?? 'sahib@shoomla.az';
const { browser, page, errors } = await open(width, '/finance?tab=opex');
try {
  await page.getByLabel('E-poçt').waitFor();
  const target = await withDb(
    page,
    `const { db } = m;
     const wage = (e) => e.farmId === 'f1' && (e.status === 'COMPLETED' || e.status === 'PARTIAL') && e.wageStatus && (e.wageShare ?? 0) > 0;
     const e = db.workEntries.find((x) => x.docNo === 'Sİ-009');
     if (arg === 'one') e.crew = e.crew.slice(0, 1);
     e.staffIds = arg === 'gone' ? ['emp-f1-2', 'emp-gone'] : arg === 'one' ? ['emp-f1-2'] : ['emp-f1-1', 'emp-f1-2'];
     return { docNo: e.docNo, wageDocNo: e.wageDocNo, crew: e.crew.map((l) => l.categoryId + ' x' + l.headcount), staff: e.staffIds };`,
    mode,
  );
  show('target', target);
  await signIn(page, email);
  const doc = target.wageDocNo;
  const rowText = async (scope = page) => {
    const row = scope.locator('tr, li, article, [role="row"]', { hasText: doc }).last();
    await row.waitFor({ timeout: 15000 });
    return (await row.innerText()).replace(/\s+/g, ' ').trim();
  };
  const search = page.getByLabel('Məsrəflərdə axtar');
  await search.fill(doc);
  await page.waitForTimeout(1200);
  show('Məsrəf row', await rowText());
  await page.locator('tr, li, article, [role="row"]', { hasText: doc }).last().click();
  const dialog = page.getByRole('dialog').last();
  await dialog.waitFor();
  show(
    'record detail party lines',
    (await dialog.innerText()).split('\n').filter((l) => /nəfər|Rauf|Elşən/.test(l)),
  );
  await page.keyboard.press('Escape');
  await search.fill('Rauf');
  await page.waitForTimeout(1200);
  show('Məsrəf search «Rauf» rows', await page.locator('tr, li, article, [role="row"]', { hasText: doc }).count());
  show('h-scroll opex', await hScroll(page));
  await browser.close();
} catch (e) {
  show('error', String(e).slice(0, 300));
  await browser.close();
}

// Maya: inject and sign in straight on the Maya tab (no reload in between).
{
  const { browser: b2, page: p2, errors: e2 } = await open(width, '/finance?tab=cost-price');
  try {
    await p2.getByLabel('E-poçt').waitFor();
    const t2 = await withDb(
      p2,
      `const { db } = m;
       const wage = (e) => e.farmId === 'f1' && (e.status === 'COMPLETED' || e.status === 'PARTIAL') && e.wageStatus && (e.wageShare ?? 0) > 0;
       const e = db.workEntries.find((x) => x.docNo === 'Sİ-009');
       if (arg === 'one') e.crew = e.crew.slice(0, 1);
       e.staffIds = arg === 'gone' ? ['emp-f1-2', 'emp-gone'] : arg === 'one' ? ['emp-f1-2'] : ['emp-f1-1', 'emp-f1-2'];
       return { wageDocNo: e.wageDocNo };`,
      mode,
    );
    await signIn(p2, email);
    await p2.getByRole('heading', { name: /Xərc-izahat/ }).waitFor({ timeout: 30000 });
    const search = p2.getByLabel('axtar: tərəf, sənəd №, təsvir');
    await search.fill(t2.wageDocNo);
    await p2.waitForTimeout(1200);
    const rows = p2.locator('tr, li, article, [role="row"], button', { hasText: t2.wageDocNo });
    show('Maya rows by doc', await rows.count());
    if (await rows.count()) show('Maya row', (await rows.last().innerText()).replace(/\s+/g, ' ').trim());
    await search.fill('Rauf');
    await p2.waitForTimeout(1200);
    show('Maya search «Rauf» rows with doc', await p2.locator('tr, li, article, [role="row"], button', { hasText: t2.wageDocNo }).count());
    show('h-scroll maya', await hScroll(p2));
    show('console errors', [...errors, ...e2]);
  } finally {
    await b2.close();
  }
}
