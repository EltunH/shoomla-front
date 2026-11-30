// OA5 (owner Q500 a): the bundle budget counts the real app apart from the MSW mock chunks, which load only when
// VITE_API_MOCKING is true (src/main.tsx). The split walks the Vite manifest from index.html and does not enter
// src/mocks/*; a chunk the app also reaches stays app code.
import { expect, test } from 'vitest';
import { appFiles } from './bundle-split.mjs';

const manifest = {
  'index.html': {
    file: 'assets/index-a.js',
    isEntry: true,
    imports: ['_shared-b.js'],
    dynamicImports: ['src/mocks/browser.ts', 'src/app/App.tsx'],
  },
  '_shared-b.js': { file: 'assets/shared-b.js' },
  'src/app/App.tsx': {
    file: 'assets/App-c.js',
    imports: ['_shared-b.js'],
    dynamicImports: ['src/features/x.tsx'],
  },
  'src/features/x.tsx': { file: 'assets/x-d.js' },
  'src/mocks/browser.ts': {
    file: 'assets/browser-e.js',
    imports: ['src/mocks/handlers.ts', '_shared-b.js'],
  },
  'src/mocks/handlers.ts': { file: 'assets/handlers-f.js', imports: ['_db-g.js'] },
  '_db-g.js': { file: 'assets/db-g.js' },
};

test('B-1: the app set is every chunk reached from index.html without entering src/mocks', () => {
  expect([...appFiles(manifest)].sort()).toEqual([
    'App-c.js',
    'index-a.js',
    'shared-b.js',
    'x-d.js',
  ]);
});

test('B-2: a chunk reached only through the mocks is not app code', () => {
  const files = appFiles(manifest);
  for (const mock of ['browser-e.js', 'handlers-f.js', 'db-g.js'])
    expect(files.has(mock)).toBe(false);
});
