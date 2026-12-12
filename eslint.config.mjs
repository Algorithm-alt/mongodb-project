import parser from '@typescript-eslint/parser';

export default [{
  files: ['**/*.{ts,tsx,mjs}'],
  languageOptions: { parser },
  rules: {
    'no-async-promise-executor': 'error', 'no-cond-assign': 'error',
    'no-constant-binary-expression': 'error', 'no-dupe-keys': 'error',
    'no-duplicate-case': 'error', 'no-fallthrough': 'error',
    'no-self-assign': 'error', 'no-unreachable': 'error',
    'no-unsafe-finally': 'error', 'no-unsafe-optional-chaining': 'error',
    'no-eval': 'error', 'no-new-func': 'error', 'use-isnan': 'error'
  }
}];
