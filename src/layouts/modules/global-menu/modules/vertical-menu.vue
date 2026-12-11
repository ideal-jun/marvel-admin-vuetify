<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import type { RouteKey } from '@elegant-router/types';
import { SimpleScrollbar } from '@sa/materials';
import { useAppStore } from '@/store/modules/app';
import { useThemeStore } from '@/store/modules/theme';
import { useRouteStore } from '@/store/modules/route';
import { useRouterPush } from '@/hooks/common/router';
import { useMenu } from '../context';
import MenuList from '../components/menu-list.vue';

defineOptions({
  name: 'VerticalMenu'
});

const route = useRoute();
const appStore = useAppStore();
const themeStore = useThemeStore();
const routeStore = useRouteStore();
const { routerPushByKeyWithMetaQuery } = useRouterPush();
const { selectedKey } = useMenu();

/** 展开态下保持展开的菜单 key */
const openedKeys = ref<string[]>([]);

const inverted = computed(() => !themeStore.darkMode && themeStore.sider.inverted);

/** 菜单直接渲染在 GlobalSider 内部，不再用 Teleport 跨组件搬运 */

watch(
  () => route.name,
  () => {
    if (appStore.siderCollapse || !selectedKey.value) {
      openedKeys.value = [];
      return;
    }

    openedKeys.value = routeStore.getSelectedMenuKeyPath(selectedKey.value);
  },
  { immediate: true }
);

function handleSelect(routeKey: RouteKey) {
  routerPushByKeyWithMetaQuery(routeKey);
}
</script>

<template>
  <SimpleScrollbar>
    <VList
      v-model:opened="openedKeys"
      :selected="selectedKey"
      nav
      density="compact"
      class="py-1"
      :class="{ 'text-white': inverted }"
    >
      <MenuList :menus="routeStore.menus" :mode="appStore.siderCollapse ? 'flyout' : 'inline'" @select="handleSelect" />
    </VList>
  </SimpleScrollbar>
</template>

<style scoped></style>
