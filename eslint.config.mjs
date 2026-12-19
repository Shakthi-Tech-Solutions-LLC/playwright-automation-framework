import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['node_modules/**', 'playwright-report/**', 'test-results/**', '.unit-results/**', 'demo-results/**', 'sauce-results/**', 'sauce-reports/**', 'visual-results/**', 'visual-report/**', 'allure-results/**', 'allure-report/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
);
