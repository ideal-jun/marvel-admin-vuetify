import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMemoryHistory, createRouter } from 'vue-router';
import { routes } from '../src/router/routes/constant';
import { transformRoutes } from '../src/router/routes/dynamic';

test('菜单保留层级，路由注册到同一布局，退出后能完整移除', () => {
  const { records, menus } = transformRoutes([
    {
      name: 'System1',
      path: '/system',
      component: 'Layout',
      meta: { title: '系统管理' },
      children: [
        {
          name: 'User2',
          path: 'user',
          component: 'system/user/index',
          query: '{"filter":1}',
          meta: { title: '用户管理', icon: 'user' }
        },
        {
          name: 'Group3',
          path: 'group',
          component: 'ParentView',
          children: [
            {
              name: 'Detail4',
              path: 'detail/:id',
              component: 'system/user/detail',
              hidden: true,
              meta: { title: '详情', activeMenu: '/system/user', noCache: true }
            }
          ]
        }
      ]
    }
  ]);
  const router = createRouter({ history: createMemoryHistory(), routes });
  const remove = records.map(record => router.addRoute('root', record));
  assert.equal(menus[0].children?.[1].meta.hideInMenu, true);
  const user = router.resolve('/system/user');
  assert.equal(user.meta.page, 'system/user/index');
  assert.equal(user.meta.keepAlive, true);
  assert.deepEqual(user.meta.query, [{ key: 'filter', value: '1' }]);
  const detail = router.resolve('/system/group/detail/100');
  assert.equal(detail.matched.length, 2);
  assert.equal(detail.params.id, '100');
  assert.equal(detail.meta.activeMenu, user.name);
  assert.equal(detail.meta.keepAlive, false);
  remove.forEach(fn => fn());
  assert.equal(router.resolve('/system/user').name, 'not-found');
  assert.equal(router.resolve('/home').name, 'home');
});

test('单页包装、外链、内嵌页和未实现页面不会覆盖固定路由', () => {
  const { records, menus } = transformRoutes([
    {
      name: 'Wrapper',
      path: '/',
      meta: null,
      children: [{ name: 'Role', path: 'roles', component: 'system/role/index' }]
    },
    { name: 'Other', path: 'unknown', component: 'system/user/modules/user-search', query: 'invalid' },
    { name: 'Ext', path: 'https://example.org', component: 'Layout' },
    { name: 'Frame', path: 'docs', component: 'InnerLink', meta: { title: '文档', link: 'https://example.org' } },
    { name: 'Conflict', path: '/login', component: 'system/user/index' }
  ]);
  assert.equal(records.length, 4);
  assert.equal(menus[0].path, '/roles');
  assert.equal(menus[1].meta.page, undefined);
  assert.deepEqual(menus[1].meta.query, []);
  assert.equal(menus[2].meta.href, 'https://example.org');
  assert.deepEqual(records[3].props, { url: 'https://example.org' });
});

test('菜单诊断只报告有问题的内部入口，保留原有注册和占位行为', () => {
  const { records, diagnostics } = transformRoutes([
    { name: 'Short', path: 'users', component: 'system/user' },
    { name: 'Typo', path: 'typo', component: 'system/typo/index' },
    { name: 'Empty', path: 'empty' },
    { name: 'Conflict', path: '/home', component: 'home/index' },
    { name: 'Short', path: 'other', component: 'system/user/index' },
    { name: 'Duplicate', path: 'users', component: 'system/user/index' },
    { name: 'Link', path: 'https://example.org' },
    { name: 'Docs', path: 'docs', component: 'InnerLink', meta: { title: '文档', link: 'https://example.org' } },
    { name: 'Broken', path: 'broken', component: 'InnerLink' },
    { name: 'Valid', path: 'valid', component: '/system/user/index.vue' }
  ]);
  assert.deepEqual(
    diagnostics.map(d => d.reason),
    ['未找到页面', '未找到页面', '缺少组件路径', '固定路由冲突', '菜单名称重复', '菜单路径重复', '内嵌地址无效']
  );
  assert.equal(diagnostics[0].suggestion, 'system/user/index');
  assert.equal(records[0].meta?.page, undefined);
  assert.equal(records.at(-1)?.meta?.page, 'system/user/index');
});

test('工作流缺省图标按目录和页面区分，保留后台指定的图标', () => {
  const { menus } = transformRoutes([
    {
      name: 'Work',
      path: '/task',
      component: 'Layout',
      children: [
        { name: 'Wait', path: 'wait', component: 'workflow/task/taskWaiting', meta: { title: '待办', icon: '#' } },
        { name: 'Done', path: 'done', component: 'workflow/task/taskFinish' },
        {
          name: 'Copy',
          path: 'copy',
          component: 'workflow/task/taskCopyList',
          meta: { title: '抄送', icon: 'mdi:email' }
        }
      ]
    }
  ]);
  assert.equal(menus[0].meta.icon, 'mdi-clipboard-list-outline');
  assert.deepEqual(
    menus[0].children?.map(item => item.meta.icon),
    ['mdi-clipboard-clock-outline', 'mdi-clipboard-check-outline', 'mdi-email']
  );
});
