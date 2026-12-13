<script setup lang="ts">
import { computed, ref } from 'vue';
import { useAppStore } from '@/store/modules/app';
import { $t } from '@/locales';
import AppearanceSettings from './modules/appearance/index.vue';
import LayoutSettings from './modules/layout/index.vue';
import GeneralSettings from './modules/general/index.vue';
import ConfigOperation from './modules/config-operation.vue';
import PresetSettings from './modules/preset/index.vue';

defineOptions({
  name: 'ThemeDrawer'
});

const appStore = useAppStore();
const activeTab = ref('appearance');

const drawerWidth = computed(() => (appStore.isMobile ? '90vw' : 400));
</script>

<template>
  <VNavigationDrawer
    v-model="appStore.themeDrawerVisible"
    temporary
    location="right"
    :width="drawerWidth"
    class="flex-col-stretch"
  >
    <div class="flex-y-center justify-between px-4 py-3">
      <h3 class="text-16px font-medium">{{ $t('theme.themeDrawerTitle') }}</h3>
      <ButtonIcon icon="mdi-close" @click="appStore.themeDrawerVisible = false" />
    </div>

    <VTabs v-model="activeTab" inset density="compact" grow show-arrows="false" class="drawer-tabs px-2 py-1">
      <VTab value="appearance">{{ $t('theme.tabs.appearance') }}</VTab>
      <VTab value="layout">{{ $t('theme.tabs.layout') }}</VTab>
      <VTab value="general">{{ $t('theme.tabs.general') }}</VTab>
      <VTab value="preset">{{ $t('theme.tabs.preset') }}</VTab>
    </VTabs>
    <VDivider />

    <div class="flex-1 overflow-y-auto p-4">
      <div class="min-h-400px">
        <KeepAlive>
          <AppearanceSettings v-if="activeTab === 'appearance'" />
          <LayoutSettings v-else-if="activeTab === 'layout'" />
          <GeneralSettings v-else-if="activeTab === 'general'" />
          <PresetSettings v-else-if="activeTab === 'preset'" />
        </KeepAlive>
      </div>
    </div>

    <VDivider />
    <div class="p-4">
      <ConfigOperation />
    </div>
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
