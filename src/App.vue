<script setup lang="ts">
import { computed } from 'vue';
import { useThemeSync } from './hooks/common/theme';
import { createRoundedDefaults } from './theme/vuetify';
import AppProvider from './components/common/app-provider.vue';
import FeedbackHost from './components/common/feedback-host.vue';
import AppWatermark from './components/common/app-watermark.vue';
import { useAppStore } from '@/store/modules/app';
import { useThemeStore } from '@/store/modules/theme';

defineOptions({
  name: 'App'
});

const appStore = useAppStore();
const themeStore = useThemeStore();

useThemeSync();

/** 组件圆角由 themeRadius 派生（design.md D9） */
const roundedDefaults = computed(() => createRoundedDefaults(themeStore.themeRadius));
</script>

<template>
  <VLocaleProvider :locale="appStore.locale">
    <VDefaultsProvider :defaults="roundedDefaults">
      <VApp>
        <AppProvider>
          <FeedbackHost />
          <RouterView />
          <AppWatermark v-if="themeStore.watermark.visible" />
        </AppProvider>
      </VApp>
    </VDefaultsProvider>
  </VLocaleProvider>
</template>

<style scoped></style>
