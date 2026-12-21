<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue';
import { useThemeSync } from './hooks/common/theme';
import { createRoundedDefaults } from './theme/vuetify';
import AppProvider from './components/common/app-provider.vue';
import FeedbackHost from './components/common/feedback-host.vue';
import AppWatermark from './components/common/app-watermark.vue';
import { useThemeStore } from '@/store/modules/theme';

defineOptions({
  name: 'App'
});

const Login = defineAsyncComponent(() => import('./views/_builtin/login/index.vue'));
const themeStore = useThemeStore();

useThemeSync();

/** 组件圆角由 themeRadius 派生（design.md D9） */
const roundedDefaults = computed(() => createRoundedDefaults(themeStore.themeRadius));
</script>

<template>
  <VDefaultsProvider :defaults="roundedDefaults">
    <VApp :style="{ '--theme-radius': `${themeStore.themeRadius}px` }">
      <AppProvider>
        <FeedbackHost />
        <RouterView v-if="$route.matched.length" />
        <Login v-else />
        <AppWatermark v-if="themeStore.watermark.visible" />
      </AppProvider>
    </VApp>
  </VDefaultsProvider>
</template>

<style scoped></style>
