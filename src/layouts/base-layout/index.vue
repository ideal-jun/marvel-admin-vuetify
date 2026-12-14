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

const isVertical = computed(() => themeStore.layout.mode === 'vertical');

const tabExtensionHeight = computed(() => (themeStore.tab.visible ? themeStore.tab.height : 0));

const headerProps = computed<App.Global.HeaderProps>(() => {
  if (isVertical.value) {
    return { showLogo: false, showMenu: false, showMenuToggler: true };
  }

  return { showLogo: true, showMenu: true, showMenuToggler: false };
});
</script>

<template>
  <GlobalSider />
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

  <ThemeDrawer />
</template>

<style scoped></style>
