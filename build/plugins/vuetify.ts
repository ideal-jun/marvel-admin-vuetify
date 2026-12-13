import type { PluginOption } from 'vite';
import vuetify from 'vite-plugin-vuetify';
import Fonts from 'unplugin-fonts/vite';

export function setupVuetify(): PluginOption[] {
  return [
    vuetify({
      autoImport: true,
      styles: {
        configFile: 'src/styles/settings.scss'
      }
    }),
    Fonts({
      fontsource: {
        families: [
          {
            name: 'Roboto Mono',
            weights: [400, 700]
          },
          {
            name: 'Roboto',
            weights: [100, 300, 400, 500, 700, 900],
            styles: ['normal', 'italic']
          }
        ]
      }
    })
  ];
}
