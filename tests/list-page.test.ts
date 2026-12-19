import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { parse, compileScript } from 'vue/compiler-sfc';
import { parsePageArgs, scaffoldPage } from '../build/scripts/list-page';
import { listParams } from '../src/views/system/modules/filters';
import { parentOptions } from '../src/views/system/modules/parent-tree';
import { defineListPage } from '../src/views/system/modules/list-page';

test('列表配置按声明顺序生成筛选和列，主键和只读字段不参与编辑', () => {
  const page = defineListPage({
    title: '订单',
    url: '/sales/order',
    permission: 'sales:order',
    id: 'orderId',
    fields: {
      orderId: { label: '编号' },
      orderName: { label: '名称' },
      createTime: { label: '创建时间', readonly: true },
      status: { label: '状态', dict: 'sys_normal_disable', initial: '0' }
    },
    search: ['status', 'orderName'],
    columns: ['orderName', 'createTime']
  });
  assert.deepEqual(
    page.fields.map(f => f.key),
    ['orderName', 'status']
  );
  assert.deepEqual(
    page.display.map(f => f.key),
    ['orderName', 'createTime']
  );
  assert.equal(page.filters[0].initial, '0');
  assert.equal(page.filters[0].dict, 'sys_normal_disable');
  assert.equal(page.permission + 'edit', 'sales:order:edit');
});

test('预览不落盘，生成结果与预览一致，禁止覆盖或写入路由排除目录', t => {
  const views = mkdtempSync(join(tmpdir(), 'marvel-views-'));
  t.after(() => rmSync(views, { recursive: true, force: true }));
  for (const path of ['../order', 'sales/hooks', 'sales/order/detail', '/sales', 'sales/a-b']) {
    assert.throws(() => scaffoldPage(views, path, '订单'), /路径格式/);
  }
  assert.throws(() => scaffoldPage(views, 'sales/order', '</script>'), /业务名称/);
  const preview = scaffoldPage(views, 'sales/order', '订单', true);
  assert.deepEqual(readdirSync(views), []);
  assert.match(preview, /sales:order/);
  assert.match(preview, /orderId/);
  assert.match(preview, /订单名称/);
  scaffoldPage(views, 'sales/order', '订单');
  assert.throws(() => scaffoldPage(views, 'sales/order', '别名'), /已存在/);
  assert.equal(readFileSync(join(views, 'sales/order/index.vue'), 'utf8'), preview);
});

test('普通列表保留业务字段名，只有操作日志使用复数参数', () => {
  assert.deepEqual(listParams('custom', { businessType: '0' }), { businessType: '0' });
  assert.deepEqual(listParams('operlog', { businessType: '0' }), { businessTypes: '0' });
});

test('树形列表可单独关闭批量删除并开启导出，保留受保护行判断', () => {
  const page = defineListPage({
    title: '分类',
    url: '/workflow/category',
    permission: 'workflow:category',
    id: 'categoryId',
    hierarchy: { parent: 'parentId', label: 'categoryName', root: '0', requireParent: true },
    batchDelete: false,
    exportable: true,
    protectedRow: row => String(row.categoryId) === '100',
    fields: { parentId: { label: '上级分类' }, categoryName: { label: '分类名称' } },
    search: ['categoryName'],
    columns: ['categoryName']
  });
  assert.ok(page.hierarchy);
  const root = '1762300000000000100';
  const rows = [
    { categoryId: root, categoryName: '审批', parentId: '0' },
    { categoryId: '101', categoryName: '订单', parentId: root },
    { categoryId: '102', categoryName: '年假', parentId: '101' }
  ];
  assert.equal(parentOptions(rows, page.id, page.hierarchy)[0].id, root);
  assert.deepEqual(parentOptions(rows, page.id, page.hierarchy, '101'), [{ id: root, label: '审批', children: [] }]);
  assert.deepEqual(parentOptions(rows, page.id, page.hierarchy, root), [{ id: '0', label: '顶级', children: [] }]);
  assert.equal(page.tree, true);
  assert.equal(page.batchDelete, false);
  assert.equal(page.exportable, true);
  assert.equal(page.protectedRow?.({ categoryId: '100' }), true);
  assert.equal(page.protectedRow?.({ categoryId: '1762300000000000100' }), false);
});

test('三种命令行模板都能编译，文件与预览一致且路径和字段按实体生成', t => {
  const views = mkdtempSync(join(tmpdir(), 'marvel-templates-'));
  t.after(() => rmSync(views, { recursive: true, force: true }));
  for (const kind of ['crud', 'tree', 'split'] as const) {
    const path = kind + '/orderItem';
    const { template, dryRun } = parsePageArgs([path, '明细', '--dry-run', '--template', kind]);
    assert.equal(template, kind);
    const source = scaffoldPage(views, path, '明细', dryRun, template);
    assert.ok(!readdirSync(views).includes(kind));
    assert.ok(source.includes("permission: '" + kind + ":orderItem'"));
    assert.match(source, /orderItemId/);
    assert.match(source, /orderItemName/);
    assert.match(source, /明细名称/);
    assert.equal(source.includes('hierarchy:'), kind === 'tree');
    assert.equal(source.includes('v-model:department-id'), kind === 'split');
    const { descriptor, errors } = parse(source);
    assert.deepEqual(errors, []);
    compileScript(descriptor, { id: kind, inlineTemplate: true });
    scaffoldPage(views, path, '明细', false, kind);
    assert.equal(readFileSync(join(views, path, 'index.vue'), 'utf8'), source);
  }
});

test('禁止混用配置和模板，拒绝错误的参数及主键冲突', () => {
  for (const args of [
    ['--template', 'cards'],
    ['--template'],
    ['--dry-run', '--dry-run'],
    ['--template', 'tree', '--template', 'split']
  ]) {
    assert.throws(() => parsePageArgs(['example/order', '订单', ...args]));
  }
  assert.throws(() => parsePageArgs(['--from', 'order.json', '--template', 'tree']));
  assert.throws(() => scaffoldPage('views', 'system/dept', '部门', true, 'split'), /冲突/);
  assert.throws(() => scaffoldPage('views', 'catalog/parent', '分类', true, 'tree'), /冲突/);
  assert.equal(parsePageArgs(['--from', 'order.json', '--dry-run']).dryRun, true);
});
