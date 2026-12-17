import assert from 'node:assert/strict';
import test from 'node:test';
import { commandRows, hitRate } from '../src/views/monitor/cache/stats';
import { departmentItems } from '../src/views/system/modules/filters';
import { canAssignUser } from '../src/views/system/modules/permissions';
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
  assert.deepEqual(departmentItems([{ id: '1', label: '总部', children: [{ id, label: '运营部' }] }]), [
    { title: '总部', value: '1' },
    { title: '总部 / 运营部', value: id }
  ]);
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
