// Gate F1 (finance-nisye-detail) helpers: read the top dialog / overlay card on the prototype or the app with
// computed styles of its head, amount, key/value lines, item rows, receipts box, info box and buttons.
// Usage from the other gate-f1 scripts.
export const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

/** The top card: app `[role=dialog]` (last), prototype the card of the top-most fixed full-screen overlay. */
export const card = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const dialogs = [...document.querySelectorAll('[role="dialog"]')].filter(vis);
    const ovs = [...document.querySelectorAll('div')].filter((e) => {
      const c = getComputedStyle(e);
      if (c.position !== 'fixed' || !e.innerText.trim()) return false;
      const r = e.getBoundingClientRect();
      return r.width >= innerWidth - 2 && r.height >= innerHeight - 2;
    });
    const root = dialogs.at(-1) ?? (ovs.at(-1) ? [...ovs.at(-1).children].find((c) => c.innerText.trim()) : null);
    if (!root) return null;
    const box = (e) => {
      const r = e.getBoundingClientRect();
      return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
    };
    const css = (e, props) => {
      if (!e) return null;
      const c = getComputedStyle(e);
      return [box(e), ...props.map((k) => `${k}=${c[k]}`)].join(' ');
    };
    const TXT = ['fontSize', 'fontWeight', 'color', 'lineHeight', 'fontVariantNumeric'];
    const leaf = (re) =>
      [...root.querySelectorAll('*')].find(
        (e) => vis(e) && re.test(e.innerText?.trim() ?? '') && ![...e.children].some((c) => re.test(c.innerText?.trim() ?? '')),
      );
    const title = leaf(/· açıq nisyə$|^Ödəniş al —|^Ödə —/) ?? root.querySelector('h2');
    const sub = leaf(/^Nisyə satış — qeyd-qeyd|^Alacaq — /);
    const amount = leaf(/ (qalıq|cari borc|avans qalığı)$/);
    const tile = title ? title.closest('div')?.parentElement?.querySelector('span') ?? null : null;
    const svg = root.querySelector('svg');
    // key/value lines: an element with exactly two children whose second child is right aligned
    const lines = [...root.querySelectorAll('div, dl > div')]
      .filter((e) => vis(e) && e.children.length === 2 && getComputedStyle(e).justifyContent === 'space-between' && !e.querySelector('button'))
      .map((e) => ({
        k: e.children[0].innerText.trim(),
        v: e.children[1].innerText.trim(),
        row: css(e, ['paddingTop', 'paddingBottom', 'borderTopColor', 'borderTopWidth', 'columnGap']),
        kcss: css(e.children[0], TXT),
        vcss: css(e.children[1], [...TXT, 'textAlign']),
      }));
    const items = [...root.querySelectorAll('[title="Sətrə klik — satışın tam detalı"]')].filter(vis).map((e) => {
      const c = getComputedStyle(e);
      const amt = [...e.querySelectorAll('span')].find((s) => /₼$/.test(s.innerText.trim()));
      const ch = e.querySelector('svg:last-of-type, i:last-of-type');
      const first = e.querySelector('div > div');
      const subEl = e.querySelector('div > div + div');
      const chip = [...e.querySelectorAll('span')].find((s) => /gecikib/.test(s.innerText));
      return {
        tag: e.tagName,
        text: e.innerText.replace(/\s+/g, ' ').trim(),
        disabled: e.disabled ?? null,
        box: css(e, ['paddingTop', 'paddingLeft', 'borderTopColor', 'borderTopWidth', 'borderRadius', 'backgroundColor', 'cursor', 'marginBottom', 'columnGap']),
        line: css(first, TXT),
        sub: css(subEl, TXT),
        amt: css(amt, TXT),
        chev: ch ? css(ch, ['width', 'height', 'color']) : null,
        chip: chip ? css(chip, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'marginLeft', 'marginInlineStart', 'paddingLeft', 'borderRadius']) : null,
      };
    });
    const itemsHdr = leaf(/^(AÇIQ SATIŞLAR — ÖDƏNİLMƏMİŞ|NİSYƏ ALIŞLAR — AVANSDAN ÇIXILAN|AÇIQ QEYDLƏR.*)$/);
    const rcptHdr = leaf(/^BU QEYDİN ÖDƏNİŞ QƏBZLƏRİ$/);
    const rcptBox = rcptHdr?.parentElement ?? null;
    const rcpts = rcptBox ? [...rcptBox.children].slice(1).map((e) => ({ t: e.innerText.trim(), css: css(e, [...TXT, 'paddingTop']) })) : [];
    const info = leaf(/^(«Ödəniş al» düyməsi|Açıq qalıq —|Təchizatçıya borcdan)/);
    const infoBox = info?.parentElement ?? null;
    const intro = leaf(/^(Qeydin qalığı|Qalıq borc|Qalıq borcunuz|Tərəfin sizə borcu)/);
    const amountInput = [...root.querySelectorAll('input')].find((i) => i.type !== 'date' && /^[\d.,]+$/.test(i.value));
    const over = leaf(/Əminsinizsə davam edin\.$/);
    const buttons = [...root.querySelectorAll('button')]
      .filter(vis)
      .filter((b) => !b.closest('[title="Sətrə klik — satışın tam detalı"]') && b.getAttribute('title') !== 'Sətrə klik — satışın tam detalı')
      .map((b) => {
        const c = getComputedStyle(b);
        return `${b.innerText.trim() || b.getAttribute('aria-label') || b.title} | ${box(b)} bg=${c.backgroundColor} color=${c.color} border=${c.borderTopWidth} ${c.borderTopColor} r=${c.borderRadius} pad=${c.padding} fs=${c.fontSize}/${c.fontWeight} cursor=${c.cursor}${b.disabled ? ' disabled' : ''}`;
      });
    const rc = getComputedStyle(root);
    const overlay = root.parentElement;
    return {
      card: `${box(root)} bg=${rc.backgroundColor} r=${rc.borderRadius} pad=${rc.padding} maxW=${rc.maxWidth} maxH=${rc.maxHeight} ovY=${rc.overflowY} shadow=${rc.boxShadow}`,
      overlayBg: getComputedStyle(overlay).backgroundColor,
      title: title ? `${title.innerText.trim()} | ${css(title, TXT)}` : null,
      sub: sub ? `${sub.innerText.trim()} | ${css(sub, [...TXT, 'marginTop'])}` : null,
      tile: tile ? css(tile, ['width', 'height', 'backgroundColor', 'borderRadius']) : null,
      icon: svg ? css(svg, ['width', 'height', 'color']) : null,
      amount: amount ? `${amount.innerText.trim()} | ${css(amount, [...TXT, 'marginTop', 'marginBottom'])}` : null,
      lines,
      itemsHdr: itemsHdr ? `${itemsHdr.innerText.trim()} | ${css(itemsHdr, [...TXT, 'letterSpacing', 'marginBottom'])}` : null,
      items,
      rcptBox: rcptBox ? css(rcptBox, ['backgroundColor', 'borderRadius', 'padding', 'marginTop']) : null,
      rcptHdr: rcptHdr ? css(rcptHdr, [...TXT, 'letterSpacing', 'marginBottom']) : null,
      rcpts,
      info: info ? `${info.innerText.trim()} | ${css(info, TXT)}` : null,
      infoBox: infoBox ? css(infoBox, ['backgroundColor', 'borderRadius', 'padding', 'marginTop', 'columnGap']) : null,
      intro: intro ? `${intro.innerText.trim()} | ${css(intro, TXT)}` : null,
      amountInput: amountInput?.value ?? null,
      dateMin: root.querySelector('input[type="date"]')?.min ?? null,
      over: over ? over.innerText.trim() : null,
      buttons,
      text: root.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    };
  });

/** How many modal layers are open (app dialogs, or prototype fixed full-screen overlays with text). */
export const layers = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const d = [...document.querySelectorAll('[role="dialog"]')].filter(vis).map((e) => e.querySelector('h2')?.innerText ?? '?');
    const o = [...document.querySelectorAll('div')]
      .filter((e) => {
        const c = getComputedStyle(e);
        if (c.position !== 'fixed' || !e.innerText.trim()) return false;
        const r = e.getBoundingClientRect();
        return r.width >= innerWidth - 2 && r.height >= innerHeight - 2;
      })
      .map((e) => e.innerText.trim().split('\n')[0].slice(0, 50));
    return d.length ? d : o;
  });
