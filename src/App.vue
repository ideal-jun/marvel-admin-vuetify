<script setup lang="ts">
import { computed } from 'vue';
import { NConfigProvider, darkTheme } from 'naive-ui';
import type { WatermarkProps } from 'naive-ui';
import { createRoundedDefaults } from './theme/vuetify';
import FeedbackHost from './components/common/feedback-host.vue';
import { useAppStore } from './store/modules/app';
import { useThemeStore } from './store/modules/theme';
import { naiveDateLocales, naiveLocales } from './locales/naive';

defineOptions({
  name: 'App'
});

const appStore = useAppStore();
const themeStore = useThemeStore();

const naiveDarkTheme = computed(() => (themeStore.darkMode ? darkTheme : undefined));

/** 组件圆角由 themeRadius 派生（design.md D9） */
const roundedDefaults = computed(() => createRoundedDefaults(themeStore.themeRadius));

const naiveLocale = computed(() => {
  return naiveLocales[appStore.locale];
});

const naiveDateLocale = computed(() => {
  return naiveDateLocales[appStore.locale];
});

const watermarkProps = computed<WatermarkProps>(() => {
  return {
    content: themeStore.watermarkContent,
    cross: true,
    fullscreen: true,
    fontSize: 16,
    lineHeight: 16,
    width: 384,
    height: 384,
    xOffset: 12,
    yOffset: 60,
    rotate: -15,
    zIndex: 9999
  };
});
</script>

<template>
  <VApp class="h-full">
    <VLocaleProvider :locale="appStore.locale">
      <VDefaultsProvider :defaults="roundedDefaults">
        <NConfigProvider
          :theme="naiveDarkTheme"
          :theme-overrides="themeStore.naiveTheme"
          :locale="naiveLocale"
          :date-locale="naiveDateLocale"
          class="h-full"
        >
          <AppProvider>
            <FeedbackHost />
            <RouterView class="bg-layout" />
            <NWatermark v-if="themeStore.watermark.visible" v-bind="watermarkProps" />
          </AppProvider>
        </NConfigProvider>
      </VDefaultsProvider>
    </VLocaleProvider>
  </VApp>
</template>

<style scoped></style>
