<script setup lang="ts">
defineOptions({ name: 'MenuList' });

interface Props {
  menus: App.Global.Menu[];
}

defineProps<Props>();
</script>

<template>
  <template v-for="menu in menus" :key="menu.key">
    <VListGroup v-if="menu.children?.length" :value="menu.key">
      <template #activator="{ props: activatorProps }">
        <VListItem v-bind="activatorProps" :title="menu.label" :prepend-icon="menu.icon" />
      </template>

      <MenuList :menus="menu.children" />
    </VListGroup>

    <VListItem v-else :to="{ name: menu.routeKey }" :title="menu.label" :prepend-icon="menu.icon" />
  </template>
</template>
