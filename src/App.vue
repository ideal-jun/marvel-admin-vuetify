<script setup lang="ts">
import { computed } from 'vue';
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

/** 组件圆角由 themeRadius 派生（design.md D9） */
const roundedDefaults = computed(() => createRoundedDefaults(themeStore.themeRadius));
</script>

<template>
  <!--
    VLocaleProvider / VDefaultsProvider 必须在 VApp 外层：
    VApp 内部是一个 flex column 的 .v-application__wrap，VMain 需要作为它的直接 flex 子项
    才能用 flex-grow 撑满剩余高度（VMain 默认 flex-basis: auto，放在普通 div 里会按内容撑高）。
  -->
  <VLocaleProvider :locale="appStore.locale">
    <VDefaultsProvider :defaults="roundedDefaults">
      <VApp>
        <AppProvider>
          <FeedbackHost />
          <RouterView class="bg-layout" />
          <AppWatermark v-if="themeStore.watermark.visible" />
        </AppProvider>
      </VApp>
    </VDefaultsProvider>
  </VLocaleProvider>
</template>

<style scoped></style>
