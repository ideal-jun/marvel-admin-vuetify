import assert from 'node:assert/strict';
import { test } from 'node:test';
import { menuSelection } from './real/accounts';

const page = {
  menuId: '1761400000000000101',
  parentId: '1761400000000000001',
  component: 'system/role/index',
  perms: 'system:role:list'
};
const edit = { menuId: '1761400000000001010', parentId: page.menuId, component: '', perms: 'system:role:edit' };
const auth = { ...page, menuId: '1761400000000000130', component: 'system/role/authUser', perms: edit.perms };

test('临时角色保留长 ID 和父菜单，同权限的隐藏路由不随按钮授权', () => {
  assert.deepEqual(menuSelection([page, edit, auth], [page.component], [edit.perms]), [
    page.menuId,
    page.parentId,
    edit.menuId
  ]);
});

test('菜单缺少或匹配不唯一时停止准备账号', () => {
  assert.throws(() => menuSelection([auth], [], [edit.perms]), /缺少或重复/);
  assert.throws(() => menuSelection([page, page], [page.component], []), /缺少或重复/);
});
