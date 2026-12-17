import assert from 'node:assert/strict';
import test from 'node:test';
import { readGenTable, renderGenPage } from '../build/scripts/ruoyi-page';
import example from '../examples/management/order.json';
import { listParams } from '../src/views/system/modules/filters';

test('读取若依表详情，保留字典、顺序和独立的新增与编辑权限', () => {
  const { path, page } = readGenTable({
    data: {
      info: example.info,
      rows: [
        ...example.rows,
        { javaField: 'code', htmlType: 'input', isInsert: '1' },
        { javaField: 'price', htmlType: 'inputNumber', isEdit: '1' },
        { javaField: 'createBy', htmlType: 'input', isEdit: '1', isList: '1' }
      ]
    }
  });
  assert.equal(path, 'sales/order');
  assert.equal(page.id, 'orderId');
  assert.equal(page.permission, 'sales:order');
  assert.deepEqual(page.search, ['orderName', 'status']);
  assert.deepEqual(page.columns, ['orderName', 'status', 'createTime', 'createBy']);
  assert.equal(page.fields.status.dict, 'sys_normal_disable');
  assert.equal(page.fields.orderName.required, true);
  assert.equal(page.fields.price.kind, 'number');
  assert.equal(page.fields.price.writeOn, 'edit');
  assert.equal(page.fields.code.writeOn, 'create');
  assert.equal(page.fields.createBy.readonly, true);
  assert.deepEqual(listParams('custom', { beginTime: '2026-12-15', endTime: '2026-12-17' }, page.dateField), {
    'params[beginCreateTime]': '2026-12-15 00:00:00',
    'params[endCreateTime]': '2026-12-17 23:59:59'
  });
});

test('非法字段、重复主键和无法表达的表单不生成残缺页面', () => {
  const withRow = (row: object) => () => readGenTable({ ...example, rows: [...example.rows, row] });
  assert.throws(withRow({ javaField: '__proto__' }), /小驼峰/);
  assert.throws(withRow({ javaField: 'status' }), /重复/);
  assert.throws(withRow({ javaField: 'other', pk: true }), /复合主键/);
  assert.throws(withRow({ javaField: 'file', htmlType: 'fileUpload', insert: true }), /独立控件/);
  assert.throws(withRow({ javaField: 'dueTime', htmlType: 'datetime', queryType: 'BETWEEN', query: true }), /日期范围/);
  assert.throws(() => readGenTable({ info: { tplCategory: 'tree' } }), /单表/);
});

test('表注释只作为数据写入 Vue 源码', async () => {
  const { source } = await renderGenPage({
    info: { ...example.info, functionName: "示例'</script><script>示例" },
    rows: example.rows
  });
  assert.equal(source.match(/<\/script>/gi)?.length, 1);
  assert.match(source, /defineListPage\(/);
});
