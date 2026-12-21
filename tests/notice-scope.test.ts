import assert from 'node:assert/strict';
import test from 'node:test';
import { noticeScopeTree } from '../src/views/system/notice/modules/notice-scope-tree';

const nodes = [
  {
    id: '1',
    label: '深圳',
    children: [
      { id: '11', label: '市场' },
      { id: '12', label: '财务' }
    ]
  },
  { id: '2', label: '长沙', children: [{ id: '21', label: '市场' }] }
];

test('指定部门只保留命中路径，父公司仅用作定位，同名部门按编号区分', () => {
  const { items, missing } = noticeScopeTree(nodes, ['11', '99']);
  assert.equal(missing, 1);
  assert.equal(items.length, 1);
  assert.equal(items[0].included, false);
  assert.deepEqual(
    items[0].children.map(item => [item.id, item.included]),
    [['11', true]]
  );
});

test('选中公司包含所有下级，重复指定下级不会产生重复节点', () => {
  const { items, missing } = noticeScopeTree(nodes, ['1', '12', '21']);
  assert.equal(missing, 0);
  assert.equal(items[0].included, true);
  assert.deepEqual(
    items[0].children.map(item => [item.id, item.included]),
    [
      ['11', true],
      ['12', true]
    ]
  );
  assert.equal(items[1].included, false);
  assert.equal(items[1].children[0].included, true);
});
