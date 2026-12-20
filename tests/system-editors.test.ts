import assert from 'node:assert/strict';
import test from 'node:test';
import { menuPayload, type MenuForm } from '../src/service/api/system/menu-params';
import { userFilters } from '../src/service/api/system/user-params';
import { fillForm, useEditor } from '../src/views/system/modules/use-editor';

const menu: MenuForm = {
  menuId: '2133487243933798402',
  parentId: '0',
  menuName: '测试',
  menuType: 'C',
  orderNum: 0,
  path: 'example',
  component: 'system/user/index',
  icon: 'user',
  queryParam: '{}',
  activeMenu: '/system',
  perms: 'system:user:list',
  isFrame: 'Y',
  isCache: 'Y',
  visible: '1',
  status: '0',
  ext: 'extra',
  remark: ''
};

test('菜单上级留空或清空时提交顶级标识，选择上级时保留字符串 ID', () => {
  for (const parentId of [null, '']) {
    assert.equal(menuPayload({ ...menu, parentId }).parentId, '0');
  }
  const parentId = '1761100000000000002';
  assert.equal(menuPayload({ ...menu, parentId }).parentId, parentId);
});

test('目录和按钮提交时排除隐藏字段，切回菜单仍保留路由配置', () => {
  const directory = menuPayload({ ...menu, menuType: 'M' });
  assert.equal(directory.perms, null);
  for (const field of ['component', 'queryParam', 'activeMenu', 'isCache']) assert.equal(field in directory, false);
  const button = menuPayload({ ...menu, menuType: 'F' });
  assert.deepEqual(button, {
    menuId: menu.menuId,
    parentId: '0',
    menuName: '测试',
    menuType: 'F',
    orderNum: 0,
    perms: menu.perms,
    status: '0',
    remark: '',
    path: '',
    visible: '0',
    isCache: 'N',
    isFrame: 'N'
  });
  assert.deepEqual(menuPayload(menu), menu);
  assert.equal(menuPayload({ ...menu, perms: '' }).perms, null);
});

test('用户列表和导出使用相同的状态、部门、手机号和完整日期范围', () => {
  const deptId = '2133487243933798402';
  const params = userFilters({
    deptId,
    userPhone: '123',
    status: '1',
    current: 2,
    size: 10,
    startDate: '2026-12-01',
    endDate: '2026-12-01'
  });
  assert.equal(params.status, 0);
  assert.equal(params.deptId, deptId);
  assert.equal(params.phoneNumber, '123');
  assert.equal(params['params[beginTime]'], '2026-12-01 00:00:00');
  assert.equal(params['params[endTime]'], '2026-12-01 23:59:59');
  assert.equal('current' in params, false);
  assert.equal(userFilters({ startDate: '2026-12-01' })['params[beginTime]'], undefined);
});

test('表单只读取声明过的字段，保留零值和空字符串', () => {
  const row = { name: '', count: 0, createBy: 'admin' };
  assert.deepEqual(fillForm({ name: '默认', count: 1 }, row), { name: '', count: 0 });
});

test('重复提交只发送一次，加载失败不打开窗口，保存失败保留表单', async () => {
  let calls = 0;
  const editor = useEditor(() => assert.fail('保存失败不触发成功回调'));
  await editor.open(async () => false);
  assert.equal(editor.visible.value, false);
  await editor.open(async () => true);
  const send = async () => {
    calls++;
    return { error: true };
  };
  await Promise.all([editor.submit(send), editor.submit(send)]);
  assert.equal(calls, 1);
  assert.equal(editor.visible.value, true);
  assert.equal(editor.busy.value, false);
});
