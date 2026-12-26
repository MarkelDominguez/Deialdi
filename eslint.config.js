import astro from 'eslint-plugin-astro';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist/',
      '.astro/',
      '.wrangler/',
      'coverage/',
      '.playwright/',
      '.claude/',
      'test-results/',
    ],
  },
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    // Los textos externos se muestran siempre como texto, nunca como HTML.
    files: ['**/*.astro'],
    rules: { 'astro/no-set-html-directive': 'error' },
  },
);
