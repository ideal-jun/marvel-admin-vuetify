import '@mdi/font/css/materialdesignicons.css';
import 'vuetify/styles';
import { createVuetify } from 'vuetify';
import { en, zhHans } from 'vuetify/locale';
import { aliases as mdiAliases, mdi } from 'vuetify/iconsets/mdi';
import { getVuetifyTheme, VUETIFY_THEME_NAMES } from '@/theme/vuetify';
import { themeSettings } from '@/theme/settings';
import { forVuetify } from '@/theme/breakpoints';

const formFieldDefaults = {
  density: 'compact',
  variant: 'outlined',
  color: 'primary'
} as const;

const formSelectionDefaults = {
  density: 'compact',
  color: 'primary'
} as const;

/** 初始主题色：取 ThemeSetting 的默认值，运行期由 theme store 覆盖 */
const initialColors: App.Theme.ThemeColor = {
  primary: themeSettings.themeColor,
  ...themeSettings.otherColor,
  info: themeSettings.isInfoFollowPrimary ? themeSettings.themeColor : themeSettings.otherColor.info
};

export const vuetify = createVuetify({
  theme: {
    defaultTheme: VUETIFY_THEME_NAMES.light,
    themes: getVuetifyTheme(initialColors, themeSettings)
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
