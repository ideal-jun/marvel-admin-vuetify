import { computed } from 'vue';
import { useRoute } from 'vue-router';

/**
 * 当前选中的菜单 key
 *
 * 由路由推导：`hideInMenu` 的路由用 meta.activeMenu 回退到它的父级菜单。
 */
export function useMenu() {
  const route = useRoute();

  const selectedKey = computed(() => {
    const { hideInMenu, activeMenu } = route.meta;
    const name = route.name as string;

    const routeName = (hideInMenu ? activeMenu : name) || name;

    return routeName;
  });

  return {
    selectedKey
  };
}
