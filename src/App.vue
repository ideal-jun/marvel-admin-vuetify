<script setup lang="ts">
import { computed } from 'vue';
import { createRoundedDefaults } from './theme/vuetify';
import AppProvider from './components/common/app-provider.vue';
import FeedbackHost from './components/common/feedback-host.vue';
import AppWatermark from './components/common/app-watermark.vue';
import { useAppStore } from './store/modules/app';
import { useThemeStore } from './store/modules/theme';

defineOptions({
  name: 'App'
});

const appStore = useAppStore();
const themeStore = useThemeStore();

/** 组件圆角由 themeRadius 派生（design.md D9） */
const roundedDefaults = computed(() => createRoundedDefaults(themeStore.themeRadius));
</script>

<template>
  <VApp class="h-full">
    <VLocaleProvider :locale="appStore.locale">
      <VDefaultsProvider :defaults="roundedDefaults">
        <AppProvider>
          <FeedbackHost />
          <RouterView class="bg-layout" />
          <AppWatermark v-if="themeStore.watermark.visible" />
        </AppProvider>
      </VDefaultsProvider>
    </VLocaleProvider>
  </VApp>
</template>

<style scoped></style>
