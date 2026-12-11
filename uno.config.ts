// @unocss-include
import { defineConfig, transformerDirectives, transformerVariantGroup } from 'unocss';
import type { Preset } from 'unocss';
// 按官网安装说明显式依赖 @unocss/preset-wind4（不要依赖 unocss 的透传导出）
import { presetWind4 } from '@unocss/preset-wind4';
import { presetSoybeanAdmin } from '@sa/uno-preset';
import { themeVars } from './src/theme/vars';

/**
 * 样式层序契约（见 design.md D7 与 docs/styling-layers.md）
 *
 * Vuetify 声明的层序：vuetify-core, base, vuetify-components, vuetify-overrides, vuetify-utilities, vuetify-final
 *
 * - 我们的基础重置放在 `@layer base`，可被 Vuetify 组件样式覆盖；
 * - Vuetify 组件样式在 `@layer vuetify-components`；
 * - UnoCSS 工具类**不分层**，因此同名类冲突时由 Uno 版生效；
 * - presetWind4 的 `@property` 前置样式输出到 `@layer properties`（见其 preflights.property）。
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
  presets: [
    presetWind4({
      dark: 'class',
      preflights: {
        // 必须关掉（默认开启）：wind4 的 reset 含
        // `*, ::after, ::before, ::backdrop, ::file-selector-button { padding: 0 }`，
        // 且未分层输出，会压掉 Vuetify 分层布局样式——实测 `.v-main` 的 padding 被清零、
        // 输入框描边消失。基础重置由 src/styles/css/reset.css 承担（放在 @layer base）。
        reset: false,
        // 主题 CSS 变量按需生成（官网默认值），保持默认行为
        theme: 'on-demand',
        // `@property` 注册保留（默认开启），用于让自定义属性可被浏览器动画/优化
        property: true
      }
    }),
    presetSoybeanAdmin()
  ] as Preset[]
});
