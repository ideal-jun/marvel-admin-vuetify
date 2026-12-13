import { computed, watch } from 'vue';
import { useThemeStore } from '@/store/modules/theme';
import { getVuetifyTheme, VUETIFY_THEME_NAMES } from '@/theme/vuetify';
import { vuetify } from './vuetify';

/**
 * 把 ThemeSetting 投影到 Vuetify 主题
 *
 * store 只维护主题数据，Vuetify 实例的同步集中在这里，避免 store 反向依赖 UI 层。
 */
export function setupVuetifyThemeSync() {
  const themeStore = useThemeStore();

  const themes = computed(() => getVuetifyTheme(themeStore.themeColors, themeStore.settings));

  // 主题定义（颜色 / tokens）变化：合并进现有定义，保留 Vuetify 的 variables 与默认色板
  watch(
    themes,
    value => {
      const store = vuetify.theme.themes.value;

      Object.entries(value).forEach(([name, theme]) => {
        const target = store[name];

        if (!target) return;

        Object.assign(target.colors, theme.colors);
        target.dark = theme.dark;
      });
    },
    { immediate: true }
  );

  // 明暗切换：只负责切换主题名
  watch(
    () => themeStore.darkMode,
    dark => {
      vuetify.theme.change(dark ? VUETIFY_THEME_NAMES.dark : VUETIFY_THEME_NAMES.light);
    },
    { immediate: true }
  );
}
