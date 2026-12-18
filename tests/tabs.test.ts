import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMemoryHistory, createRouter } from 'vue-router';
import { addOrUpdateTab, getTabIdByRoute, restoreTabs } from '../src/store/modules/tab/routes';

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/leave', name: 'menu:leave', component: {}, meta: { title: '请假申请' } },
    { path: '/role', name: 'menu:role', component: {}, meta: { title: '角色管理' } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: {}, meta: { title: '404', constant: true } }
  ]
});

function resolve(path: string) {
  const route = router.resolve(path);
  assert.ok(route.name);
  return { ...route, name: route.name };
}

function createTab(route: App.Global.TabRoute): App.Global.Tab {
  return {
    id: getTabIdByRoute(route),
    routeKey: route.name as App.Global.Tab['routeKey'],
    routePath: route.path,
    fullPath: route.fullPath || route.path,
    label: route.meta.title
  };
}

test('同一标签保留最后访问的业务编号与锚点，固定顺序和自定义名称不变', () => {
  const first = { ...createTab(resolve('/leave?id=1')), fixedIndex: 0, newLabel: '申请单' };
  const role = createTab(resolve('/role'));
  const tabs = [first, role];
  addOrUpdateTab(tabs, createTab(resolve('/leave?id=2#detail')));
  assert.deepEqual(
    tabs.map(tab => tab.fullPath),
    ['/leave?id=2#detail', '/role']
  );
  assert.equal(tabs[0].newLabel, '申请单');
  assert.equal(tabs[0].fixedIndex, 0);
});

test('多标签按查询参数区分，键顺序不影响标识，特殊字符不会串到其他标签', () => {
  const id = (path: string) => getTabIdByRoute({ ...resolve(path), meta: { title: '申请', multiTab: true } });
  assert.equal(id('/leave?id=2&sort=a'), id('/leave?sort=a&id=2'));
  assert.notEqual(id('/leave?id=2%26sort%3Da'), id('/leave?id=2&sort=a'));
  assert.notEqual(id('/leave?id=1,2'), id('/leave?id=1&id=2'));
});

test('只恢复当前菜单下仍有效的地址，刷新菜单标题，忽略重复和失效缓存', () => {
  const first = { ...createTab(resolve('/leave?id=1')), fixedIndex: 1, newLabel: '申请单', label: '旧标题' };
  const tabs = restoreTabs(
    router,
    [
      first,
      { ...first, fullPath: '/removed' },
      { ...first, fullPath: '/role' },
      { ...first, fullPath: '//example.com' },
      createTab(resolve('/leave?id=2')),
      createTab(resolve('/missing'))
    ],
    createTab
  );
  assert.deepEqual(tabs, [{ ...first, fullPath: '/leave?id=2', label: '请假申请' }]);
});
