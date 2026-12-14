<script setup lang="ts">
import { useAppStore } from '@/store/modules/app';
import { useThemeStore } from '@/store/modules/theme';
import GlobalLogo from '../global-logo/index.vue';
import VerticalMenu from '../global-menu/modules/vertical-menu.vue';
import { computed } from 'vue';

defineOptions({
  name: 'GlobalSider'
});

const appStore = useAppStore();
const themeStore = useThemeStore();

const isVertical = computed(() => themeStore.layout.mode === 'vertical');

const drawerOpen = computed({
  get: () => {
    if (!isVertical.value || appStore.fullContent) return false;

    return appStore.isMobile ? !appStore.siderCollapse : true;
  },
  set: (open: boolean) => {
    if (appStore.isMobile) appStore.setSiderCollapse(!open);
  }
});
</script>

<template>
  <VNavigationDrawer
    v-model="drawerOpen"
    :theme="themeStore.sider.inverted ? 'dark' : undefined"
    :rail="!appStore.isMobile && appStore.siderCollapse"
    expand-on-hover
    :temporary="appStore.isMobile"
    :width="themeStore.sider.width"
    :rail-width="themeStore.sider.collapsedWidth"
  >
    <template #prepend>
      <GlobalLogo :show-title="!appStore.siderCollapse" :style="{ height: `${themeStore.header.height}px` }" />
      <VDivider />
    </template>
    <VerticalMenu />
  </VNavigationDrawer>
</template>
