import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from 'i18next';
import { InfoTip } from '@/shared/ui';

// LT2-1, LT2-2 (docs/inventory/drafts/lt2-dashboard-text.md): the click «i» toggletip that holds a caption.
const t = i18n.t.bind(i18n);

test('LT2-1: the trigger is a named button; the text is not shown until it is opened', () => {
  render(<InfoTip>indi kassada real</InfoTip>);
  expect(screen.getByRole('button', { name: t('common.explain') })).toBeInTheDocument();
  expect(screen.queryByText('indi kassada real')).not.toBeInTheDocument();
});

test('LT2-2: click opens, Escape closes and focus returns to the trigger; Enter opens too', async () => {
  const user = userEvent.setup();
  render(<InfoTip>indi kassada real</InfoTip>);
  const trigger = screen.getByRole('button', { name: t('common.explain') });
  await user.click(trigger);
  expect(await screen.findByText('indi kassada real')).toBeVisible();
  await user.keyboard('{Escape}');
  expect(screen.queryByText('indi kassada real')).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(await screen.findByText('indi kassada real')).toBeVisible();
});

test('LT2-2: an outside click closes it', async () => {
  const user = userEvent.setup();
  render(
    <>
      <InfoTip>indi kassada real</InfoTip>
      <p>outside</p>
    </>,
  );
  await user.click(screen.getByRole('button', { name: t('common.explain') }));
  expect(await screen.findByText('indi kassada real')).toBeVisible();
  await user.click(screen.getByText('outside'));
  expect(screen.queryByText('indi kassada real')).not.toBeInTheDocument();
});
