import type { PluginOption } from 'vite';
import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';
import progress from 'vite-plugin-progress';
import vueRootValidator from 'vite-plugin-vue-transition-root-validator';
import { transformAssetUrls } from 'vite-plugin-vuetify';
import { setupElegantRouter } from './router';
import { setupUnocss } from './unocss';
import { setupUnplugin } from './unplugin';
import { setupVuetify } from './vuetify';
import { setupMdiWoff2Only } from './mdi';
import { setupHtmlPlugin } from './html';
import { setupDevtoolsPlugin } from './devtools';

export function setupVitePlugins(viteEnv: Env.ImportMeta, buildTime: string) {
  const plugins: PluginOption = [
    vue({ template: { transformAssetUrls } }),
    vueJsx(),
    ...setupVuetify(),
    setupMdiWoff2Only(),
    setupDevtoolsPlugin(viteEnv),
    setupElegantRouter(),
    setupUnocss(),
    ...setupUnplugin(viteEnv),
    progress(),
    setupHtmlPlugin(buildTime),
    vueRootValidator()
  ];

  return plugins;
}
