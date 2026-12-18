import { computed, ref, toRefs, watch } from 'vue';
import type { Ref } from 'vue';
import { useDateFormat, useNow } from '@vueuse/core';
import { defineStore } from 'pinia';
import { getLogoUrl } from '@/theme/logo';
import { localStg } from '@/utils/storage';
import { SetupStoreId } from '@/enum';
import { useAuthStore } from '../auth';
import { getThemeColors, initialThemeSettings } from './shared';

/** Theme store */
export const useThemeStore = defineStore(SetupStoreId.Theme, () => {
  /** Theme settings */
  const settings: Ref<App.Theme.ThemeSetting> = ref(structuredClone(initialThemeSettings));

  /** Watermark time instance with controls */
  const { now: watermarkTime, pause: pauseWatermarkTime, resume: resumeWatermarkTime } = useNow({ controls: true });

  const themeColors = computed(() => getThemeColors(settings.value));

  const logoUrl = computed(() => getLogoUrl(themeColors.value.primary));

  /**
   * Settings json
   *
   * It is for copy settings
   */
  const settingsJson = computed(() => JSON.stringify(settings.value));

  /** Watermark time date formatter */
  const formattedWatermarkTime = computed(() => {
    const { watermark } = settings.value;
    const date = useDateFormat(watermarkTime, watermark.timeFormat);
    return date.value;
  });

  /** Watermark content */
  const watermarkContent = computed(() => {
    const { watermark } = settings.value;

    // 按需读取用户名，避免冷启动时主题、认证和标签三个 store 循环初始化。
    if (watermark.enableUserName) {
      const { userName } = useAuthStore().userInfo;
      if (userName) return userName;
    }

    if (watermark.enableTime) {
      return formattedWatermarkTime.value;
    }

    return watermark.text;
  });

  function applySettings(value: App.Theme.ThemeSetting) {
    Object.assign(settings.value, structuredClone(value));
  }

  /**
   * Set theme layout
   *
   * @param mode Theme layout mode
   */
  function setThemeLayout(mode: UnionKey.ThemeLayoutMode) {
    settings.value.layout.mode = mode;
  }

  /**
   * Set watermark enable user name
   *
   * @param enable Whether to enable user name watermark
   */
  function setWatermarkEnableUserName(enable: boolean) {
    settings.value.watermark.enableUserName = enable;

    if (enable) {
      settings.value.watermark.enableTime = false;
    }
  }

  /**
   * Set watermark enable time
   *
   * @param enable Whether to enable time watermark
   */
  function setWatermarkEnableTime(enable: boolean) {
    settings.value.watermark.enableTime = enable;

    if (enable) {
      settings.value.watermark.enableUserName = false;
    }
  }

  /** Only run timer when watermark is visible and time display is enabled */
  function updateWatermarkTimer() {
    const { watermark } = settings.value;
    const shouldRunTimer = watermark.visible && watermark.enableTime;

    if (shouldRunTimer) {
      resumeWatermarkTime();
    } else {
      pauseWatermarkTime();
    }
  }

  // 保留开发环境直接读取配置文件的行为。
  if (import.meta.env.PROD) {
    watch(settings, value => localStg.set('themeSettings', value), { deep: true, immediate: true });
  }

  watch(() => settings.value.watermark.visible && settings.value.watermark.enableTime, updateWatermarkTimer, {
    immediate: true
  });

  return {
    ...toRefs(settings.value),
    settings,
    themeColors,
    logoUrl,
    settingsJson,
    watermarkContent,
    applySettings,
    setThemeLayout,
    setWatermarkEnableUserName,
    setWatermarkEnableTime
  };
});
