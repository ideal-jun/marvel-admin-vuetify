// Vuetify 全局样式（reset / utilities / layers）。必须显式引入：
// vite-plugin-vuetify 只有在解析到 `vuetify/styles` 时才会把它重定向到 SASS，
// 并把 `styles.configFile` 指定的 settings.scss 注入进去（见 plugin README / 官网安装文档）。
import 'vuetify/styles';
// MDI 字体：Vuetify 官方的默认图标方案（不依赖 iconify）
import '@mdi/font/css/materialdesignicons.css';
import { createVuetify } from 'vuetify';
import { en, zhHans } from 'vuetify/locale';
import { aliases as mdiAliases, mdi } from 'vuetify/iconsets/mdi';
import { getVuetifyTheme, VUETIFY_THEME_NAMES } from '@/theme/vuetify';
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
