<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import type { RouteKey } from '@elegant-router/types';
import { useAppStore } from '@/store/modules/app';
import { useRouteStore } from '@/store/modules/route';
import { useRouterPush } from '@/hooks/common/router';
import { useMenu } from '../context';
import MenuList from '../components/menu-list.vue';

defineOptions({
  name: 'VerticalMenu'
});

const route = useRoute();
const appStore = useAppStore();
const routeStore = useRouteStore();
const { routerPushByKeyWithMetaQuery } = useRouterPush();
const { selectedKey } = useMenu();

/** 展开态下保持展开的菜单 key */
const openedKeys = ref<string[]>([]);

watch(
  [() => route.name, () => appStore.siderCollapse],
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
  <VList v-model:opened="openedKeys" :selected="selectedKey" nav density="compact">
    <MenuList :menus="routeStore.menus" :selected="selectedKey" @select="handleSelect" />
  </VList>
</template>
