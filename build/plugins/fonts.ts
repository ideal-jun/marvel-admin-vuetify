import type { PluginOption } from 'vite';
import ViteFonts from 'unplugin-fonts/vite';

/**
 * Roboto 字体（Vuetify 的默认字体）
 *
 * Vuetify 不会自带字体文件，官方安装文档要求自行引入，推荐用 unplugin-fonts +
 * @fontsource/roboto（也是 create-vuetify 脚手架的默认方案）：
 * https://vuetifyjs.com/en/getting-started/installation/#fonts
 *
 * 生成的虚拟样式在 src/main.ts 里以 `import 'unfonts.css'` 引入。
 */
export function setupFonts(): PluginOption {
  return ViteFonts({
    fontsource: {
      families: [
        {
          name: 'Roboto',
          weights: [100, 300, 400, 500, 700, 900],
          styles: ['normal', 'italic']
        },
        {
          name: 'Roboto Mono',
          weights: [400, 700]
        }
      ]
    }
  });
}
