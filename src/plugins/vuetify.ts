import '@mdi/font/css/materialdesignicons.css';
import 'vuetify/styles';
import { createVuetify } from 'vuetify';
import { en, zhHans } from 'vuetify/locale';
import { aliases as mdiAliases, mdi } from 'vuetify/iconsets/mdi';
import { createThemes } from '@/theme/vuetify';
import { getThemeColors, initialThemeSettings } from '@/store/modules/theme/shared';
import { forVuetify } from '@/theme/breakpoints';

const formFieldDefaults = {
  hideDetails: 'auto',
  density: 'compact',
  variant: 'outlined',
  color: 'primary'
} as const;

const formSelectionDefaults = {
  hideDetails: 'auto',
  density: 'compact',
  color: 'primary'
} as const;

export const vuetify = createVuetify({
  theme: {
    utilities: false, // 颜色工具类由 UnoCSS 生成
    defaultTheme: initialThemeSettings.themeScheme,
    variations: { colors: ['primary'], lighten: 3, darken: 2 },
    themes: createThemes(getThemeColors(initialThemeSettings))
  },
  display: {
    mobileBreakpoint: 'md',
    thresholds: forVuetify
  },
  icons: {
    defaultSet: 'mdi',
    sets: { mdi },
    aliases: mdiAliases
  },
  locale: {
    locale: 'zh-CN',
    fallback: 'en-US',
    messages: { 'zh-CN': zhHans, 'en-US': en }
  },
  defaults: {
    VRow: { density: 'comfortable' },
    VColorInput: formFieldDefaults,
    VTextField: formFieldDefaults,
    VTextarea: formFieldDefaults,
    VNumberInput: formFieldDefaults,
    VSelect: formFieldDefaults,
    VAutocomplete: formFieldDefaults,
    VCombobox: formFieldDefaults,
    VFileInput: formFieldDefaults,
    VSwitch: formSelectionDefaults,
    VCheckbox: formSelectionDefaults,
    VRadioGroup: formSelectionDefaults
  }
});
