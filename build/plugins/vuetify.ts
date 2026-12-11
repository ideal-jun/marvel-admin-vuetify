import type { PluginOption } from 'vite';
import vuetify from 'vite-plugin-vuetify';

export function setupVuetify(): PluginOption {
  return vuetify({
    autoImport: true,
    styles: {
      configFile: 'src/styles/settings.scss'
    }
  });
}
