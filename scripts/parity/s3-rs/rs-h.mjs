// Group RS (registry part 2: İşçilər, Günəmuzd kateqoriyaları, Sistem girişi & Rollar, Tənzimləmələr): shared prototype
// helpers for the rs*-proto scripts. Re-exports the group RC helpers (scripts/parity/s3-rc/rc1-h.mjs: owner-data seed,
// sign-in, list / modal / toast readers) and adds the part 2 tab switch and the stored-data readers.
// Usage: imported by scripts/parity/s3-rs/rs*-proto.mjs (not run on its own).
export {
  chromium, protoFarm, openAs, nav, toasts, view, modal, modalTexts, closeModal, rowByName, inModal, btnInModal, show,
  wait, styleOf, sleepToast, box,
} from '../s3-rc/rc1-h.mjs';
import { wait } from '../s3-rc/rc1-h.mjs';

export const LABELS = {
  staff: 'İşçilər', workers: 'Günəmuzd kateqoriyaları', users: 'Sistem girişi & Rollar', config: 'Tənzimləmələr',
  customers: 'Müştərilər',
};

/** Switch to a Registry tab: desktop through the sidebar sub-nav item (not the upper-case group head «İşçilər»),
 *  phone through the «Bölmə» select. The page must already be on Reyestr (openAs does that). */
export async function regTab(p, width, id) {
  if (width < 820) {
    await p.locator('select').filter({ has: p.locator('option[value="customers"]') }).first().selectOption(id);
  } else {
    await p.evaluate((label) => {
      const el = [...document.querySelectorAll('aside *')].find((e) => e.children.length === 0 && e.textContent.trim() === label
        && getComputedStyle(e).textTransform !== 'uppercase' && getComputedStyle(e.parentElement).textTransform !== 'uppercase');
      el?.click();
    }, LABELS[id]);
  }
  await wait(p, 700);
}

/** The prototype's persisted user data (agriUserData.v1) or one key of it. */
export const stored = (p, key) => p.evaluate((key) => {
  const d = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}');
  return key ? d[key] : d;
}, key);

/** The newest audit rows as «module · action · diff». */
export const lastAudit = (p, n = 1) => p.evaluate((n) => (JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').userAudit || [])
  .slice(0, n).map((a) => `${a.module} · ${a.action} · ${a.diff}`), n);

/** Click the last visible button with exactly this text (modal buttons sit after the page ones). */
export const clickBtn = (p, name) => p.evaluate((name) => {
  const b = [...document.querySelectorAll('button')].filter((x) => x.getBoundingClientRect().width > 0 && x.innerText.trim() === name).at(-1);
  b?.click();
  return !!b;
}, name);

/** The top overlay (rgba(15,23,42,.5) or .42, the kassa modal) marked so locators can scope to it. */
export const markOv = (p) => p.evaluate(() => {
  document.querySelectorAll('[data-probe-ov]').forEach((e) => e.removeAttribute('data-probe-ov'));
  const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed'
    && /rgba\(15, 23, 42, 0\.(5|42)\)/.test(getComputedStyle(e).backgroundColor) && e.getBoundingClientRect().width > 0).at(-1);
  ov?.setAttribute('data-probe-ov', '1');
  return !!ov;
});
export const ovLoc = async (p, sel) => { await markOv(p); return p.locator(`[data-probe-ov] ${sel}`); };

/** Fill the n-th visible input / textarea of the top overlay. */
export async function fillOv(p, idx, value) {
  await (await ovLoc(p, 'input:visible, textarea:visible')).nth(idx).fill(value);
  await wait(p, 250);
}
/** Pick an option (by label) in the n-th visible select of the top overlay. */
export async function selectOv(p, idx, label) {
  await (await ovLoc(p, 'select:visible')).nth(idx).selectOption({ label });
  await wait(p, 300);
}

/** The top overlay (also the .42 kassa overlay): z, card box, texts, fields, buttons with colour / cursor. */
export const topModal = (p) => p.evaluate(() => {
  const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed'
    && /rgba\(15, 23, 42, 0\.(5|42)\)/.test(getComputedStyle(e).backgroundColor) && e.getBoundingClientRect().width > 0).at(-1);
  if (!ov) return null;
  const card = ov.firstElementChild; const r = card.getBoundingClientRect(); const cc = getComputedStyle(card);
  const vis = (e) => e.getBoundingClientRect().width > 0;
  return {
    z: getComputedStyle(ov).zIndex,
    box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
    card: `${cc.borderRadius}|${cc.padding}`,
    text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    fields: [...card.querySelectorAll('input, select, textarea')].filter(vis).map((i) => { const c = getComputedStyle(i); const rr = i.getBoundingClientRect(); return i.tagName === 'SELECT' ? `select=${i.value}[${[...i.options].map((o) => o.text).join('/')}]|${Math.round(rr.width)}x${Math.round(rr.height)}` : `${i.type || 'textarea'}=${i.value}|ph=${i.placeholder}|max=${i.maxLength}|mode=${i.inputMode}|${Math.round(rr.width)}x${Math.round(rr.height)}|${c.fontSize}|${c.borderTopColor}`; }),
    buttons: [...card.querySelectorAll('button')].filter(vis).map((b) => { const c = getComputedStyle(b); const rr = b.getBoundingClientRect(); return `${b.innerText.trim().replace(/\n+/g, ' ') || b.title || '(icon)'}|${c.backgroundColor}|${c.color}|${c.cursor}|${Math.round(rr.width)}x${Math.round(rr.height)}|${c.fontSize}/${c.fontWeight}|${c.borderTopColor}`; }),
  };
});

/** Pick the active orchard from the header switcher (works at 1280 and 390). */
export async function farm(p, name) {
  await p.locator('header button, button').filter({ hasText: /Quba Bağı|Şamaxı|Bütün bağlar|QA-|Test/ }).first().click();
  await wait(p, 400);
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 900);
}
