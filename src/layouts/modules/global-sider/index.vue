<script setup lang="ts">
import { computed } from 'vue';
import { useAppStore } from '@/store/modules/app';
import { useThemeStore } from '@/store/modules/theme';
import GlobalLogo from '../global-logo/index.vue';
import VerticalMenu from '../global-menu/modules/vertical-menu.vue';

defineOptions({
  name: 'GlobalSider'
});

const appStore = useAppStore();
const themeStore = useThemeStore();

const darkMenu = computed(() => !themeStore.darkMode && themeStore.sider.inverted);
</script>

<template>
  <DarkModeContainer
    class="size-full flex-col-stretch shadow-sider"
    :class="{ 'sider-rail': appStore.siderCollapse }"
    :inverted="darkMenu"
  >
    <GlobalLogo :show-title="!appStore.siderCollapse" :style="{ height: `${themeStore.header.height}px` }" />
    <div class="flex-1-hidden">
      <VerticalMenu />
    </div>
  </DarkModeContainer>
</template>

<style scoped>
/* 折叠成 rail 时只保留图标：隐藏文字与展开箭头，图标居中 */
.sider-rail :deep(.v-list-item__content) {
  display: none;
}

.sider-rail :deep(.v-list-group__items),
.sider-rail :deep(.v-list-item__append) {
  display: none;
}

.sider-rail :deep(.v-list-item) {
  justify-content: center;
  padding-inline: 0;
}

.sider-rail :deep(.v-list-item__prepend) {
  margin-inline-end: 0;
}
</style>
