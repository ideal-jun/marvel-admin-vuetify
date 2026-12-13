<script setup lang="ts">
import { computed } from 'vue';
import { useRouteStore } from '@/store/modules/route';
import { useMenu } from '../context';
import MenuList from '../components/menu-list.vue';

defineOptions({
  name: 'HorizontalMenu'
});

const routeStore = useRouteStore();
const { selectedKey } = useMenu();

/** 当前选中项及其祖先链，用于一级项高亮 */
const selectedPath = computed(() => routeStore.getSelectedMenuKeyPath(selectedKey.value ?? ''));

/**
 * 一级项是否处于选中态
 *
 * selectedKey 是叶子路由的 key，含子级的一级项要沿祖先链判断。
 */
function isActive(menu: App.Global.Menu) {
  return selectedPath.value.includes(menu.key);
}
</script>

<template>
  <div class="h-full flex-y-center gap-4px">
    <template v-for="menu in routeStore.menus" :key="menu.key">
      <VMenu v-if="menu.children?.length" location="bottom start" :open-on-hover="true" :open-delay="120">
        <template #activator="{ props: activatorProps }">
          <VBtn
            v-bind="activatorProps"
            density="comfortable"
            :variant="isActive(menu) ? 'tonal' : 'text'"
            :color="isActive(menu) ? 'primary' : undefined"
          >
            {{ menu.label }}
          </VBtn>
        </template>
        <VList density="compact" nav>
          <MenuList :menus="menu.children" />
        </VList>
      </VMenu>

      <VBtn
        v-else
        :to="{ name: menu.routeKey }"
        density="comfortable"
        :variant="isActive(menu) ? 'tonal' : 'text'"
        :color="isActive(menu) ? 'primary' : undefined"
      >
        {{ menu.label }}
      </VBtn>
    </template>
  </div>
</template>
