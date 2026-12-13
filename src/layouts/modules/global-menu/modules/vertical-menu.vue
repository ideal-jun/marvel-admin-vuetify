<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useAppStore } from '@/store/modules/app';
import { useRouteStore } from '@/store/modules/route';
import { useMenu } from '../context';
import MenuList from '../components/menu-list.vue';

defineOptions({
  name: 'VerticalMenu'
});

const route = useRoute();
const appStore = useAppStore();
const routeStore = useRouteStore();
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
</script>

<template>
  <VList v-model:opened="openedKeys" nav density="compact" color="primary" prepend-gap="10" indent="32">
    <MenuList :menus="routeStore.menus" />
  </VList>
</template>
