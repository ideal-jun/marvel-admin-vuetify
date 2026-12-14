<script setup lang="ts">
import { useAppStore } from '@/store/modules/app';
import { useThemeStore } from '@/store/modules/theme';
import GlobalLogo from '../global-logo/index.vue';
import VerticalMenu from '../global-menu/modules/vertical-menu.vue';

defineOptions({
  name: 'GlobalSider'
});

const appStore = useAppStore();
const themeStore = useThemeStore();
</script>

<template>
  <div class="size-full flex-col-stretch">
    <GlobalLogo :show-title="!appStore.siderCollapse" :style="{ height: `${themeStore.header.height}px` }" />
    <div class="flex-1-hidden">
      <VerticalMenu />
    </div>
  </div>
</template>
