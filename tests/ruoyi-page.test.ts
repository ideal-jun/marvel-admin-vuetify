import { getLocale, setLocale, $t } from '../src/locales/core';
import { controls, flags, required } from '../src/views/tool/gen/modules/config';
import { pageFiles } from '../src/views/tool/gen/modules/page-files';
import { parentTree } from '../src/views/system/modules/parent-tree';
import { buildPayload, tableOptions } from '../src/views/tool/gen/modules/config';
import type { GenTable, GenColumn } from '../src/service/api/gen';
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
  assert.throws(
    withRow({ javaField: 'amount', htmlType: 'inputNumber', queryType: 'BETWEEN', query: true }),
    /日期范围/
  );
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

test('多个时间范围独立序列化，不把筛选框内部名称传给后端', () => {
  const { page } = readGenTable({
    ...example,
    rows: [...example.rows, { javaField: 'updateTime', htmlType: 'datetime', queryType: 'BETWEEN', isQuery: '1' }]
  });
  assert.deepEqual(page.extraDates, ['updateTime']);
  const ranges = [{ key: 'updateTime' }];
  assert.deepEqual(
    listParams(
      'custom',
      {
        beginTime: '2026-01-01',
        endTime: '2026-01-02',
        'start:updateTime': '2026-02-02',
        'end:updateTime': '2026-02-02'
      },
      page.dateField,
      ranges
    ),
    {
      'params[beginCreateTime]': '2026-01-01 00:00:00',
      'params[endCreateTime]': '2026-01-02 23:59:59',
      'params[beginUpdateTime]': '2026-02-02 00:00:00',
      'params[endUpdateTime]': '2026-02-02 23:59:59'
    }
  );
  assert.deepEqual(listParams('custom', { 'start:updateTime': '2026-02-02' }, page.dateField, ranges), {});
});

test('树表按数据库列映射父子字段，排除当前节点与子树', () => {
  const input = {
    info: {
      ...example.info,
      tplCategory: 'tree',
      options: JSON.stringify({
        treeCode: 'orderId',
        treeName: 'orderName',
        treeParentCode: 'upper_id',
        treeRootValue: '-1'
      })
    },
    rows: [
      ...example.rows,
      { javaField: 'upperId', columnName: 'upper_id', htmlType: 'inputNumber', isEdit: '1', isInsert: '1' }
    ]
  };
  const { page } = readGenTable(input);
  assert.deepEqual(page.hierarchy, { parent: 'upperId', label: 'orderName', root: '-1' });
  assert.equal(page.fields.upperId.initial, '-1');
  const nodes = parentTree(
    [
      { orderId: '1', upperId: '-1', orderName: '一级' },
      { orderId: '2', upperId: '1', orderName: '二级' },
      { orderId: '3', upperId: '2', orderName: '三级' }
    ],
    { id: 'orderId', parent: 'upperId', label: 'orderName' },
    '2',
    '-1'
  );
  assert.deepEqual(nodes, [{ id: '-1', label: '顶级', children: [{ id: '1', label: '一级', children: [] }] }]);
  assert.throws(() => pageFiles(input, true), /树表/);
});

test('独立编辑器仅生成可写字段，保留目录和字典', () => {
  const files = pageFiles(example, true);
  assert.equal(Object.keys(files).length, 3);
  const editor = files['src/views/sales/order/modules/editor.vue'];
  assert.match(editor, /DictSelect v-model="form.status"/);
  assert.doesNotMatch(editor, /v-model="form.(createTime|orderId)"/);
  assert.match(files['src/views/sales/order/index.vue'], /:editor-component/);
});

test('保存配置保留长整型 ID 和已存在的扩展选项，排除派生属性', () => {
  const tableId = '2133517708774354946';
  const table = {
    tableId,
    tplCategory: 'crud',
    options: '{"parentMenuId":"2133517708774354946","custom":1}',
    params: {}
  } as GenTable;
  const column = {
    tableId,
    columnId: '2133517709541912578',
    javaField: 'code',
    isQuery: '0',
    query: true
  } as unknown as GenColumn;
  const payload = buildPayload(table, [column], tableOptions(table));
  assert.equal(payload.params.parentMenuId, tableId);
  assert.equal(payload.params.custom, 1);
  assert.equal(payload.columns[0].isQuery, '0');
  assert.ok(!('query' in payload.columns[0]));
  assert.throws(() => buildPayload(table, [column, column], {}), /重复/);
  assert.throws(() => buildPayload(table, [column], { enableUnique: true }), /唯一字段/);
});

test('切换语言只改变生成器提示，生成文件及业务字段保持不变', t => {
  const previous = getLocale();
  t.after(() => setLocale(previous));
  setLocale('zh-CN');
  const files = pageFiles(example, true);
  assert.equal($t(flags.isRequired), '必填');
  assert.equal($t(controls.input), '文本框');
  assert.equal(required(''), '不能为空');
  setLocale('en-US');
  assert.equal($t(flags.isRequired), 'Required');
  assert.equal($t(controls.input), 'Text');
  assert.equal(required(''), 'Required');
  assert.throws(() => readGenTable(null), /Invalid RuoYi table configuration/);
  assert.deepEqual(pageFiles(example, true), files);
});
