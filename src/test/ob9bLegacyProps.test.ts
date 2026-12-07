// Slice OB9b (docs/inventory/drafts/ob9b-plantings-land-legacy.md, owner Q717 a): every dialog follows the one close
// rule, so the legacy props `dismissible` (Modal, ConfirmDialog, CatalogFormModal) and `closeOnEscape` (Drawer) are gone
// from the app code, with their branches in the shells.
const sources = import.meta.glob<string>(['/src/**/*.{ts,tsx}', '!/src/test/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

test('OB9b-X1: no `dismissible` or `closeOnEscape` left in src/', () => {
  expect(Object.keys(sources).length).toBeGreaterThan(100);
  const hits = Object.entries(sources)
    .filter(([, text]) => /dismissible|closeOnEscape/.test(text))
    .map(([path]) => path);
  expect(hits).toEqual([]);
});
