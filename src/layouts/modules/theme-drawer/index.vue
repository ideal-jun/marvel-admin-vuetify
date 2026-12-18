<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from 'vue';
import { useAppStore } from '@/store/modules/app';
import { $t } from '@/locales';

const AppearanceSettings = defineAsyncComponent(() => import('./modules/appearance/index.vue'));
const LayoutSettings = defineAsyncComponent(() => import('./modules/layout/index.vue'));
const GeneralSettings = defineAsyncComponent(() => import('./modules/general/index.vue'));
const ConfigOperation = defineAsyncComponent(() => import('./modules/config-operation.vue'));
const PresetSettings = defineAsyncComponent(() => import('./modules/preset/index.vue'));

defineOptions({
  name: 'ThemeDrawer'
});

const appStore = useAppStore();
const activeTab = ref('appearance');
// 首次打开后保留设置组件及其编辑状态，抽屉本身始终挂载以保留进出动画。
const initialized = computed<boolean>(previous => previous || appStore.themeDrawerVisible);

const drawerWidth = computed(() => (appStore.isMobile ? '90vw' : 400));
</script>

<template>
  <VNavigationDrawer v-model="appStore.themeDrawerVisible" temporary location="right" :width="drawerWidth" order="-1">
    <template #prepend>
      <div class="flex-y-center justify-between px-4 py-3">
        <h3 class="m-0 text-title-medium">{{ $t('theme.themeDrawerTitle') }}</h3>
        <ButtonIcon icon="mdi-close" @click="appStore.themeDrawerVisible = false" />
      </div>

      <VTabs v-model="activeTab" inset density="compact" grow :show-arrows="false" class="drawer-tabs mx-4 shadow-none">
        <VTab value="appearance" min-width="30">{{ $t('theme.tabs.appearance') }}</VTab>
        <VTab value="layout" min-width="30">{{ $t('theme.tabs.layout') }}</VTab>
        <VTab value="general" min-width="30">{{ $t('theme.tabs.general') }}</VTab>
        <VTab value="preset" min-width="30">{{ $t('theme.tabs.preset') }}</VTab>
      </VTabs>
    </template>

    <VWindow v-if="initialized" v-model="activeTab" :transition-duration="200" class="px-4">
      <VWindowItem value="appearance">
        <AppearanceSettings />
      </VWindowItem>
      <VWindowItem value="layout">
        <LayoutSettings />
      </VWindowItem>
      <VWindowItem value="general">
        <GeneralSettings />
      </VWindowItem>
      <VWindowItem value="preset">
        <PresetSettings />
      </VWindowItem>
    </VWindow>

    <template #append>
      <VDivider />
      <div class="p-4">
        <ConfigOperation v-if="initialized" />
      </div>
    </template>
  </VNavigationDrawer>
</template>

<style scoped>
/* inset 分段控件均分四份：VTab 默认 min-width: 90px 会在 400px 抽屉里撑出滚动箭头 */
.drawer-tabs :deep(.v-tab) {
  min-width: 0;
  padding-inline: 4px;
  font-size: 14px;
}
</style>
