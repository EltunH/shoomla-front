// Slice CF1 (inventory, shared ConfirmDialog frame): one in-page probe for a confirm card, the same on the prototype
// (top-most fixed full-screen overlay, card = its first child) and the app (Radix [role=dialog]).
// Read only: the probes never click a confirm button; `close` clicks the cancel (ghost) button.
export const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
export const wait = (p, ms = 400) => p.waitForTimeout(ms);
export const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};

/** In-page: the confirm card and its overlay, or null. */
function findCard() {
  const dlg = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].at(-1);
  if (dlg) return { card: dlg, overlay: dlg.parentElement };
  const vw = innerWidth;
  const ovs = [...document.querySelectorAll('body *')].filter((e) => {
    const c = getComputedStyle(e);
    if (c.position !== 'fixed') return false;
    const r = e.getBoundingClientRect();
    return r.width >= vw - 1 && r.top <= 0 && r.left <= 0 && e.firstElementChild && c.display !== 'none';
  });
  const overlay = ovs.at(-1);
  return overlay ? { card: overlay.firstElementChild, overlay } : null;
}

/** In-page probe of the confirm frame. */
export function probe(findSrc) {
  // eslint-disable-next-line no-new-func
  const find = new Function(`return (${findSrc})()`);
  const f = find();
  if (!f) return null;
  const { card, overlay } = f;
  const px = (n) => Math.round(n * 10) / 10;
  const box = (e) => {
    const r = e.getBoundingClientRect();
    return `${px(r.width)}x${px(r.height)}@${px(r.left)},${px(r.top)}`;
  };
  const cs = (e) => getComputedStyle(e);
  const visible = (e) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const oc = cs(overlay);
  const cc = cs(card);
  const leaves = [...card.querySelectorAll('*')].filter(
    (e) => visible(e) && e.innerText?.trim() && ![...e.children].some((k) => k.innerText?.trim()) && !e.closest('button'),
  );
  const title =
    card.querySelector('h2') ?? leaves.find((e) => Number(cs(e).fontWeight) >= 700 && parseFloat(cs(e).fontSize) >= 15);
  const font = (e) => {
    const c = cs(e);
    return `${c.fontSize} / ${c.fontWeight} ${c.color} lh ${c.lineHeight}`;
  };
  const tile = [...card.querySelectorAll('span, div')].find((e) => {
    const r = e.getBoundingClientRect();
    return r.width >= 26 && r.width <= 46 && Math.abs(r.width - r.height) < 1 && e.querySelector('svg') && !e.closest('button');
  });
  const svg = tile?.querySelector('svg');
  const buttons = [...card.querySelectorAll('button')].filter(visible).map((b) => {
    const c = cs(b);
    return {
      text: b.innerText.trim(),
      box: box(b),
      bg: c.backgroundColor,
      color: c.color,
      border: `${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor}`,
      radius: c.borderRadius,
      font: `${c.fontSize} / ${c.fontWeight}`,
      padding: c.padding,
      disabled: b.disabled,
      cursor: c.cursor,
    };
  });
  const lastBtn = [...card.querySelectorAll('button')].filter(visible).at(-1);
  const footer = lastBtn?.parentElement;
  const fc = footer && cs(footer);
  const header = card.firstElementChild;
  const hc = header && cs(header);
  return {
    overlay: `bg ${oc.backgroundColor} z ${oc.zIndex} pad ${oc.padding}`,
    card: box(card),
    cardStyle: `pad ${cc.padding} borderT ${cc.borderTopWidth} borderB ${cc.borderBottomWidth} r ${cc.borderRadius} shadow ${cc.boxShadow} display ${cc.display} gap ${cc.gap} maxW ${cc.maxWidth}`,
    children: card.children.length,
    header: header ? `${box(header)} borderB ${hc.borderBottomWidth} ${hc.borderBottomColor} padB ${hc.paddingBottom} gap ${hc.gap} mb ${hc.marginBottom}` : null,
    tile: tile
      ? `${box(tile)} bg ${cs(tile).backgroundColor} r ${cs(tile).borderRadius} svg ${svg ? box(svg) : '-'} ${svg ? cs(svg).color : ''} ${svg?.getAttribute('class') ?? ''} ${svg?.closest('[data-lucide]')?.getAttribute('data-lucide') ?? ''}`
      : 'none',
    title: title ? { text: title.innerText.trim(), font: font(title), box: box(title) } : null,
    body: leaves
      .filter((e) => e !== title)
      .slice(0, 5)
      .map((e) => ({ text: e.innerText.trim().slice(0, 70), font: font(e), box: box(e) })),
    buttons,
    footer: fc
      ? `${box(footer)} gap ${fc.gap} justify ${fc.justifyContent} borderT ${fc.borderTopWidth} ${fc.borderTopColor} padT ${fc.paddingTop}`
      : null,
    focus: (() => {
      const a = document.activeElement;
      if (!a || a === document.body) return 'body';
      return `${a.tagName} «${(a.innerText || a.getAttribute('aria-label') || '').trim().slice(0, 30)}» in card ${card.contains(a)}`;
    })(),
  };
}

export const measure = (p) => p.evaluate(probe, findCard.toString());
/** The title (first line) of the top-most card still open, or false: a nested confirm closing leaves its parent. */
const isOpen = (p) =>
  p.evaluate((src) => {
    const f = new Function(`return (${src})()`)();
    return f ? f.card.innerText.trim().split('\n')[0].slice(0, 50) : false;
  }, findCard.toString());
const activeDesc = (p) =>
  p.evaluate(() => {
    const a = document.activeElement;
    return !a || a === document.body ? 'body' : `${a.tagName} «${(a.innerText || a.getAttribute('aria-label') || a.title || '').trim().slice(0, 30)}»`;
  });

/** Measure, Tab walk, Escape / outside click (each only while still open), then cancel; focus after close. */
export async function runConfirm(p, tag, cancelRe = /^(İmtina|Ləğv et|Geri|Bağla|Cancel)$/) {
  await wait(p, 500);
  show(`${tag} frame`, await measure(p));
  const tabs = [];
  for (let i = 0; i < 3; i++) {
    await p.keyboard.press('Tab');
    tabs.push(await activeDesc(p));
  }
  show(`${tag} Tab x3`, tabs);
  const own = await isOpen(p);
  await p.keyboard.press('Escape');
  await wait(p, 400);
  const afterEsc = (await isOpen(p)) === own;
  show(`${tag} open after Escape`, { stillOpen: afterEsc, top: await isOpen(p) });
  if (!afterEsc) return show(`${tag} focus after close (Escape)`, await activeDesc(p));
  await p.mouse.click(4, 4);
  await wait(p, 400);
  const afterOut = (await isOpen(p)) === own;
  show(`${tag} open after outside click`, { stillOpen: afterOut, top: await isOpen(p) });
  if (!afterOut) return show(`${tag} focus after close (outside)`, await activeDesc(p));
  const n = await p.evaluate(
    ({ src, re }) => {
      const f = new Function(`return (${src})()`)();
      const b = [...(f?.card.querySelectorAll('button') ?? [])].find((x) => new RegExp(re).test(x.innerText.trim()));
      b?.click();
      return b ? b.innerText.trim() : null;
    },
    { src: findCard.toString(), re: cancelRe.source },
  );
  await wait(p, 400);
  show(`${tag} cancel clicked`, { button: n, openAfter: await isOpen(p), focus: await activeDesc(p) });
}

/** Visible buttons of the page (to debug an opener). */
export const buttons = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('button, [role=switch], [role=tab]')]
      .filter((b) => b.getBoundingClientRect().width > 0)
      .map((b) => (b.innerText || b.getAttribute('aria-label') || b.title || '').trim().slice(0, 30))
      .filter(Boolean)
      .slice(0, 80),
  );
