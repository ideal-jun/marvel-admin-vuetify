// @unocss-include
import { defineConfig, transformerDirectives, transformerVariantGroup } from 'unocss';
import type { Preset } from 'unocss';
import { presetWind4 } from '@unocss/preset-wind4';
import { presetSoybeanAdmin } from '@sa/uno-preset';
import { themeVars } from './src/theme/vars';

/**
 * UnoCSS + Vuetify 集成（对照 create-vuetify 官方 unocss-wind4 模板）
 *
 * 1. `outputToCssLayers` 把 Uno 的输出放进 `uno-*` 层，层序由 public/layers.css 声明：
 *    uno-base(含 reset) → vuetify-core → vuetify-components → uno-icons →
 *    vuetify-overrides → vuetify-utilities → uno-shortcuts → uno-default
 * 2. 因此**不再需要关掉 presetWind4 的 reset**：它落在 uno-base，天然的比 Vuetify 层低；
 * 3. `theme.font` 会生成 `--font-body` / `--font-heading`，settings.scss 里 Vuetify 的
 *    字体设置直接引用这两个变量。
 */
export default defineConfig({
  content: {
    pipeline: {
      exclude: ['node_modules', 'dist']
    }
  },
  theme: {
    colors: themeVars.colors,
    /** presetWind4 把 boxShadow 重命名为 shadow */
    shadow: themeVars.boxShadow,
    /**
     * 与 settings.scss 里 $body-font-family / $heading-font-family 对应。
     * 官方模板把这两项指向 Roboto（字体文件由 @fontsource/roboto 提供），
     * mono 指向 Roboto Mono（@fontsource/roboto-mono）。
     */
    font: {
      body: "Roboto, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif",
      heading: "Roboto, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif",
      mono: "'Roboto Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Courier New', monospace"
    },
    /** presetWind4 把顶层 fontSize 移入 text.*.fontSize */
    text: {
      'icon-xs': { fontSize: '0.875rem' },
      'icon-small': { fontSize: '1rem' },
      icon: { fontSize: '1.125rem' },
      'icon-large': { fontSize: '1.5rem' },
      'icon-xl': { fontSize: '2rem' }
    }
  },
  shortcuts: {
    'card-wrapper': 'rd-8px shadow-sm'
  },
  // `theme.font` 的 CSS 变量是按需生成的（preflights.theme: 'on-demand'），
  // 而 settings.scss 用 `var(--font-body)` 直接引用，Uno 看不到依赖关系，
  // 所以照官方模板把它们放进 safelist 强制生成。
  safelist: ['font-heading', 'font-body', 'font-mono'],
  transformers: [transformerDirectives(), transformerVariantGroup()],
  /** 官方模板的层输出配置：把所有 Uno 产出包进 uno-* 层，`properties` 层保持不包裹 */
  outputToCssLayers: {
    cssLayerName: layer => (layer === 'properties' ? null : `uno-${layer}`)
  },
  // presetWind4 与 @sa/uno-preset 各自引用 preset-mini / preset-wind4 的 Theme 泛型，
  // 两者类型不互通；这里显式收敛为 Preset[]，运行期不受影响。
  presets: [
    presetWind4({
      dark: 'class',
      preflights: {
        // 保持默认开启：输出落在 uno-base 层，层序上低于 Vuetify，不会再压掉 .v-main 之类的布局
        reset: true,
        theme: 'on-demand',
        property: true
      }
    }),
    presetSoybeanAdmin()
  ] as Preset[]
});
