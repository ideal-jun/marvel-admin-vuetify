import type { ThemeDefinition } from 'vuetify';
import { themeSettings } from './settings';

/** Vuetify 主题名：明暗各一个，与 ThemeSetting.themeScheme 解耦（见 design.md D2、D3） */
export const VUETIFY_THEME_NAMES = {
  light: 'soybean-light',
  dark: 'soybean-dark'
} as const;

type TokenColor = Partial<App.Theme.ThemeSetting['tokens']['light']['colors']>;

/**
 * 支持 `rounded` 属性的组件
 *
 * 用清单而不是 `global`：不支持该属性的组件会把 `rounded` 落到 DOM 上变成无效属性，
 * 反而污染标记。新增组件时按需追加即可。
 */
const ROUNDABLE_COMPONENTS = [
  'VAlert',
  'VAppBar',
  'VAutocomplete',
  'VAvatar',
  'VBadge',
  'VBottomSheet',
  'VBtn',
  'VCard',
  'VChip',
  'VCombobox',
  'VDialog',
  'VExpansionPanel',
  'VField',
  'VFileInput',
  'VFooter',
  'VInput',
  'VList',
  'VListItem',
  'VMenu',
  'VNavigationDrawer',
  'VNumberInput',
  'VSelect',
  'VSheet',
  'VSnackbar',
  'VTextField',
  'VTextarea',
  'VToolbar'
] as const;

/**
 * 由 themeRadius 生成组件圆角 defaults（design.md D9）
 *
 * 数值会被组件转成内联 `border-radius: <n>px`，因此 0-16 的任意整数都如实生效。
 */
export function createRoundedDefaults(radius: number) {
  const defaults: Record<string, { rounded: number }> = {};

  ROUNDABLE_COMPONENTS.forEach(name => {
    defaults[name] = { rounded: radius };
  });

  return defaults;
}

/**
 * 把 token 色值转成 hex
 *
 * Vuetify 会把主题色写进 `--v-theme-*` 并以 `rgb(var(--v-theme-x))` 使用，
 * 因此必须给它可解析的色值，不能直接塞 `rgb(...)`。
 */
function toHex(color: string | undefined, fallback: string) {
  const value = color ?? fallback;
  const match = value.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i);

  if (!match) return value;

  const channels = [Number(match[1]), Number(match[2]), Number(match[3])];

  return `#${channels.map(channel => channel.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * 由 ThemeSetting 派生 Vuetify 主题
 *
 * 只做「投影」：色板仍以 ThemeSetting 为唯一真源（design.md D2），
 * 缺失的 token 回落到 src/theme/settings.ts 的默认值。
 */
export function getVuetifyTheme(colors: App.Theme.ThemeColor, settings: App.Theme.ThemeSetting) {
  const defaultLight = themeSettings.tokens.light;
  const defaultDark = themeSettings.tokens.dark;

  function createRoleColors(tokenColors: TokenColor, fallbackColors: TokenColor) {
    const color = (key: keyof TokenColor) => toHex(tokenColors[key], fallbackColors[key] as string);

    return {
      primary: colors.primary,
      info: colors.info,
      success: colors.success,
      warning: colors.warning,
      error: colors.error,
      background: color('layout'),
      surface: color('container'),
      'on-background': color('base-text'),
      'on-surface': color('base-text')
    };
  }

  const lightColors: TokenColor = { ...defaultLight.colors, ...settings.tokens.light?.colors };
  const darkColors: TokenColor = {
    ...defaultLight.colors,
    ...defaultDark?.colors,
    ...settings.tokens.dark?.colors
  };

  return {
    [VUETIFY_THEME_NAMES.light]: {
      dark: false,
      colors: createRoleColors(lightColors, defaultLight.colors)
    },
    [VUETIFY_THEME_NAMES.dark]: {
      dark: true,
      colors: createRoleColors(darkColors, defaultLight.colors)
    }
  } satisfies Record<string, ThemeDefinition>;
}
