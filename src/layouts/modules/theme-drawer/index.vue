<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue';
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
// 首次打开后保留设置组件及其编辑状态，抽屉本身始终挂载以保留进出动画。
const initialized = computed<boolean>(previous => previous || appStore.themeDrawerVisible);

const drawerWidth = computed(() => (appStore.isMobile ? '90vw' : 400));
const title = useTemplateRef('title');
let opener: HTMLElement | null = null;
watch(
  () => appStore.themeDrawerVisible,
  async open => {
    if (open) {
      opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      await nextTick();
      title.value?.focus({ preventScroll: true });
    } else {
      await nextTick();
      opener?.focus({ preventScroll: true });
      opener = null;
    }
  },
  { immediate: true }
);
</script>

<template>
  <VNavigationDrawer
    v-model="appStore.themeDrawerVisible"
    temporary
    retain-focus
    tag="aside"
    role="dialog"
    aria-modal="true"
    :aria-label="$t('theme.themeDrawerTitle')"
    location="right"
    :width="drawerWidth"
    order="-1"
    @keydown.esc.stop="appStore.closeThemeDrawer"
  >
    <template #prepend>
      <div class="flex-y-center justify-between px-4 py-3">
        <h3 ref="title" tabindex="-1" class="m-0 text-title-medium">{{ $t('theme.themeDrawerTitle') }}</h3>
        <ButtonIcon icon="mdi-close" :aria-label="$t('common.close')" @click="appStore.closeThemeDrawer" />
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
  font-size: var(--app-font-size-body);
}
</style>
