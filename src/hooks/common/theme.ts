import { computed, toRef, watch } from 'vue';
import { useFavicon } from '@vueuse/core';
import { useTheme } from 'vuetify';
import { useThemeStore } from '@/store/modules/theme';

const supportsThemeTransition = CSS.supports('selector(:active-view-transition-type(vuetify-theme))');

/** 根组件注册一次。偏好单向驱动 Vuetify，系统明暗变化由 Vuetify 处理。 */
export function useThemeSync() {
  const store = useThemeStore();
  const theme = useTheme();

  useFavicon(() => store.logoUrl);

  watch(
    () => store.themeScheme,
    scheme => {
      // 首屏由 defaultTheme 初始化。仅用户切换时启用 Vuetify 原生圆形过渡。
      return theme.change(scheme, supportsThemeTransition && { duration: '420ms' });
    }
  );

  watch(
    () => store.themeColors,
    colors => {
      for (const name of ['light', 'dark']) {
        Object.assign(theme.themes.value[name].colors, colors);
      }
    }
  );

  watch(
    [() => store.grayscale, () => store.colourWeakness],
    ([gray, weak]) => {
      document.documentElement.style.filter = [gray && 'grayscale(100%)', weak && 'invert(80%)']
        .filter(Boolean)
        .join(' ');
    },
    { immediate: true }
  );
}

/** themeScheme 是用户偏好，isDark 是 Vuetify 解析后的实际模式。 */
export function useAppTheme() {
  const store = useThemeStore();
  const theme = useTheme();
  const isDark = computed(() => theme.global.current.value.dark);
  const themeScheme = toRef(() => store.themeScheme);

  function setTransitionOrigin(event: MouseEvent) {
    if (supportsThemeTransition && event.currentTarget instanceof Element) {
      theme.setTransitionOrigin(event.currentTarget);
    }
  }

  function setTheme(scheme: UnionKey.ThemeScheme, event?: MouseEvent) {
    if (scheme === themeScheme.value) return;
    if (event) setTransitionOrigin(event);
    store.themeScheme = scheme;
  }

  function toggleTheme(event?: MouseEvent) {
    const next = { light: 'dark', dark: 'system', system: 'light' } as const;
    setTheme(next[themeScheme.value], event);
  }

  return {
    isDark,
    themeScheme,
    toggleTheme,
    setTheme,
    setTransitionOrigin
  };
}
