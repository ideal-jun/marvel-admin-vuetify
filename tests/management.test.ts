import { parentTree, treeSearchPaths } from '../src/views/system/modules/parent-tree';
import assert from 'node:assert/strict';
import test from 'node:test';
import { commandRows, hitRate } from '../src/views/monitor/cache/stats';
import { filterTree, treeFilterLabel, treeOptions } from '../src/components/advanced/tree-options';
import { canAssignUser, managementAccess } from '../src/views/system/modules/permissions';
import { departmentCategory, formatCell, protectedRow, resources } from '../src/views/system/modules/resources';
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

test('组织类型仅为新增部门和未分类的根组织提供默认值，已有编码优先', () => {
  const field = resources.dept.fields.find(item => item.key === 'deptCategory');
  assert.ok(field);
  assert.equal(field.kind, 'select');
  assert.equal(departmentCategory({}, true), 'dept');
  assert.equal(departmentCategory({ parentId: '123' }, true), 'dept');
  assert.equal(departmentCategory({ parentId: 0, deptCategory: null }), 'company');
  assert.equal(departmentCategory({ parentId: '0', deptCategory: '' }), 'company');
  assert.equal(departmentCategory({ parentId: '123', deptCategory: null }), null);
  assert.equal(departmentCategory({ parentId: '123', deptCategory: 'company' }), 'company');
  assert.equal(departmentCategory({ parentId: '0', deptCategory: 'dept' }), 'dept');
  assert.equal(formatCell(field, { deptCategory: 'company' }), '公司');
  assert.equal(formatCell(field, { deptCategory: 'dept' }), '部门');
});

test('部门筛选按 ID 补齐同名部门各自的父级，不带出无关分支', () => {
  const root = { deptId: '1', parentId: 0, deptCategory: 'company' };
  const sz = { deptId: '1761000000000000101', parentId: '1', deptCategory: 'company' };
  const cs = { deptId: '1761000000000000102', parentId: '1', deptCategory: 'company' };
  const first = { deptId: '4', parentId: sz.deptId, deptName: '财务部门', deptCategory: 'dept' };
  const second = { ...first, deptId: '5', parentId: cs.deptId };
  const other = { ...first, deptId: '6', deptName: '市场部门' };
  const rows = [root, sz, first, other, cs, second];
  assert.deepEqual(treeSearchPaths('deptId', rows, [second, first]), [root, sz, first, cs, second]);
  assert.deepEqual(treeSearchPaths('deptId', rows, [first]), [root, sz, first]);
  assert.deepEqual(treeSearchPaths('deptId', rows, [sz, cs]), [root, sz, cs]);
  assert.deepEqual(treeSearchPaths('deptId', [first], [first]), [first]);
  assert.deepEqual(treeSearchPaths('deptId', rows, []), []);
});

test('树形列表按配置的主键和父级字段补全分类路径', () => {
  const root = { categoryId: '100', upstream: '0', categoryName: 'OA审批' };
  const group = { categoryId: '101', upstream: 100, categoryName: '假勤管理' };
  const leave = { categoryId: '102', upstream: '101', categoryName: '请假' };
  const trip = { categoryId: '103', upstream: '101', categoryName: '出差' };
  const rows = [root, group, leave, trip];
  assert.deepEqual(treeSearchPaths('categoryId', rows, [{ ...leave }], 'upstream'), [root, group, leave]);
});

test('搜索同名按钮时保留各自的菜单和目录，排除无关按钮', () => {
  const root = { menuId: '1', parentId: 0, menuType: 'M' };
  const users = { menuId: '2', parentId: '1', menuType: 'C' };
  const roles = { menuId: '3', parentId: '1', menuType: 'C' };
  const first = { menuId: '4', parentId: '2', menuType: 'F', menuName: '新增' };
  const second = { ...first, menuId: '5', parentId: '3' };
  const rows = [root, users, first, { ...first, menuId: '6', menuName: '删除' }, roles, second];
  assert.deepEqual(treeSearchPaths('menuId', rows, [first, second]), [root, users, first, roles, second]);
  assert.deepEqual(treeSearchPaths('menuId', rows, [roles]), [root, roles]);
});

test('部门上级必须选择真实部门，根部门直接作为首层选项', () => {
  const field = resources.dept.fields.find(item => item.key === 'parentId');
  assert.ok(field?.required);
  assert.equal(field.initial, undefined);
  const root = '1761000000000000100';
  const rows = [
    { deptId: root, parentId: 0, deptName: '总部' },
    { deptId: '2', parentId: root, deptName: '分部', deptCategory: 'dept' }
  ];
  assert.deepEqual(parentTree(rows, 'dept'), [
    {
      id: root,
      label: '总部',
      deptCategory: 'company',
      children: [{ id: '2', label: '分部', deptCategory: 'dept', children: [] }]
    }
  ]);
  assert.deepEqual(parentTree(rows, 'dept', root), []);
  for (const value of [null, '', '0', 0]) assert.notEqual(validateField('dept', field, value), true);
  assert.equal(validateField('dept', field, root), true);
});

test('菜单上级可留空，选项排除虚拟根、自身、所有下级以及按钮', () => {
  const field = resources.menu.fields.find(item => item.key === 'parentId');
  assert.ok(field);
  assert.equal(validateField('menu', field, null), true);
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
    ['1', '6']
  );
  assert.deepEqual(options[1]?.ancestors, ['1']);
});
test('部门筛选标签保留直接父级，同名路径按需补上更高层级', () => {
  const options = treeOptions([
    {
      id: '1',
      label: '集团',
      children: ['深圳', '长沙'].map(city => ({
        id: city,
        label: city,
        children: [
          { id: city + '1', label: '财务部' },
          { id: city + '2', label: '分部', children: [{ id: city + '3', label: '研发部' }] }
        ]
      }))
    }
  ]);
  assert.deepEqual(treeFilterLabel(options, '长沙1'), { text: '长沙 / 财务部', path: '集团 / 长沙 / 财务部' });
  assert.equal(treeFilterLabel(options, '深圳3')?.text, '深圳 / 分部 / 研发部');
  assert.equal(treeFilterLabel(options, '深圳')?.text, '集团 / 深圳');
  assert.equal(treeFilterLabel(options, '1')?.text, '集团');
  assert.equal(treeFilterLabel(options, 'missing'), undefined);
});

test('树形下拉按路径区分同名节点，保留禁选父级，回显名称不带缩进', () => {
  const nodes = [
    {
      id: '1',
      label: '总部A',
      disabled: true,
      children: [
        { id: '2', label: '市场部' },
        { id: '3', label: '研发部' }
      ]
    },
    { id: '4', label: '总部B', children: [{ id: '5', label: '市场部' }] }
  ];
  const matches = filterTree(nodes, ' a / 市场 ');
  assert.deepEqual(matches, [{ ...nodes[0], children: [nodes[0].children[0]] }]);
  assert.equal(treeOptions(matches)[1].title, '市场部');
  assert.equal(filterTree(nodes, '市场').length, 2);
  assert.deepEqual(filterTree(nodes, '总部A'), [nodes[0]]);
  assert.deepEqual(filterTree(nodes, '不存在'), []);
  assert.equal(filterTree(nodes, ''), nodes);
  assert.equal(nodes[0].children.length, 2);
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

test('已发布公告禁止删除，取消发布后可编辑和删除', () => {
  assert.equal(protectedRow('notice', { status: '0' }), true);
  assert.equal(protectedRow('notice', { status: '1' }), false);
});

test('空值显示占位符，保留数字零和有效的字典值', () => {
  const field = { key: 'value', label: '值' };
  for (const value of [null, undefined, '', '  ', []]) {
    assert.equal(formatCell(field, { value }), '—');
  }
  assert.equal(formatCell(field, { value: 0 }), '0');
  assert.equal(formatCell({ ...field, choices: { '0': '正常' } }, { value: '0' }), '正常');
});
