import { createVuetify } from 'vuetify';
import { getVuetifyTheme, VUETIFY_THEME_NAMES } from '@/theme/vuetify';
import { iconAliases, iconifyIconSet } from '@/theme/vuetify-icons';
import { themeSettings } from '@/theme/settings';

/**
 * 表单类控件统一外观（design.md D10）
 *
 * - 密度：compact
 * - 变体：outlined（仅支持该属性的组件）
 *
 * 圆角由 App 根的 defaults provider 下发（design.md D9），不在此处写死。
 */
const formFieldDefaults = {
  density: 'compact',
  variant: 'outlined'
} as const;

const formSelectionDefaults = {
  density: 'compact'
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
  icons: {
    defaultSet: 'iconify',
    sets: { iconify: iconifyIconSet },
    aliases: iconAliases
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
