import { defineConfig } from 'eslint/config';
import ts from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import vue from 'eslint-plugin-vue';
import vueParser from 'vue-eslint-parser';

// Oxlint handles standalone TypeScript files. ESLint checks Vue scripts and templates together.
export default defineConfig({
  files: ['**/*.vue'],
  plugins: { vue, '@typescript-eslint': ts },
  processor: vue.processors['.vue'],
  languageOptions: {
    parser: vueParser,
    parserOptions: {
      parser: tsParser,
      sourceType: 'module',
      ecmaFeatures: { jsx: true },
      extraFileExtensions: ['.vue']
    }
  },
  rules: {
    ...ts.configs.base.rules,
    ...ts.configs['eslint-recommended'].overrides[0].rules,
    ...ts.configs.strict.rules,
    ...vue.configs.base.rules,
    ...vue.configs.essential.rules,
    ...vue.configs['strongly-recommended'].rules,
    ...vue.configs.recommended.rules,

    '@typescript-eslint/no-explicit-any': 'off',
    '@typescript-eslint/no-non-null-assertion': 'off',
    '@typescript-eslint/no-unused-vars': [
      'error',
      {
        vars: 'all',
        args: 'all',
        ignoreRestSiblings: false,
        varsIgnorePattern: '^_',
        argsIgnorePattern: '^_'
      }
    ],
    '@typescript-eslint/unified-signatures': 'off',
    '@typescript-eslint/consistent-type-imports': [
      'error',
      {
        prefer: 'type-imports',
        disallowTypeAnnotations: false
      }
    ],
    '@typescript-eslint/no-empty-interface': [
      'error',
      {
        allowSingleExtends: true
      }
    ],
    '@typescript-eslint/no-redeclare': 'error',
    'no-use-before-define': 'off',
    '@typescript-eslint/no-use-before-define': [
      'error',
      {
        functions: false,
        classes: false,
        variables: true
      }
    ],
    'no-shadow': 'off',
    '@typescript-eslint/no-shadow': 'error',
    '@typescript-eslint/ban-types': 'off',
    '@typescript-eslint/consistent-type-definitions': 'off',
    '@typescript-eslint/no-empty-function': 'off',
    'vue/multi-word-component-names': 'off',
    'vue/no-reserved-component-names': 'off',
    'vue/valid-define-options': 'warn',
    'vue/valid-v-slot': 'off',
    'vue/html-self-closing': 'off',
    'vue/max-attributes-per-line': 'off',
    'vue/prop-name-casing': ['warn', 'camelCase'],
    'vue/singleline-html-element-content-newline': 'off',
    'vue/block-order': [
      'warn',
      {
        order: ['script', 'template', 'style']
      }
    ],
    'vue/component-api-style': ['warn', ['script-setup', 'composition']],
    'vue/component-name-in-template-casing': [
      'warn',
      'PascalCase',
      {
        registeredComponentsOnly: false,
        ignores: ['/^icon-/']
      }
    ],
    'vue/component-options-name-casing': ['warn', 'PascalCase'],
    'vue/custom-event-name-casing': ['warn', 'camelCase'],
    'vue/define-emits-declaration': ['warn', 'type-based'],
    'vue/define-macros-order': 'off',
    'vue/define-props-declaration': ['warn', 'type-based'],
    'vue/html-comment-content-newline': 'warn',
    'vue/next-tick-style': ['warn', 'promise'],
    'vue/no-duplicate-attr-inheritance': 'warn',
    'vue/no-static-inline-styles': 'off',
    'vue/no-template-target-blank': 'error',
    'vue/no-this-in-before-route-enter': 'error',
    'vue/no-undef-properties': 'warn',
    'vue/no-unsupported-features': 'warn',
    'vue/no-unused-emit-declarations': 'warn',
    'vue/no-unused-properties': 'warn',
    'vue/no-unused-refs': 'warn',
    'vue/no-use-v-else-with-v-for': 'error',
    'vue/no-useless-mustaches': 'warn',
    'vue/no-useless-v-bind': 'error',
    'vue/no-v-text': 'warn',
    'vue/padding-line-between-blocks': 'warn',
    'vue/prefer-define-options': 'warn',
    'vue/prefer-separate-static-class': 'warn',
    'vue/require-macro-variable-name': [
      'warn',
      {
        defineProps: 'props',
        defineEmits: 'emit',
        defineSlots: 'slots',
        useSlots: 'slots',
        useAttrs: 'attrs'
      }
    ]
  }
});
