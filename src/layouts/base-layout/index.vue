<script setup lang="ts">
import { computed } from 'vue';
import { useAppStore } from '@/store/modules/app';
import { useThemeStore } from '@/store/modules/theme';
import GlobalHeader from '../modules/global-header/index.vue';
import GlobalMenu from '../modules/global-menu/index.vue';
import GlobalSider from '../modules/global-sider/index.vue';
import GlobalTab from '../modules/global-tab/index.vue';
import GlobalContent from '../modules/global-content/index.vue';
import GlobalFooter from '../modules/global-footer/index.vue';
import ThemeDrawer from '../modules/theme-drawer/index.vue';

defineOptions({
  name: 'BaseLayout'
});

const appStore = useAppStore();
const themeStore = useThemeStore();

const isVertical = computed(() => themeStore.layout.mode === 'vertical');

/** 移动端抽屉的开合与桌面端折叠是两个语义，这里做一层映射 */
const drawerOpen = computed({
  get: () => (appStore.isMobile ? !appStore.siderCollapse : true),
  set: (open: boolean) => {
    if (appStore.isMobile) appStore.setSiderCollapse(!open);
  }
});

const headerProps = computed<App.Global.HeaderProps>(() => {
  if (isVertical.value) {
    return { showLogo: false, showMenu: false, showMenuToggler: true };
  }

  return { showLogo: true, showMenu: true, showMenuToggler: false };
});
</script>

<template>
  <VNavigationDrawer
    v-if="isVertical"
    v-model="drawerOpen"
    :rail="!appStore.isMobile && appStore.siderCollapse"
    :temporary="appStore.isMobile"
    :width="themeStore.sider.width"
    :rail-width="themeStore.sider.collapsedWidth"
    class="shadow-sider"
  >
    <GlobalSider />
  </VNavigationDrawer>

  <VAppBar :height="themeStore.header.height" flat>
    <GlobalHeader v-bind="headerProps" />
  </VAppBar>

  <GlobalMenu />

  <VMain class="d-flex flex-column bg-layout">
    <GlobalTab v-if="themeStore.tab.visible" class="sticky top-0 z-10" />
    <GlobalContent class="flex-grow-1" />
  </VMain>

  <VFooter
    v-if="themeStore.footer.visible"
    :app="themeStore.footer.fixed"
    :height="themeStore.footer.height"
    class="px-0"
  >
    <GlobalFooter />
  </VFooter>

  <ThemeDrawer />
</template>

<style scoped></style>
