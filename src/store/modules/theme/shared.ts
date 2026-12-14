import { defu } from 'defu';
import { localStg } from '@/utils/storage';
import { overrideThemeSettings, themeSettings } from '@/theme/settings';

/** Init theme settings */
function initThemeSettings() {
  if (!import.meta.env.PROD) return themeSettings;

  // 兼容旧版分开保存的主色与语义色，忽略已移除的色板和 token。
  const saved = localStg.get('themeSettings') as
    | (Partial<App.Theme.ThemeSetting> & {
        themeColor?: string;
        otherColor?: Partial<App.Theme.ThemeColor>;
      })
    | null;
  const localSettings: Partial<App.Theme.ThemeSetting> = Object.fromEntries(
    Object.entries(saved ?? {}).filter(([key]) => Object.hasOwn(themeSettings, key))
  );
  if (saved?.themeColor && !saved.colors) {
    localSettings.colors = { ...themeSettings.colors, ...saved.otherColor, primary: saved.themeColor };
  }

  let settings = defu(localSettings, themeSettings);

  const isOverride = localStg.get('overrideThemeFlag') === BUILD_TIME;

  if (!isOverride) {
    settings = defu(overrideThemeSettings, settings);

    localStg.set('overrideThemeFlag', BUILD_TIME);
  }

  return settings;
}

// 启动时只读取一次版本覆盖配置，Vuetify 与 Pinia 使用相同的初始偏好。
export const initialThemeSettings = initThemeSettings();

export function getThemeColors({ colors, isInfoFollowPrimary }: App.Theme.ThemeSetting) {
  return { ...colors, info: isInfoFollowPrimary ? colors.primary : colors.info };
}
