import '@mdi/font/css/materialdesignicons.css';
import 'vuetify/styles';
import { createVuetify } from 'vuetify';
import { useI18n } from 'vue-i18n';
import { createVueI18nAdapter } from 'vuetify/locale/adapters/vue-i18n';
import { i18n } from '@/locales';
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
    adapter: createVueI18nAdapter({ i18n, useI18n })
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
