import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog } from './ConfirmDialog';
import { Switch } from './Switch';

test('Switch toggles with click and keyboard', async () => {
  const user = userEvent.setup();
  const onCheckedChange = vi.fn();
  render(<Switch checked={false} onCheckedChange={onCheckedChange} label="Active" />);
  const toggle = screen.getByRole('switch', { name: 'Active' });

  await user.click(toggle);
  toggle.focus();
  await user.keyboard(' ');
  expect(onCheckedChange).toHaveBeenCalledTimes(2);
  expect(onCheckedChange).toHaveBeenCalledWith(true);
});

test('ConfirmDialog confirms, cancels, and disables the action when blocked', async () => {
  const user = userEvent.setup();
  const onConfirm = vi.fn();
  const onOpenChange = vi.fn();
  const { rerender } = render(
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title="Delete?"
      confirmLabel="Delete"
      onConfirm={onConfirm}
    >
      Body
    </ConfirmDialog>,
  );

  await user.click(screen.getByRole('button', { name: 'Delete' }));
  expect(onConfirm).toHaveBeenCalledOnce();
  await user.keyboard('{Escape}');
  expect(onOpenChange).toHaveBeenCalledWith(false);

  rerender(
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title="Delete?"
      confirmLabel="Delete"
      onConfirm={onConfirm}
      isBlocked
    >
      Body
    </ConfirmDialog>,
  );
  expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();
});
