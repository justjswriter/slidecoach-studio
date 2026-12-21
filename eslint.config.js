import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// Правила слоёв: импортировать можно только «вниз» — app → pages → features → shared.
const forbid = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns }],
})

const deepFeatureImport = {
  group: ['@/features/*/*'],
  message: 'Импортируйте модуль только через его index.ts.',
}

export default tseslint.config(
  { ignores: ['dist', 'dist-profile', 'coverage', 'public', 'docs'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  { languageOptions: { globals: globals.browser } },
  {
    files: ['src/shared/**'],
    rules: forbid({
      group: ['@/features/**', '@/pages/**', '@/app/**', '@/mocks/**'],
      message: 'shared не знает о верхних слоях.',
    }),
  },
  {
    files: ['src/features/**'],
    rules: forbid(
      {
        group: ['@/features/**', '../../*'],
        message: 'Модули не импортируют друг друга. Свяжите их в pages или app.',
      },
      {
        group: ['@/pages/**', '@/app/**', '@/mocks/**'],
        message: 'Модуль не знает о верхних слоях.',
      },
    ),
  },
  {
    files: ['src/pages/**'],
    rules: forbid(deepFeatureImport, {
      group: ['@/app/**', '@/mocks/**'],
      message: 'Страница не знает о слое app.',
    }),
  },
  { files: ['src/app/**'], rules: forbid(deepFeatureImport) },
)
