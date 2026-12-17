import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanFilters, listParams } from '../src/views/system/modules/filters';
import { permissionIds } from '../src/views/system/modules/permissions';
import { definition, resources } from '../src/views/system/modules/resources';
import type { Resource } from '../src/views/system/modules/resources';

test('联动选择包含半选父节点，不扩大到兄弟节点，保留长整型字符串', () => {
  const parent = '1761400000000000001';
  const child = '1761400000000000002';
  const leaf = '1761400000000000003';
  const tree = [
    {
      id: parent,
      label: '管理',
      children: [
        {
          id: child,
          label: '角色',
          children: [
            { id: leaf, label: '查询' },
            { id: '4', label: '删除' }
          ]
        }
      ]
    }
  ];
  assert.deepEqual(permissionIds(tree, [leaf], true), [leaf, child, parent]);
  assert.deepEqual(permissionIds(tree, [leaf], false), [leaf]);
  assert.deepEqual(permissionIds(tree, [], true), []);
});
test('系统管理的网关路径、权限前缀和字段定义保持一致', () => {
  assert.equal(definition('logininfo').url, '/monitor/loginInfo');
  assert.equal(definition('ossConfig').url, '/resource/oss/config');
  assert.equal(definition('data').permission, 'system:dict:');
  for (const key of Object.keys(resources) as Resource[]) {
    const spec = definition(key);
    for (const f of [...spec.filters, ...spec.display]) assert.notEqual(f.key, f.label);
    assert.equal(new Set(spec.fields.map(f => f.key)).size, spec.fields.length);
  }
});

test('搜索去掉空白条件，保留零值、布尔值和长 ID', () => {
  const id = '1761400000000000001';
  assert.deepEqual(cleanFilters({ id, name: '  张三 ', empty: ' ', status: 0, enabled: false, dept: null }), {
    id,
    name: '张三',
    status: 0,
    enabled: false
  });
});

test('操作日志和文件管理分别使用对应的日期参数', () => {
  const range = { beginTime: '2026-01-01', endTime: '2026-01-02' };
  assert.deepEqual(listParams('operlog', { ...range, businessType: 0 }), {
    businessTypes: 0,
    'params[beginTime]': '2026-01-01 00:00:00',
    'params[endTime]': '2026-01-02 23:59:59'
  });
  assert.deepEqual(listParams('oss', range), {
    'params[beginCreateTime]': '2026-01-01 00:00:00',
    'params[endCreateTime]': '2026-01-02 23:59:59'
  });
});

test('同一天覆盖全天，清空日期后不提交时间条件', () => {
  const day = '2026-01-01';
  assert.deepEqual(listParams('post', { beginTime: day, endTime: day }), {
    'params[beginTime]': '2026-01-01 00:00:00',
    'params[endTime]': '2026-01-01 23:59:59'
  });
  assert.deepEqual(listParams('post', { beginTime: null, endTime: null }), {});
});
