<script setup lang="ts">
import { computed } from 'vue';
import type { Component } from 'vue';
import { useThemeStore } from '@/store/modules/theme';
import VerticalMenu from './modules/vertical-menu.vue';
import HorizontalMenu from './modules/horizontal-menu.vue';

defineOptions({
  name: 'GlobalMenu'
});

const themeStore = useThemeStore();

const activeMenu = computed(() => {
  const menuMap: Record<UnionKey.ThemeLayoutMode, Component> = {
    vertical: VerticalMenu,
    horizontal: HorizontalMenu
  };

  return menuMap[themeStore.layout.mode];
});
</script>

<template>
  <component :is="activeMenu" />
</template>

<style scoped></style>
