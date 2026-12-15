import assert from 'node:assert/strict';
import { test } from 'node:test';
import { effectScope, nextTick, ref } from 'vue';
import { equalValueSpan, leafChecks, useProColumns, useProPagination } from '../src/hooks/common/pro-table';

test('树形列保持可见，列设置在切换语言后保留顺序、显隐和固定位置', t => {
  const scope = effectScope();
  t.after(() => scope.stop());
  const title = ref('菜单名称');
  const { columns, columnChecks } = scope.run(() =>
    useProColumns(() => [
      { field: 'name', title: title.value, treeNode: true },
      { field: 'id', title: 'ID', visible: false },
      { field: 'actions', title: '操作', fixed: 'right' }
    ])
  )!;
  assert.equal(columns.value[1]?.visible, false);
  assert.equal(columns.value[2]?.fixed, 'right');
  columnChecks.value[0]!.checked = false;
  columnChecks.value[1]!.checked = true;
  columnChecks.value[1]!.fixed = 'left';
  columnChecks.value.reverse();
  title.value = 'Menu';
  assert.deepEqual(
    columns.value.map(c => c.field),
    ['actions', 'id', 'name']
  );
  assert.equal(columns.value[1]?.visible, true);
  assert.equal(columns.value[1]?.fixed, 'left');
  assert.equal(columns.value[2]?.title, 'Menu');
  assert.equal(columns.value[2]?.visible, true);
});

test('列定义更新时移除失效列并加入新列', t => {
  const scope = effectScope();
  t.after(() => scope.stop());
  const extra = ref('icon');
  const { columns } = scope.run(() =>
    useProColumns(() => [
      { field: 'name', title: '名称' },
      { field: extra.value, title: '详情' }
    ])
  )!;
  extra.value = 'path';
  assert.deepEqual(
    columns.value.map(c => c.field),
    ['name', 'path']
  );
});

test('更改每页条数只请求一次第一页，刷新保留页码，搜索重置页码', async t => {
  const scope = effectScope();
  t.after(() => scope.stop());
  const requests: number[][] = [];
  const table = scope.run(() =>
    useProPagination(async ({ current, size }) => {
      requests.push([current, size]);
      return { data: { current, size, total: 80, records: [current] } };
    })
  )!;
  table.page.value = 3;
  await nextTick();
  await table.getData();
  table.pageSize.value = 20;
  await nextTick();
  table.page.value = 2;
  await nextTick();
  table.getDataByPage();
  await nextTick();
  assert.deepEqual(requests, [
    [1, 10],
    [3, 10],
    [3, 10],
    [1, 20],
    [2, 20],
    [1, 20]
  ]);
});

test('过期分页响应不会覆盖新页数据', async t => {
  const scope = effectScope();
  t.after(() => scope.stop());
  let release!: () => void;
  const slow = new Promise<void>(resolve => {
    release = resolve;
  });
  const table = scope.run(() =>
    useProPagination(async ({ current, size }) => {
      if (current === 1) await slow;
      return { data: { current, size, total: 30, records: [current] } };
    })
  )!;
  table.page.value = 2;
  await nextTick();
  release();
  await slow;
  await nextTick();
  assert.deepEqual(table.data.value, [2]);
  assert.equal(table.loading.value, false);
});

test('多级列设置保留同级顺序，隐藏空组并保护树形列', t => {
  const scope = effectScope();
  t.after(() => scope.stop());
  const title = ref('金额');
  const { columns, columnChecks } = scope.run(() =>
    useProColumns(() => [
      {
        field: 'info',
        title: '信息',
        children: [
          { field: 'name', title: '名称', treeNode: true },
          {
            field: 'metrics',
            title: '指标',
            children: [
              { field: 'amount', title: title.value },
              { field: 'count', title: '数量' }
            ]
          }
        ]
      }
    ])
  )!;
  const group = columnChecks.value[0]!;
  group.fixed = 'right';
  const metrics = group.children![1]!;
  metrics.children!.reverse();
  for (const col of leafChecks([group])) col.checked = false;
  title.value = 'Amount';
  const result = columns.value[0]!;
  assert.equal(result.fixed, 'right');
  assert.equal(result.visible, true);
  assert.equal(result.children![0]!.visible, true);
  assert.equal(result.children![1]!.visible, false);
  assert.deepEqual(
    result.children![1]!.children!.map(col => col.title),
    ['数量', 'Amount']
  );
  leafChecks(columnChecks.value)[1]!.checked = true;
  assert.equal(columns.value[0]!.children![1]!.visible, true);
});

test('同值合并仅处理指定列的连续非空值，按显示顺序重新计算', () => {
  const visibleData = ['A', 'A', '', '', 'A', 'B', 'B'].map(region => ({ region }));
  const span = equalValueSpan<{ region: string }>(['region']);
  const at = (index: number, field = 'region') =>
    span({
      column: { field },
      visibleData,
      row: visibleData[index],
      _rowIndex: index
    } as Parameters<typeof span>[0]);
  assert.deepEqual(at(0), { rowspan: 2, colspan: 1 });
  assert.deepEqual(at(1), { rowspan: 0, colspan: 0 });
  assert.equal(at(2), undefined);
  assert.equal(at(4), undefined);
  assert.equal(at(5, 'shop'), undefined);
  visibleData.sort((a, b) => a.region.localeCompare(b.region));
  assert.deepEqual(at(2), { rowspan: 3, colspan: 1 });
});
