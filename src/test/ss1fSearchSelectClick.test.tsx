// Slice SS1F (SS1 gate G-1): a mouse click from an open SearchSelect list to another control of the same dialog. In
// Chrome the click was lost: the blur closed the list in the microtask right after the blur, while the focus was on body
// (between the blur of the picker and the focus of the clicked field), and the dialog's focus trap (Radix FocusScope,
// `react-focus-scope/dist/index.mjs:67-71`: a removed node with the focus on body focuses the container) took the focus
// (live `scripts/parity/ss/out/ss1f-cause-1280.txt`). Inventory `docs/inventory/drafts/ss1-searchselect-tab.md`
// SS1-14 .. SS1-16.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Modal, SearchSelect } from '@/shared/ui';

const OPTIONS = [
  { value: 'a', label: 'Alma' },
  { value: 's', label: 'Şaftalı' },
];

function Picker({ label }: { label: string }) {
  const [value, setValue] = useState('');
  return (
    <SearchSelect
      aria-label={label}
      options={OPTIONS}
      value={value}
      onChange={setValue}
      emptyText="Tapılmadı."
    />
  );
}

function Dialog({ onButton = () => {} }: { onButton?: () => void }) {
  return (
    <Modal open onOpenChange={() => {}} title="Yeni texnika">
      <Picker label="Sürücü" />
      <input aria-label="Tutum" />
      <Picker label="Təchizatçı" />
      <button type="button" onClick={onButton}>
        Sinif
      </button>
    </Modal>
  );
}

function setup(onButton?: () => void) {
  const user = userEvent.setup();
  render(<Dialog {...(onButton ? { onButton } : {})} />);
  return {
    user,
    first: screen.getByRole('combobox', { name: 'Sürücü' }),
    second: screen.getByRole('combobox', { name: 'Təchizatçı' }),
    plain: screen.getByRole('textbox', { name: 'Tutum' }),
  };
}

// The browser runs a microtask checkpoint after the blur listener, before the clicked field gets the focus; jsdom's
// user-event does not, so this test steps the same order by hand: blur, microtasks (focus on body), then the focus.
test('SS1-14b: the blur keeps the list in the DOM through the microtasks that follow it (focus on body)', async () => {
  const { user, first, plain } = setup();
  await user.click(first);
  expect(screen.getByRole('listbox')).toBeInTheDocument();
  const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
  const previous = env.IS_REACT_ACT_ENVIRONMENT;
  env.IS_REACT_ACT_ENVIRONMENT = false;
  try {
    first.blur();
    for (let i = 0; i < 10; i += 1) await Promise.resolve();
    expect(document.activeElement).toBe(document.body);
    expect(screen.queryByRole('listbox')).toBeInTheDocument();
    plain.focus();
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    expect(plain).toHaveFocus();
  } finally {
    env.IS_REACT_ACT_ENVIRONMENT = previous;
  }
});

test('SS1-14: list open, a click on a plain field focuses that field and closes the list', async () => {
  const { user, first, plain } = setup();
  await user.click(first);
  await user.click(plain);
  expect(plain).toHaveFocus();
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(first).toHaveAttribute('aria-expanded', 'false');
});

test('SS1-15: list open, a click on a second picker focuses it and opens its list only', async () => {
  const { user, first, second } = setup();
  await user.click(first);
  await user.click(second);
  expect(second).toHaveFocus();
  expect(second).toHaveAttribute('aria-expanded', 'true');
  expect(first).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getAllByRole('listbox')).toHaveLength(1);
});

test('SS1-16: list open, a click on a button runs it and closes the list', async () => {
  const onButton = vi.fn();
  const { user, first } = setup(onButton);
  await user.click(first);
  await user.click(screen.getByRole('button', { name: 'Sinif' }));
  expect(onButton).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Sinif' })).toHaveFocus();
  expect(screen.queryByRole('listbox')).toBeNull();
});
