// Fix slice FX3a (docs/inventory/drafts/fx3a-role-editor-contract.md): the role editor against today's backend
// (organisation rows of `GET /v1/roles`, `PUT …/permissions` `{cells}`, `POST /v1/custom-roles` with `baseRole`) and
// against the per-farm shape (BR-10a, the mock's default). Measured on http://localhost:5173 (dev server: npx vite), sahib@,
// header farm Quba Bağı, in both mock shapes (FX1's sessionStorage switch `shoomla.mock.meShape` = backend): the matrix
// head and the Operator column, the Operator modal's offered levels and switches, a level change (Aqronomluq → Tam), in
// the backend shape also the intended money refusal (Materiallar → Tam, 422 4.3-money), a created role and its delete;
// prints every role write's method, path and body, /v1 answers >= 400, console errors, page and modal overflow.
// Usage: node scripts/parity/s3-bw/fx3a-app.mjs [width] > scripts/parity/s3-bw/out/fx3a-app-<width>.txt
import { APP_URL, chromium } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const NAME = 'QA FX3a Rol';
const ROLE_WRITE = /\/v1\/(roles\/[^/]+\/(permissions|modules\/.+)|custom-roles(\/[^/]+)?(\/permissions)?)$/;

for (const shape of ['per-farm', 'backend']) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  if (shape === 'backend')
    await context.addInitScript(() => sessionStorage.setItem('shoomla.mock.meShape', 'backend'));
  const page = await context.newPage();
  const errors = [];
  const bad = [];
  const writes = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
  page.on('request', (r) => {
    const path = new URL(r.url()).pathname;
    if (r.method() !== 'GET' && ROLE_WRITE.test(path))
      writes.push(`${r.method()} ${path} ${r.postData() ?? ''}`);
  });
  page.on('response', (r) => {
    if (r.url().includes('/v1/') && r.status() >= 400)
      bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
  });
  await page.goto(APP_URL + '/registry/users');
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForLoadState('networkidle');
  const table = page.getByRole('table', { name: 'Rol – icazə matrisi' });
  await table.waitFor();
  console.log(`== sahib@ ${shape} @${width}`);
  const overflow = () =>
    page.evaluate(() => ({
      page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      modal: [...document.querySelectorAll('[role=dialog]')].map((d) => d.scrollWidth - d.clientWidth),
    }));
  const headers = () =>
    table.evaluate((t) => [...t.querySelectorAll('thead th')].map((th) => th.textContent.trim()));
  const column = (index) =>
    table.evaluate(
      (t, i) => [...t.querySelectorAll('tbody tr')].map((tr) => tr.querySelectorAll('td')[i]?.textContent),
      index,
    );
  const toast = async () => {
    await page.waitForTimeout(600);
    return page.evaluate(() =>
      [...document.querySelectorAll('[data-sonner-toast], [role=status]')].map((e) => e.textContent.trim()),
    );
  };
  show('headers', await headers());
  show('Operator column', await column(1));

  // The Operator modal: levels offered per module, the pressed one, the switches.
  await table.getByRole('button', { name: 'Rolun icazələrini redaktə et: Operator' }).click();
  const dialog = page.getByRole('dialog', { name: 'Rol icazələri — Operator' });
  await dialog.waitFor();
  show(
    'modal segments (module: offered / pressed)',
    await dialog.evaluate((d) =>
      [...d.querySelectorAll('[role=group]')].map(
        (g) =>
          `${g.getAttribute('aria-label')}: ${[...g.querySelectorAll('button')].map((b) => b.textContent).join('/')} / ${
            [...g.querySelectorAll('button[aria-pressed=true]')].map((b) => b.textContent).join('') || '-'
          }`,
      ),
    ),
  );
  show(
    'switches',
    await dialog.evaluate((d) =>
      [...d.querySelectorAll('[role=switch]')].map(
        (s) => `${s.getAttribute('aria-label')} ${s.getAttribute('aria-checked')}${s.disabled ? ' locked' : ''}`,
      ),
    ),
  );
  show('overflow (page, modal)', await overflow());
  await dialog.getByRole('button', { name: 'Aqronomluq: Tam' }).click();
  show('toast after Aqronomluq → Tam', await toast());
  show(
    'Aqronomluq pressed',
    await dialog.getByRole('group', { name: 'Aqronomluq' }).locator('button[aria-pressed=true]').textContent(),
  );
  if (shape === 'backend') {
    await dialog.getByRole('button', { name: 'Materiallar & Anbar: Tam' }).click();
    const refusal = page.getByText(/^Əvvəlcə «/);
    await refusal.waitFor({ timeout: 5000 });
    show('toast after Materiallar → Tam (intended 422 4.3-money)', await refusal.textContent());
    show(
      'Materiallar pressed',
      await dialog
        .getByRole('group', { name: 'Materiallar & Anbar' })
        .locator('button[aria-pressed=true]')
        .textContent(),
    );
  }
  await dialog.getByRole('button', { name: 'Bağla', exact: true }).click();
  await page.waitForTimeout(400);
  show('Operator column after', await column(1));

  // A created role: «Yeni rol», then its modal's «Rolu sil».
  await page.getByRole('button', { name: 'Yeni rol' }).click();
  const form = page.getByRole('dialog', { name: 'Yeni rol' });
  await form.getByLabel(/^Rol adı/).fill(NAME);
  show('overflow with the form (page, modal)', await overflow());
  await form.getByRole('button', { name: 'Əlavə et' }).click();
  show('toast after create', await toast());
  await page.waitForTimeout(400);
  const after = await headers();
  show('headers after create', after);
  show(`${NAME} column`, await column(after.length - 2));
  await table.getByRole('button', { name: `Rolun icazələrini redaktə et: ${NAME}` }).click();
  const own = page.getByRole('dialog', { name: `Rol icazələri — ${NAME}` });
  await own.waitFor();
  show('overflow in the new role modal (page, modal)', await overflow());
  await own.getByRole('button', { name: 'Rolu sil' }).click();
  const ask = page.getByRole('dialog', { name: `«${NAME}» rolu silinsin?` });
  await ask.getByRole('button', { name: 'Bəli, sil' }).click();
  show('toast after delete', await toast());
  await page.waitForTimeout(400);
  show('headers after delete', await headers());

  show('role writes', writes);
  show('/v1 >= 400', bad);
  show('console errors', errors);
  await context.close();
}
await browser.close();
