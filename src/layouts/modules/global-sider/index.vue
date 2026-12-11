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
  <DarkModeContainer class="size-full flex-col-stretch shadow-sider" :inverted="darkMenu">
    <GlobalLogo :show-title="!appStore.siderCollapse" :style="{ height: `${themeStore.header.height}px` }" />
    <div class="flex-1-hidden">
      <VerticalMenu />
    </div>
  </DarkModeContainer>
</template>

<style scoped></style>
