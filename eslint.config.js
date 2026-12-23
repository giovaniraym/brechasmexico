import js from '@eslint/js';
import astro from 'eslint-plugin-astro';
import globals from 'globals';
import ts from 'typescript-eslint';

export default ts.config(
  // Lo que se genera solo y los datos, que no son código.
  { ignores: ['dist/', '.astro/', '.wrangler/', 'datos/', 'datos-muestra/', 'editar/', 'respaldos/'] },
  js.configs.recommended,
  ts.configs.recommended,
  astro.configs.recommended,
  {
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: {
      // Sin llaves solo cabe lo que se lee en una línea.
      curly: ['error', 'multi-line'],
      eqeqeq: 'error',
      'no-var': 'error',
      'prefer-const': 'error',
      'object-shorthand': 'error',
      'no-empty': ['error', { allowEmptyCatch: true }],
      // Vercel Analytics busca esa función por su nombre.
      '@typescript-eslint/no-unused-vars': ['error', { varsIgnorePattern: '^webAnalyticsBeforeSend$' }],
    },
  },
);
