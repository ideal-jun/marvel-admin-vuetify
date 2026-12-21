import { computed, nextTick, ref } from 'vue';
import { defineStore } from 'pinia';
import { router } from '@/router';
import { home, type RouteKey } from '@/router/routes/constant';
import { transformRoutes } from '@/router/routes/dynamic';
import { fetchGetUserRoutes } from '@/service/api';
import { SetupStoreId } from '@/enum';
import { useAuthStore } from '../auth';
import { useTabStore } from '../tab';
import {
  getBreadcrumbsByRoute,
  getGlobalMenusByAuthRoutes,
  getSelectedMenuKeyPathByKey,
  transformMenuToSearchMenus,
  updateLocaleOfGlobalMenus
} from './shared';

export const useRouteStore = defineStore(SetupStoreId.Route, () => {
  const menus = ref<App.Global.Menu[]>([]);
  const searchMenus = computed(() => transformMenuToSearchMenus(menus.value));
  const breadcrumbs = computed(() => getBreadcrumbsByRoute(router.currentRoute.value, menus.value));
  const cacheRoutes = ref<string[]>([]);
  const excludeCacheRoutes = ref<string[]>([]);
  const isInitAuthRoute = ref(false);
  const removeRoutes: (() => void)[] = [];
  let pending: Promise<void> | undefined;
  let generation = 0;

  function resetStore() {
    generation++;
    pending = undefined;
    removeRoutes.splice(0).forEach(remove => remove());
    menus.value = [];
    cacheRoutes.value = [];
    excludeCacheRoutes.value = [];
    isInitAuthRoute.value = false;
  }

  async function loadRoutes(session: number) {
    const auth = useAuthStore();
    if (!auth.userInfo.userId) await auth.initUserInfo();
    if (!auth.isLogin || session !== generation) return;
    const { data, error } = await fetchGetUserRoutes();
    if (session !== generation || error) return;
    if (!Array.isArray(data)) throw new TypeError('Invalid menu response');
    const tree = transformRoutes(data);
    if (import.meta.env.DEV && tree.diagnostics.length) {
      console.groupCollapsed('动态菜单诊断', tree.diagnostics.length);
      console.table(tree.diagnostics);
      console.groupEnd();
    }
    try {
      for (const record of tree.records) removeRoutes.push(router.addRoute('root', record));
      menus.value = getGlobalMenusByAuthRoutes([home, ...tree.menus]);
      cacheRoutes.value = tree.records.filter(item => item.meta?.keepAlive).map(item => String(item.name));
      useTabStore().initHomeTab();
      isInitAuthRoute.value = true;
    } catch (registrationError) {
      resetStore();
      throw registrationError;
    }
  }

  function initAuthRoute() {
    if (isInitAuthRoute.value) return Promise.resolve();
    const session = generation;
    pending ??= loadRoutes(session).finally(() => {
      if (session === generation) pending = undefined;
    });
    return pending;
  }

  async function resetRouteCache(key?: RouteKey) {
    excludeCacheRoutes.value.push(key || String(router.currentRoute.value.name));
    await nextTick();
    excludeCacheRoutes.value = [];
  }

  function updateGlobalMenusByLocale() {
    menus.value = updateLocaleOfGlobalMenus(menus.value);
  }

  function getSelectedMenuKeyPath(key: string) {
    return getSelectedMenuKeyPathByKey(key, menus.value);
  }

  return {
    resetStore,
    routeHome: home.name,
    menus,
    searchMenus,
    breadcrumbs,
    cacheRoutes,
    excludeCacheRoutes,
    resetRouteCache,
    initAuthRoute,
    isInitAuthRoute,
    getSelectedMenuKeyPath,
    updateGlobalMenusByLocale
  };
});
