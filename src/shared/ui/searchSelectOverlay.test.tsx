import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Drawer } from './Drawer';
import { Modal } from './Modal';
import { SearchSelect } from './SearchSelect';

// Owner OQ-32 a (2026-11-05): Escape in an open search list closes the list, not the drawer or dialog around it; a
// second Escape closes that. The prototype `mkSel` (P:7767-7779) opens its list on every focus click and runs its pick
// again on a re-pick.
const OPTIONS = [
  { value: 'a', label: 'Alma' },
  { value: 's', label: 'Şaftalı' },
];

function Picker({ onRepick }: { onRepick?: () => void }) {
  const [value, setValue] = useState('a');
  return (
    <SearchSelect
      aria-label="Məhsul"
      options={OPTIONS}
      value={value}
      onChange={setValue}
      emptyText="Tapılmadı."
      {...(onRepick ? { onRepick } : {})}
    />
  );
}

test.each([
  [
    'Drawer',
    (onOpenChange: (open: boolean) => void) => (
      <Drawer open onOpenChange={onOpenChange} title="Yeni əkmə">
        <Picker />
      </Drawer>
    ),
  ],
  [
    'Modal',
    (onOpenChange: (open: boolean) => void) => (
      <Modal open onOpenChange={onOpenChange} title="Köçür">
        <Picker />
      </Modal>
    ),
  ],
])('%s: Escape closes an open list first, then the overlay', async (_name, ui) => {
  const user = userEvent.setup();
  const onOpenChange = vi.fn();
  render(ui(onOpenChange));
  await user.click(screen.getByRole('combobox', { name: 'Məhsul' }));
  expect(screen.getByRole('listbox')).toBeInTheDocument();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(onOpenChange).not.toHaveBeenCalled();
  await user.keyboard('{Escape}');
  expect(onOpenChange).toHaveBeenCalledWith(false);
});

test('a click on the focused field after a pick opens the list again', async () => {
  const user = userEvent.setup();
  render(<Picker />);
  const input = screen.getByRole('combobox', { name: 'Məhsul' });
  await user.click(input);
  await user.click(screen.getByRole('option', { name: 'Şaftalı' }));
  expect(screen.queryByRole('listbox')).toBeNull();
  await user.click(input);
  expect(screen.getByRole('option', { name: 'Alma' })).toBeInTheDocument();
});

test('a re-pick of the chosen option calls onRepick, a new pick does not', async () => {
  const user = userEvent.setup();
  const onRepick = vi.fn();
  render(<Picker onRepick={onRepick} />);
  const input = screen.getByRole('combobox', { name: 'Məhsul' });
  await user.click(input);
  await user.click(screen.getByRole('option', { name: 'Alma' }));
  expect(onRepick).toHaveBeenCalledTimes(1);
  await user.click(input);
  await user.click(screen.getByRole('option', { name: 'Şaftalı' }));
  expect(onRepick).toHaveBeenCalledTimes(1);
});

test('a list reopened by a click marks no row, so Enter picks nothing (gate G-5)', async () => {
  const user = userEvent.setup();
  const onRepick = vi.fn();
  render(<Picker onRepick={onRepick} />);
  const input = screen.getByRole('combobox', { name: 'Məhsul' });
  await user.click(input);
  await user.keyboard('{ArrowDown}');
  await user.click(screen.getByRole('option', { name: 'Şaftalı' }));
  await user.click(input);
  await user.keyboard('{Enter}');
  expect(input).toHaveValue('');
  expect(screen.getByRole('listbox')).toBeInTheDocument();
  expect(onRepick).not.toHaveBeenCalled();
});

test('a list closed by an Enter pick or Escape starts the arrows from the first row again (gate G-17)', async () => {
  const user = userEvent.setup();
  render(<Picker />);
  const input = screen.getByRole('combobox', { name: 'Məhsul' });
  await user.click(input);
  await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
  expect(input).toHaveValue('Şaftalı');
  await user.keyboard('{ArrowDown}');
  expect(input).toHaveAttribute('aria-activedescendant', expect.stringMatching(/-0$/));

  await user.keyboard('{ArrowDown}{Escape}{ArrowDown}');
  expect(input).toHaveAttribute('aria-activedescendant', expect.stringMatching(/-0$/));
});
