import { stringifyQuery, type Router } from 'vue-router';

export function getTabIdByRoute({ path, query = {}, meta }: Pick<App.Global.TabRoute, 'path' | 'query' | 'meta'>) {
  if (!meta.multiTab) return path;
  const sorted = Object.fromEntries(
    Object.keys(query)
      .sort()
      .map(key => [key, query[key]])
  );
  return path + '?' + stringifyQuery(sorted);
}

/** 同一标签跟随最新访问地址，保留用户设置的顺序、固定位置和标题。 */
export function addOrUpdateTab(tabs: App.Global.Tab[], tab: App.Global.Tab) {
  const existing = tabs.find(item => item.id === tab.id);
  if (existing) existing.fullPath = tab.fullPath;
  else tabs.push(tab);
}

/** 后端可能调整菜单路径或收回权限，恢复前按当前路由表重新核对。 */
export function restoreTabs(
  router: Router,
  stored: App.Global.Tab[],
  createTab: (route: App.Global.TabRoute) => App.Global.Tab
) {
  const tabs: App.Global.Tab[] = [];
  if (!Array.isArray(stored)) return tabs;
  for (const tab of stored) {
    if (typeof tab?.fullPath !== 'string' || !tab.fullPath.startsWith('/') || tab.fullPath.startsWith('//')) continue;
    const route = router.resolve(tab.fullPath);
    if (!route.name || route.name !== tab.routeKey || route.meta.constant || route.name === 'home') continue;
    if (route.matched.at(-1)?.redirect) continue;
    const current = createTab({ ...route, name: route.name });
    if (typeof tab.fixedIndex === 'number') current.fixedIndex = tab.fixedIndex;
    if (typeof tab.newLabel === 'string') current.newLabel = tab.newLabel;
    addOrUpdateTab(tabs, current);
  }
  return tabs;
}
