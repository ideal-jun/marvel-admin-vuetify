import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { scaffoldPage } from '../build/scripts/list-page';
import { listParams } from '../src/views/system/modules/filters';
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
