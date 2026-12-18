import { parentTree } from '../src/views/system/modules/parent-tree';
import assert from 'node:assert/strict';
import test from 'node:test';
import { commandRows, hitRate } from '../src/views/monitor/cache/stats';
import { treeOptions } from '../src/components/advanced/tree-options';
import { canAssignUser, managementAccess } from '../src/views/system/modules/permissions';
import { protectedRow, resources } from '../src/views/system/modules/resources';
import { validateField } from '../src/views/system/modules/validation';

test('保护内置参数、默认存储和超级管理员角色，普通记录仍可删除', () => {
  assert.equal(protectedRow('config', { configType: 'Y' }), true);
  assert.equal(protectedRow('config', { configType: 'N' }), false);
  assert.equal(protectedRow('ossConfig', { status: 'Y' }), true);
  assert.equal(protectedRow('role', { roleId: '1761300000000000001' }), true);
  assert.equal(protectedRow('role', { roleKey: 'superadmin' }), true);
  assert.equal(protectedRow('role', { roleKey: 'normal' }), false);
});
test('批量角色授权排除当前账号和超级管理员', () => {
  const current = '1761100000000000002';
  assert.equal(canAssignUser(current, current), false);
  assert.equal(canAssignUser('1761100000000000001', current), false);
  assert.equal(canAssignUser('1761100000000000003', current), true);
});
test('岗位筛选展示部门完整路径并保留长字符串 ID', () => {
  const id = '1761100000000000002';
  assert.deepEqual(
    treeOptions([{ id: '1', label: '总部', children: [{ id, label: '运营部' }] }], true).map(({ title, value }) => ({
      title,
      value
    })),
    [
      { title: '总部', value: '1' },
      { title: '总部 / 运营部', value: id }
    ]
  );
});
test('表单校验保留零值，拒绝缺失角色和非法邮箱', () => {
  for (const [resource, key, value, valid] of [
    ['user', 'roleIds', [], false],
    ['user', 'userName', '一', false],
    ['user', 'email', '', true],
    ['user', 'email', 'bad', false],
    ['role', 'roleSort', 0, true],
    ['user', 'nickName', ' '.repeat(3), false],
    ['dept', 'deptName', '甲'.repeat(31), false],
    ['dict', 'dictType', 'sys_demo', true],
    ['dict', 'dictType', '12sys', false],
    ['menu', 'queryParam', '{}', true],
    ['menu', 'queryParam', '[]', false],
    ['menu', 'queryParam', '{', false],
    ['menu', 'perms', 'system:user:list', true],
    ['menu', 'perms', ' : ', false]
  ] as const) {
    const field = resources[resource].fields.find(f => f.key === key);
    assert.ok(field);
    assert.equal(validateField(resource, field, value) === true, valid, key);
  }
});
test('缓存命令按次数降序，空统计不产生无效百分比', () => {
  assert.deepEqual(
    commandRows([
      { name: 'set', value: '1' },
      { name: 'get', value: '3' }
    ]),
    [
      { name: 'get', calls: 3, percent: 75 },
      { name: 'set', calls: 1, percent: 25 }
    ]
  );
  assert.equal(commandRows([{ name: 'ping', value: '0' }])[0].percent, 0);
  assert.equal(hitRate({ keyspace_hits: '0', keyspace_misses: '0' }), '—');
  assert.equal(hitRate({ keyspace_hits: '99', keyspace_misses: '1' }), '99.0%');
});

test('上级菜单排除自身、所有下级以及按钮，保留顶级和可选兄弟节点', () => {
  const rows = [
    { menuId: '3', menuName: '操作', menuType: 'F', parentId: '1' },
    { menuId: '4', menuName: '下级', parentId: '2' },
    { menuId: '5', menuName: '下级的下级', parentId: '4' },
    { menuId: '1', menuName: '目录', parentId: 0 },
    { menuId: '2', menuName: '编辑中', parentId: '1' },
    { menuId: '6', menuName: '同级', parentId: '1' }
  ];
  const options = treeOptions(parentTree(rows, 'menu', '2'));
  assert.deepEqual(
    options.map(item => item.value),
    ['0', '1', '6']
  );
  assert.deepEqual(options[2]?.ancestors, ['0', '1']);
});
test('部门树保留禁选父级和可选子级', () => {
  const options = treeOptions([{ id: '1', label: '总部', disabled: true, children: [{ id: '2', label: '分部' }] }]);
  assert.equal(options[0]?.props.disabled, true);
  assert.equal(options[1]?.props.disabled, false);
});

test('用户表单依赖详情权限，状态修改和密码重置各自独立', () => {
  const access = managementAccess('user', 'system:user:', code =>
    ['system:user:add', 'system:user:edit', 'system:user:resetPwd'].includes(code)
  );
  assert.equal(access.add, false);
  assert.equal(access.edit, false);
  assert.equal(access.can('edit'), true);
  assert.equal(access.can('resetPwd'), true);
});

test('普通编辑、角色权限树和存储配置按各自接口授权', () => {
  const limited = managementAccess('role', 'system:role:', code => code.startsWith('system:role:'));
  assert.equal(limited.edit, true);
  assert.equal(limited.assignUsers, true);
  assert.equal(limited.scope, false);
  assert.equal(limited.add, false);
  assert.equal(managementAccess('role', 'system:role:', () => true).scope, true);
  assert.equal(managementAccess('ossConfig', 'system:ossConfig:', code => code.endsWith(':list')).view, true);
  const notice = managementAccess('notice', 'system:notice:', code => !code.endsWith(':query'));
  assert.equal(notice.add, true);
  assert.equal(notice.edit, false);
  assert.equal(notice.view, false);
});

test('客户端授权选项仅保留密码登录，移动端设备仍可选', () => {
  const fields = resources.client.fields;
  assert.deepEqual(Object.keys(fields.find(item => item.key === 'grantTypeList')?.choices ?? {}), ['password']);
  assert.deepEqual(Object.keys(fields.find(item => item.key === 'deviceType')?.choices ?? {}), [
    'pc',
    'android',
    'ios'
  ]);
});
