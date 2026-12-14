import type { ThemeDefinition } from 'vuetify';

/**
 * 支持 `rounded` 属性的组件
 *
 * 用清单而不是 `global`：不支持该属性的组件会把 `rounded` 落到 DOM 上变成无效属性，
 * 反而污染标记。新增组件时按需追加即可。
 */
const ROUNDABLE_COMPONENTS = [
  'VAlert',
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
  'VNumberInput',
  'VSelect',
  'VSheet',
  'VSnackbar',
  'VTextField',
  'VTextarea'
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

  // VCommandPalette 内部的 VDialog 会重置默认值，圆角需配置到对话框内的实际组件。
  return {
    ...defaults,
    VCommandPalette: {
      VDialog: {
        VSheet: defaults.VSheet,
        VTextField: defaults.VTextField,
        VList: defaults.VList
      }
    }
  };
}

export function createThemes(colors: App.Theme.ThemeColor) {
  return {
    light: {
      dark: false,
      colors: {
        ...colors,
        background: '#f7fafc',
        surface: '#ffffff',
        'on-background': '#1f1f1f',
        'on-surface': '#1f1f1f'
      },
      variables: {
        'high-emphasis-opacity': 0.82
      }
    },
    dark: {
      dark: true,
      colors: {
        ...colors,
        background: '#121212',
        surface: '#1c1c1c',
        'on-background': '#e0e0e0',
        'on-surface': '#e0e0e0'
      },
      variables: {
        'high-emphasis-opacity': 0.82
      }
    }
  } satisfies Record<string, ThemeDefinition>;
}
