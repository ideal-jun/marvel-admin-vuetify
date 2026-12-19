import type { Preset } from 'unocss';
import { defineConfig, transformerDirectives, transformerVariantGroup } from 'unocss';
import { presetWind4 } from '@unocss/preset-wind4';
import { presetMarvelAdmin } from '@marvel/uno-preset';
import { elevations, rounded, typography } from './build/config/uno';
import * as breakpoints from './src/theme/breakpoints';

// 只映射 Vuetify 的变量名，实际色值由当前主题提供。
const themeRoles = [
  'primary',
  'secondary',
  'success',
  'warning',
  'error',
  'info',
  'background',
  'surface',
  'surface-bright',
  'surface-light',
  'surface-variant',
  ...['lighten-1', 'lighten-2', 'lighten-3', 'darken-1', 'darken-2'].map(step => `primary-${step}`),
  'secondary-darken-1'
];

const colors = Object.fromEntries(
  themeRoles.flatMap(role => [
    [role, `rgb(var(--v-theme-${role}))`],
    [`on-${role}`, `rgb(var(--v-theme-on-${role}))`]
  ])
);

// 在局部主题边界重新解析 Wind4 色值，实色背景采用 Vuetify 的前景色。
const themeVariables = Object.entries(colors).map(([key, color]) => `--colors-${key}: ${color};`);
const backgroundStyles = themeRoles.map(
  role => `
  .bg-${role} {
    color: var(--colors-on-${role});
    --v-theme-overlay-multiplier: var(--v-theme-${role}-overlay-multiplier);
  }
`
);

// CSS 层序由 public/layers.css 声明。UnoCSS 关闭 reset，保留 Vuetify 的基础样式。
export default defineConfig({
  content: {
    pipeline: {
      exclude: ['node_modules', 'dist']
    }
  },
  presets: [
    presetWind4({
      preflights: {
        reset: false
      },
      dark: {
        dark: '.v-theme--dark',
        light: '.v-theme--light'
      }
    }),
    presetMarvelAdmin()
  ] as Preset[],
  transformers: [transformerDirectives(), transformerVariantGroup()],
  theme: {
    colors,
    breakpoint: breakpoints.forUnoCSS,
    font: {
      heading: 'Roboto, sans-serif',
      body: 'Roboto, sans-serif',
      mono: '"Roboto Mono", sans-serif'
    }
  },
  preflights: [
    {
      layer: 'vuetify-overrides',
      getCSS: () => `
      .v-theme--light, .v-theme--dark { ${themeVariables.join('\n')} }
      ${backgroundStyles.join('\n')}
    `
    }
  ],
  rules: [
    ...elevations,
    ...typography,
    ['text-medium-emphasis', { color: 'rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity))' }]
  ],
  shortcuts: rounded,
  safelist: [
    // 组件属性在运行时拼接类名，模板扫描无法推断。
    ...Object.keys(colors).flatMap(role => [`bg-${role}`, `text-${role}`, `border-${role}`]),
    ...elevations.map(([name]) => name),
    ...Object.keys(rounded),
    'font-heading',
    'font-body',
    'font-mono'
  ],
  outputToCssLayers: {
    cssLayerName: layer => (layer === 'properties' || layer === 'vuetify-overrides' ? layer : `uno-${layer}`)
  }
});
