import js from '@eslint/js';
import boundaries from 'eslint-plugin-boundaries';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

// Import direction: app -> pages -> features -> shared. A feature is reachable from outside only via its index.ts.
const featureEntry = { element: { type: 'feature', fileInternalPath: 'index.ts' } };

export default defineConfig(
  {
    ignores: [
      'dist',
      'coverage',
      'public/mockServiceWorker.js',
      'sources',
      'playwright-report',
      'test-results',
      // Gate agents' parity scripts, kept for the builder to rerun (PARITY_GATE «Round limit» 6).
      'scripts/parity/*/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.browser,
      parserOptions: {
        projectService: {
          allowDefaultProject: ['*.js', '*.ts', 'scripts/*.mjs', 'e2e/*.ts'],
          defaultProject: './tsconfig.node.json',
          // One e2e spec per module plus the configs: past the default limit of 8 since the finance spec.
          maximumDefaultProjectFileMatchCount_THIS_WILL_SLOW_DOWN_LINTING: 20,
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'jsx-a11y': jsxA11y,
      boundaries,
    },
    settings: {
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': [
        { type: 'app', pattern: 'src/app' },
        { type: 'pages', pattern: 'src/pages' },
        { type: 'feature', pattern: 'src/features/*', capture: ['featureName'] },
        { type: 'shared', pattern: 'src/shared' },
        { type: 'test', pattern: 'src/test' },
        { type: 'mocks', pattern: 'src/mocks' },
      ],
      'import/resolver': { typescript: true },
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.flatConfigs.recommended.rules,
      'react-refresh/only-export-components': ['error', { allowConstantExport: true }],
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            { allow: { dependency: { relationship: { to: 'internal' } } } },
            { from: { element: { type: 'app' } }, allow: { to: { element: { type: 'pages' } } } },
            { from: { element: { type: 'app' } }, allow: { to: featureEntry } },
            { from: { element: { type: 'pages' } }, allow: { to: featureEntry } },
            { from: { element: { type: 'feature' } }, allow: { to: featureEntry } },
            { from: { element: { type: 'mocks' } }, allow: { to: featureEntry } },
            {
              from: { element: { types: { anyOf: ['app', 'pages', 'feature', 'test', 'mocks'] } } },
              allow: { to: { element: { type: 'shared' } } },
            },
            { from: { element: { type: 'test' } }, allow: { to: { element: { type: '*' } } } },
            { allow: { to: { origin: 'external' } } },
          ],
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['../../*'],
              message: 'Use the @/ path alias instead of deep relative imports.',
            },
          ],
        },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      // `onClick={() => setOpen(false)}` is idiomatic React; braces there add noise, not safety.
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: 'dangerouslySetInnerHTML is forbidden (security rule, CONTRIBUTING.md).',
        },
      ],
    },
  },
  {
    files: ['**/*.test.{ts,tsx}', 'src/test/**'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/unbound-method': 'off',
    },
  },
  {
    files: ['*.js', '*.ts', 'scripts/**', 'e2e/**'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['**/*.{js,mjs}'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  prettier,
);
