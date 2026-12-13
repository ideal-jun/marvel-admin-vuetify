<script setup lang="ts">
import type { RouteKey } from '@elegant-router/types';

defineOptions({ name: 'MenuList' });

interface Props {
  menus: App.Global.Menu[];
  selected?: string;
}

const props = withDefaults(defineProps<Props>(), {
  selected: ''
});

interface Emits {
  (e: 'select', routeKey: RouteKey): void;
}

const emit = defineEmits<Emits>();

/** 当前路由是否落在该菜单子树内（父级高亮用） */
function hasSelected(menu: App.Global.Menu): boolean {
  if (menu.routeKey === props.selected) return true;

  return (menu.children ?? []).some(hasSelected);
}
</script>

<template>
  <template v-for="menu in menus" :key="menu.key">
    <VListGroup v-if="menu.children?.length" :value="menu.key">
      <template #activator="{ props: activatorProps }">
        <VListItem v-bind="activatorProps" :active="hasSelected(menu)" :title="menu.label" :prepend-icon="menu.icon" />
      </template>

      <MenuList :menus="menu.children" :selected="selected" @select="emit('select', $event)" />
    </VListGroup>

    <VListItem
      v-else
      :value="menu.routeKey"
      :active="menu.routeKey === selected"
      :title="menu.label"
      :prepend-icon="menu.icon"
      @click="emit('select', menu.routeKey)"
    />
  </template>
</template>
