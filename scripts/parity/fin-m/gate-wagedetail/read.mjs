// Gate finance-wage-record-detail: read the finance record detail card on either side (prototype fixed overlay or app
// role=dialog): card box, key/value lines, «TARİXİ DÜZƏLT» / «redaktə olunmur», labour box lines and source line, all
// with computed styles. Usage: `import { readDetail } from './read.mjs'`.
export const readDetail = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    let card = [...document.querySelectorAll('[role="dialog"]')].filter(vis).at(-1);
    if (!card) {
      const ovs = [...document.querySelectorAll('div')].filter((e) => {
        const c = getComputedStyle(e);
        if (c.position !== 'fixed' || !e.innerText.trim()) return false;
        const r = e.getBoundingClientRect();
        return r.width >= innerWidth - 2 && r.height >= innerHeight - 2;
      });
      const root = ovs.at(-1);
      if (!root) return null;
      card = [...root.children].find((c) => c.innerText.trim()) ?? root;
    }
    const r0 = card.getBoundingClientRect();
    const st = (e, props = ['fontSize', 'fontWeight', 'color']) => {
      if (!e) return null;
      const c = getComputedStyle(e);
      const o = {};
      for (const k of props) o[k] = c[k];
      return o;
    };
    const leaves = [...card.querySelectorAll('*')].filter(
      (e) => vis(e) && e.children.length === 0 && e.innerText?.trim(),
    );
    const leaf = (re) => leaves.find((e) => re.test(e.innerText.trim()));
    const up = (e) => { let k = e; while (k && !k.nextElementSibling && k.parentElement !== card) k = k.parentElement; return k; };
    // Key/value lines: a key leaf whose next sibling holds the value.
    const KEYS = ['Tərəf', 'Yaranma tarixi', 'Qeydin məbləği', 'Status', 'Təsvir', 'Texnika', 'Qeyd', 'Tapşırıq verən', 'Ödəyən', 'Gözlənilən ödəniş', 'Ödənilib', 'QALIQ'];
    const lines = leaves
      .filter((e) => KEYS.includes(e.innerText.trim()) && up(e)?.nextElementSibling)
      .map((e) => ({ k: e.innerText.trim(), v: up(e).nextElementSibling.innerText.trim() }));
    const dateKey = up(leaves.find((e) => e.innerText.trim() === 'Yaranma tarixi'));
    const noteKey = up(leaves.find((e) => e.innerText.trim() === 'Qeyd' && up(e)?.nextElementSibling));
    const editT = leaf(/^TARİXİ DÜZƏLT$/);
    const noEdit = leaf(/^Bu qeyd redaktə olunmur/);
    const labT = leaf(/^TƏRƏFİN AÇILIŞI/);
    const labBox = labT?.parentElement;
    const labLines = labBox
      ? [...labBox.children].filter((e) => e !== labT).map((e) => ({ t: e.innerText.trim(), ...st(e, ['fontSize', 'fontWeight', 'color', 'paddingTop', 'marginTop']) }))
      : null;
    const dateIn = card.querySelector('input[type="date"]');
    return {
      box: `${Math.round(r0.width)}x${Math.round(r0.height)}`,
      title: leaves[0]?.innerText.trim(),
      lines,
      dateVal: dateKey ? { ...st(dateKey.nextElementSibling), h: Math.round(dateKey.parentElement.getBoundingClientRect().height) } : null,
      noteVal: noteKey ? { ...st(noteKey.nextElementSibling, ['fontSize', 'fontWeight', 'color', 'textAlign', 'whiteSpace']), w: Math.round(noteKey.nextElementSibling.getBoundingClientRect().width), h: Math.round(noteKey.parentElement.getBoundingClientRect().height) } : null,
      edit: editT ? { ...st(editT), input: dateIn ? { value: dateIn.value, disabled: dateIn.disabled } : null } : null,
      noEdit: noEdit ? { t: noEdit.innerText.trim().slice(0, 40), ...st(noEdit) } : null,
      labour: labT ? { title: labT.innerText.trim(), titleSt: st(labT), box: st(labBox, ['backgroundColor', 'borderTopColor', 'borderRadius', 'paddingTop', 'paddingLeft', 'marginTop']), lines: labLines } : null,
      blocks: leaves.filter((e) => /^[A-ZƏÖÜĞİŞÇ «»—·,]{8,}/.test(e.innerText.trim()) && e.innerText.trim() === e.innerText.trim().toUpperCase()).map((e) => e.innerText.trim().slice(0, 40)),
      buttons: [...card.querySelectorAll('button')].filter(vis).map((b) => b.innerText.trim() || b.getAttribute('aria-label')),
    };
  });
