<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue';
import { useAppStore } from '@/store/modules/app';
import { useThemeStore } from '@/store/modules/theme';
import GlobalHeader from '../modules/global-header/index.vue';
import GlobalSider from '../modules/global-sider/index.vue';
import GlobalTab from '../modules/global-tab/index.vue';
import GlobalContent from '../modules/global-content/index.vue';
import GlobalFooter from '../modules/global-footer/index.vue';

const ThemeDrawer = defineAsyncComponent(() => import('../modules/theme-drawer/index.vue'));

defineOptions({
  name: 'BaseLayout'
});

const appStore = useAppStore();
const themeStore = useThemeStore();

// 首次打开才加载，关闭时保留标签状态和抽屉退场动画。
const hasOpenedThemeDrawer = computed<boolean>(opened => opened || appStore.themeDrawerVisible);

const isVertical = computed(() => themeStore.layout.mode === 'vertical');

/**
 * 页签栏作为 app bar 的 extension 承载
 *
 * Vuetify 的布局系统会把 app bar 的 height + extensionHeight 一起注册进
 * `--v-layout-top`，`v-main` 的 padding 由它自动算出——不需要自己再给 tab 栏设定高度、
 * 也不用 sticky 去抵消 header。
 */
const tabExtensionHeight = computed(() => (themeStore.tab.visible ? themeStore.tab.height : 0));

/** 移动端抽屉的开合与桌面端折叠是两个语义，这里做一层映射 */
const drawerOpen = computed({
  get: () => {
    if (!isVertical.value || appStore.fullContent) return false;

    return appStore.isMobile ? !appStore.siderCollapse : true;
  },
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
  <!-- 布局组件按「先占位者优先」的顺序排列：drawer 先占左侧，app bar 才从它右边开始 -->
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
      <VDivider />
    </template>
    <GlobalSider />
  </VNavigationDrawer>

  <VAppBar
    :height="appStore.fullContent ? 0 : themeStore.header.height"
    :extension-height="tabExtensionHeight"
    elevation="1"
  >
    <GlobalHeader v-if="!appStore.fullContent" v-bind="headerProps" />

    <template v-if="themeStore.tab.visible" #extension>
      <GlobalTab />
    </template>
  </VAppBar>

  <VMain class="flex flex-col min-h-0 grow shrink basis-0">
    <GlobalContent />
  </VMain>

  <VFooter
    v-if="!appStore.fullContent && themeStore.footer.visible"
    :app="themeStore.footer.fixed"
    :height="themeStore.footer.height"
    class="grow-0 px-0"
  >
    <GlobalFooter />
  </VFooter>

  <ThemeDrawer v-if="hasOpenedThemeDrawer" />
</template>

<style scoped></style>
