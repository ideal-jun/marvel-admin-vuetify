import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import type { Cleanup } from './cleanup';
import type { Api } from './session';

export async function temporaryRole(
  api: Api,
  tag: string,
  menuIds: string[],
  defer: (fn: Cleanup) => void,
  dataScope: '3' | '5' = '5'
) {
  const { user } = await api<{ user: { deptId: string } }>('system/user/getInfo');
  const role = async () =>
    (await api<{ roleId: string; roleKey: string }[]>('system/role/list', { params: { roleKey: tag } })).find(
      x => x.roleKey === tag
    )?.roleId;
  assert.equal(await role(), undefined);
  defer(async () => {
    const id = await role();
    if (id) await api('system/role/' + id, { method: 'DELETE' });
    assert.equal(await role(), undefined, '测试角色未清理');
  });
  await api('system/role', {
    method: 'POST',
    data: {
      roleName: tag,
      roleKey: tag,
      status: '0',
      roleSort: 2,
      menuIds,
      menuCheckStrictly: true,
      deptCheckStrictly: true,
      dataScope
    }
  });
  const roleId = await role();
  assert.ok(roleId);
  async function createUser(name: string) {
    const find = async () =>
      (await api<{ userId: string; userName: string }[]>('system/user/list', { params: { userName: name } })).find(
        x => x.userName === name
      )?.userId;
    assert.equal(await find(), undefined);
    defer(async () => {
      const id = await find();
      if (id) await api('system/user/' + id, { method: 'DELETE' });
      assert.equal(await find(), undefined, '测试用户未清理');
    });
    const password = randomBytes(10).toString('hex') + 'Ab7';
    await api('system/user', {
      method: 'POST',
      data: {
        userName: name,
        nickName: name,
        deptId: user.deptId,
        password,
        status: '0',
        roleIds: [roleId],
        postIds: [],
        sex: '2'
      }
    });
    const id = await find();
    assert.ok(id);
    return { name, password, id };
  }
  return createUser;
}

type Menu = { menuId: string; parentId: string; perms: string; component: string };

// 同一个权限字符可能同时出现在页面和按钮上，只勾选指定页面及按钮。
export function menuSelection(menu: Menu[], pages: string[], actions: string[]) {
  const ids = new Set<string>();
  const grant = (items: Menu[], name: string) => {
    assert.equal(items.length, 1, '缺少或重复的测试菜单 ' + name);
    const item = items[0];
    ids.add(item.menuId);
    if (item.parentId !== '0') ids.add(item.parentId);
  };
  for (const name of pages)
    grant(
      menu.filter(m => m.component === name),
      name
    );
  for (const name of actions)
    grant(
      menu.filter(m => !m.component && m.perms === name),
      name
    );
  return [...ids];
}

export async function permissionAccounts(api: Api, tag: string, defer: (fn: Cleanup) => void) {
  const menu = await api<Menu[]>('system/menu/list');
  const first = menuSelection(
    menu,
    ['system/user/index', 'system/role/index', 'system/notice/index', 'system/oss/config'],
    ['system:user:resetPwd', 'system:role:query', 'system:role:edit', 'system:notice:edit', 'system:ossConfig:edit']
  );
  const second = menuSelection(menu, ['system/notice/index'], ['system:notice:query', 'system:notice:edit']);
  const createFirst = await temporaryRole(api, tag + 'a', first, defer, '3');
  const limited = await createFirst(tag + 'a');
  const createSecond = await temporaryRole(api, tag + 'b', second, defer);
  return { limited, editor: await createSecond(tag + 'b') };
}
