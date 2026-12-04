// Slice SS1 (TX gate G-3): the shared SearchSelect keyboard. Tab leaves the field for the next control and closes the
// list without a pick (WAI-ARIA APG combobox; the prototype `mkSel` Tab goes to the next field, `ss1-proto-*.txt` K7 /
// K11); the options and the add row are reached by the arrows + Enter only, never by Tab. Inventory
// `docs/inventory/drafts/ss1-searchselect-tab.md`.
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { SearchSelect, type SearchSelectAdd } from '@/shared/ui';

const OPTIONS = [
  { value: 'a', label: 'Alma' },
  { value: 's', label: 'Şaftalı' },
];

function Form({ initial = '', add }: { initial?: string; add?: SearchSelectAdd }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <input aria-label="Əvvəl" />
      <SearchSelect
        aria-label="Təchizatçı"
        options={OPTIONS}
        value={value}
        onChange={setValue}
        emptyText="Tapılmadı."
        {...(add ? { add } : {})}
      />
      <button type="button">Sonra</button>
    </>
  );
}

const fullAdd = (onFull = vi.fn()) => ({ fullLabel: '+ Yeni təchizatçı əlavə et…', onFull });

function setup(props: Parameters<typeof Form>[0] = {}) {
  const user = userEvent.setup();
  render(<Form {...props} />);
  return { user, input: screen.getByRole('combobox', { name: 'Təchizatçı' }) };
}

test('SS1-8: Tab from the open list (no text) goes to the next control, the list closes, nothing is picked', async () => {
  const { user, input } = setup({ add: fullAdd() });
  screen.getByRole('textbox', { name: 'Əvvəl' }).focus();
  await user.tab();
  expect(input).toHaveFocus();
  expect(screen.getByRole('listbox')).toBeInTheDocument();
  await user.tab();
  expect(screen.getByRole('button', { name: 'Sonra' })).toHaveFocus();
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(input).toHaveValue('');
});

// In Chrome the list closed on the input's blur was removed while no element had focus, and the dialog's focus trap
// (Radix FocusScope: a removed node with the focus on body focuses the dialog) took the Tab (live ss1-app-mock-1280.txt
// before the fix: «DIV|Yeni özügedən texnika»). jsdom does not run that timing, so the test pins the cause: the Tab
// keydown closes the list while the field still holds the focus.
test('SS1-8b: the Tab and Shift+Tab keydown close the list while the field keeps the focus', async () => {
  const { user, input } = setup({ add: fullAdd() });
  for (const shiftKey of [false, true]) {
    await user.click(input);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.keyDown(input, { key: 'Tab', shiftKey });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(input).toHaveFocus();
  }
});

test('SS1-9: Tab with typed text goes to the next control and drops the text; the value stays', async () => {
  const onQuick = vi.fn();
  const { user, input } = setup({
    initial: 'a',
    add: { fullLabel: '+ Yeni…', quickLabel: (q) => `+ «${q}» — yeni`, onQuick },
  });
  await user.click(input);
  await user.type(input, 'zzq');
  expect(screen.getByRole('button', { name: '+ «zzq» — yeni' })).toBeInTheDocument();
  await user.tab();
  // The clear «×» is the next stop when a value is chosen (the prototype's «×» is a Tab stop too, K14).
  expect(screen.getByRole('button', { name: 'Təmizlə' })).toHaveFocus();
  expect(input).toHaveValue('Alma');
  expect(onQuick).not.toHaveBeenCalled();
  await user.tab();
  expect(screen.getByRole('button', { name: 'Sonra' })).toHaveFocus();
});

test('SS1-10: Tab after Escape (list closed) goes to the next control', async () => {
  const { user, input } = setup({ add: fullAdd() });
  await user.click(input);
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('listbox')).toBeNull();
  await user.tab();
  expect(screen.getByRole('button', { name: 'Sonra' })).toHaveFocus();
});

test('SS1-11: Shift+Tab from the open list goes to the previous control, the list closes', async () => {
  const { user, input } = setup({ add: fullAdd() });
  await user.click(input);
  await user.tab({ shift: true });
  expect(screen.getByRole('textbox', { name: 'Əvvəl' })).toHaveFocus();
  expect(screen.queryByRole('listbox')).toBeNull();
});

test('SS1-6: the options and the add row are no Tab stops', async () => {
  const { user, input } = setup({ add: fullAdd() });
  await user.click(input);
  for (const option of screen.getAllByRole('option'))
    expect(option).toHaveAttribute('tabindex', '-1');
  expect(screen.getByRole('button', { name: '+ Yeni təchizatçı əlavə et…' })).toHaveAttribute(
    'tabindex',
    '-1',
  );
});

test('SS1-5: ArrowDown past the last option marks the add row; Enter runs it and closes the list', async () => {
  const onFull = vi.fn();
  const { user, input } = setup({ add: fullAdd(onFull) });
  await user.click(input);
  await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
  const addRow = screen.getByRole('button', { name: '+ Yeni təchizatçı əlavə et…' });
  expect(input).toHaveAttribute('aria-activedescendant', addRow.id);
  // The arrows stop at the add row.
  await user.keyboard('{ArrowDown}');
  expect(input).toHaveAttribute('aria-activedescendant', addRow.id);
  await user.keyboard('{ArrowUp}');
  expect(input).toHaveAttribute('aria-activedescendant', expect.stringMatching(/-1$/));
  await user.keyboard('{ArrowDown}{Enter}');
  expect(onFull).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(input).toHaveValue('');
});

test('SS1-5d: the arrow mark is one visible inset ring on an option and on the add row (SS1 gate G-6)', async () => {
  const ring = 'shadow-[inset_0_0_0_1.5px_var(--color-brand-600)]';
  const { user, input } = setup({ add: fullAdd(vi.fn()) });
  await user.click(input);
  await user.keyboard('{ArrowDown}');
  const marked = document.getElementById(input.getAttribute('aria-activedescendant') ?? '');
  expect(marked).toHaveClass(ring);
  await user.keyboard('{ArrowDown}{ArrowDown}');
  const addRow = screen.getByRole('button', { name: '+ Yeni təchizatçı əlavə et…' });
  expect(input).toHaveAttribute('aria-activedescendant', addRow.id);
  expect(addRow).toHaveClass(ring);
  expect(marked).not.toHaveClass(ring);
});

test('SS1-5b: typed text with no match: ArrowDown marks the quick add row, Enter adds the typed name', async () => {
  const onQuick = vi.fn();
  const { user, input } = setup({
    add: { fullLabel: '+ Yeni…', quickLabel: (q) => `+ «${q}» — yeni`, onQuick },
  });
  await user.click(input);
  await user.type(input, 'Yeni Firma');
  await user.keyboard('{ArrowDown}{Enter}');
  expect(onQuick).toHaveBeenCalledWith('Yeni Firma');
});

test('SS1-5c: an add row without a handler («tezliklə») is not marked by the arrows', async () => {
  const { user, input } = setup({ add: { fullLabel: '+ Yeni…' } });
  await user.click(input);
  await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
  expect(input).toHaveAttribute('aria-activedescendant', expect.stringMatching(/-1$/));
  await user.keyboard('{Enter}');
  expect(input).toHaveValue('Şaftalı');
});
