// Gate BG6 checker A helpers: the «TARİXİ DÜZƏLT» box measured the same way on the prototype and the app (computed
// styles of the box, title, date input, «Tarixi saxla», the red refusal line and the hint). Read-only.
export const dateBoxStyles = (page) =>
  page.evaluate(() => {
    const title = [...document.querySelectorAll('div')].find(
      (d) => d.children.length === 0 && d.innerText.trim() === 'TARİXİ DÜZƏLT',
    );
    if (!title) {
      const noEdit = [...document.querySelectorAll('div,p')].find(
        (d) => d.children.length === 0 && /^Bu qeyd redaktə olunmur/.test(d.innerText.trim()),
      );
      return {
        box: null,
        noEdit: noEdit
          ? { text: noEdit.innerText.trim(), font: getComputedStyle(noEdit).fontSize, color: getComputedStyle(noEdit).color, mt: getComputedStyle(noEdit).marginTop }
          : null,
      };
    }
    const wrap = title.parentElement;
    const cs = (e) => getComputedStyle(e);
    const rect = (e) => {
      const r = e.getBoundingClientRect();
      return `${Math.round(r.width)}x${Math.round(r.height)}`;
    };
    const input = wrap.querySelector('input[type=date]');
    const button = [...wrap.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Tarixi saxla');
    const leaves = [...wrap.querySelectorAll('div,p')].filter((d) => d !== title && d.innerText.trim() && !d.querySelector('input,button'));
    const red = leaves.find((d) => /Dövr bağlıdır|gec ola bilməz/.test(d.innerText));
    const hint = leaves.find((d) => /^Məbləğ, tərəf/.test(d.innerText.trim()));
    const w = cs(wrap);
    const t = cs(title);
    const i = input && cs(input);
    const b = button && cs(button);
    return {
      box: rect(wrap),
      boxCss: `${w.backgroundColor} | border ${w.borderTopWidth} ${w.borderTopColor} | r ${w.borderTopLeftRadius} | pad ${w.padding} | mt ${w.marginTop}`,
      title: `${t.fontSize}/${t.fontWeight} ${t.color} ls ${t.letterSpacing} mb ${t.marginBottom}`,
      input: input
        ? `${rect(input)} ${i.fontSize} border ${i.borderTopColor} r ${i.borderTopLeftRadius} pad ${i.padding} bg ${i.backgroundColor} color ${i.color} value=${input.value} disabled=${input.disabled}`
        : null,
      button: button
        ? `${rect(button)} ${b.fontSize}/${b.fontWeight} pad ${b.padding} r ${b.borderTopLeftRadius} bg ${b.backgroundColor} color ${b.color} cursor ${b.cursor} disabled=${button.disabled} busy=${button.getAttribute('aria-busy')} svg=${button.querySelectorAll('svg').length}`
        : null,
      gap: input && button ? Math.round(button.getBoundingClientRect().x - input.getBoundingClientRect().right) : null,
      red: red ? `${cs(red).fontSize} ${cs(red).color} mt ${cs(red).marginTop} lh ${cs(red).lineHeight} «${red.innerText.trim()}»` : null,
      hint: hint ? `${cs(hint).fontSize} ${cs(hint).color} mt ${cs(hint).marginTop} lh ${cs(hint).lineHeight} «${hint.innerText.trim()}»` : null,
    };
  });
