import { computed, ref } from 'vue';
import { $t } from '@/locales';
import { useRouteStore } from '@/store/modules/route';
import { fetchShortcuts, saveShortcuts } from '@/service/api/auth';
import { useDashboard } from './use-dashboard';

export const shortcutLimit = 9;

export function useShortcuts() {
  const routes = useRouteStore();
  const personal = computed<App.Global.Menu>(() => ({
    key: 'user-center',
    routeKey: 'user-center',
    routePath: '/user-center',
    label: $t('common.userCenter'),
    icon: 'mdi-account-circle-outline'
  }));
  const tree = computed(() => [
    ...routes.menus.filter(item => item.routeKey !== 'home' && item.routeKey !== 'user-center'),
    personal.value
  ]);
  const pages = computed(() => {
    const available = routes.searchMenus.filter(item => item.routeKey !== 'home' && item.routeKey !== 'user-center');
    return new Map<string, App.Global.Menu>([...available, personal.value].map(item => [item.routeKey, item]));
  });
  const defaults = computed(() => [
    ...Array.from(pages.value.keys())
      .filter(key => key !== 'user-center')
      .slice(0, shortcutLimit - 1),
    'user-center'
  ]);
  const { data, loading, failed, refresh } = useDashboard(async () => {
    const result = await fetchShortcuts();
    if (result.error) throw result.error;
    return result.data ?? null;
  });
  const links = computed(() =>
    (data.value ?? defaults.value).flatMap(key => {
      const item = pages.value.get(key);
      return item ? [item] : [];
    })
  );
  const saving = ref(false);
  async function save(keys: string[] | null) {
    if (saving.value || loading.value || failed.value) return false;
    saving.value = true;
    try {
      const result = await saveShortcuts(keys);
      if (result.error) return false;
      data.value = keys;
      return true;
    } finally {
      saving.value = false;
    }
  }
  return { links, tree, pages, defaults, loading, failed, saving, refresh, save };
}
