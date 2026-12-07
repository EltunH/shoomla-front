// OB group gate round 1 (brief risk 3): does the busy helper of ob5MachineryClose / ob5IrrigationClose /
// ob6MaterialsClose / ob6AgronomyFarmClose (`keepsWhileBusy`: Escape, outside press, then «no ask, still open») notice a
// dialog that has NO busy guard? A dirty Modal with busy={false} stands in for a dialog whose guard went missing.
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createElement as h } from 'react';
import { expect, test } from 'vitest';
import { Modal } from '@/shared/ui/Modal';

const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';
const ask = () => screen.queryByRole('dialog', { name: ASK });

function renderUnguarded() {
  render(
    h(Modal, { open: true, onOpenChange: () => {}, title: 'Form', dirty: true, busy: false }, h('input', { 'aria-label': 'x' })),
  );
  return screen.getByRole('dialog', { name: 'Form' });
}

test('the OB5 / OB6 helper order passes on a dialog with no busy guard (masks it)', async () => {
  const user = userEvent.setup();
  const dialog = renderUnguarded();
  // ob6MaterialsClose.test.tsx:90-94 order.
  await user.keyboard('{Escape}');
  fireEvent.pointerDown(dialog.parentElement);
  fireEvent.click(dialog.parentElement);
  expect(dialog).toBeInTheDocument();
  expect(ask()).toBeNull();
});

test('the OB7 / OB9 helper order (ask checked right after Escape) catches the same dialog', async () => {
  const user = userEvent.setup();
  renderUnguarded();
  await user.keyboard('{Escape}');
  expect(ask()).not.toBeNull();
});
