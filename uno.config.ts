// @unocss-include
import { defineConfig, presetWind4, transformerDirectives, transformerVariantGroup } from 'unocss';
import type { Preset } from 'unocss';
import { presetSoybeanAdmin } from '@sa/uno-preset';
import { themeVars } from './src/theme/vars';

/**
 * 样式层序契约（见 design.md D7）
 *
 * - Vuetify 的全部样式都在 `@layer vuetify-*` 里，受层序约束；
 * - UnoCSS 的输出不分层，因此同名类冲突时由 Uno 版生效；
 * - 需要 Vuetify 版本的类时，不要用同名 Uno 类名去覆盖，而是干脆不写那个类。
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
  transformers: [transformerDirectives(), transformerVariantGroup()],
  // presetWind4 与 @sa/uno-preset 各自引用 preset-mini / preset-wind4 的 Theme 泛型，
  // 两者类型不互通；这里显式收敛为 Preset[]，运行期不受影响。
  // 必须显式关掉 presetWind4 的 reset（默认开启）：它含
  // `*, ::after, ::before, ::backdrop, ::file-selector-button { padding: 0 }`，
  // 未分层输出会压掉 Vuetify 分层布局样式——实测 `.v-main` 的 padding 被清零，
  // 内容被侧边栏盖住。基础重置改由 src/styles/css/reset.css 承担，见 design.md D7。
  presets: [presetWind4({ dark: 'class', preflights: { reset: false } }), presetSoybeanAdmin()] as Preset[]
});
