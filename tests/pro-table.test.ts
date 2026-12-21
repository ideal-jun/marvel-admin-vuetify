import assert from 'node:assert/strict';
import { test } from 'node:test';
import { taskTone, flowTone } from '../src/hooks/common/table-status';
import { effectScope, nextTick, ref } from 'vue';
import {
  normalizeDensity,
  equalValueSpan,
  leafChecks,
  useProColumns,
  useProPagination
} from '../src/hooks/common/pro-table';

test('密度仅恢复支持的 VXE 尺寸，首次加载和异常值回退到标准', () => {
  for (const size of ['large', 'default', 'small']) assert.equal(normalizeDensity(size), size);
  for (const value of [null, undefined, 'mini', 52, {}, ['large']]) assert.equal(normalizeDensity(value), 'default');
});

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

test('恢复嵌套列偏好时按当前权限和语言合并，重置清除存储', async t => {
  const scope = effectScope();
  t.after(() => scope.stop());
  let saved: unknown = null;
  const storage = {
    read: () => saved,
    write: (value: unknown) => {
      saved = value;
    }
  };
  type Row = { name: string; email: string; status: string };
  const table = scope.run(() =>
    useProColumns<Row, 'operate'>(
      () => [
        {
          field: 'account',
          title: '账号',
          children: [
            { field: 'name', title: '姓名' },
            { field: 'email', title: '邮箱' }
          ]
        },
        { field: 'operate', title: '操作' }
      ],
      storage
    )
  )!;
  const account = table.columnChecks.value[0]!;
  account.fixed = 'left';
  account.children![1]!.checked = false;
  account.children!.reverse();
  await nextTick();
  assert.doesNotMatch(JSON.stringify(saved), /title|姓名|locked/);
  const restored = scope.run(() =>
    useProColumns<Row>(
      () => [
        {
          field: 'account',
          title: 'Account',
          children: [
            { field: 'name', title: 'Name' },
            { field: 'email', title: 'Email' }
          ]
        },
        { field: 'status', title: 'Status' }
      ],
      storage
    )
  )!;
  assert.deepEqual(
    restored.columns.value.map(c => c.field),
    ['account', 'status']
  );
  assert.equal(restored.columns.value[0]?.fixed, 'left');
  assert.equal(restored.columns.value[0]?.children?.[0]?.title, 'Email');
  assert.equal(restored.columns.value[0]?.children?.[0]?.visible, false);
  restored.resetColumns();
  await nextTick();
  assert.equal(saved, null);
  assert.equal(restored.columns.value[0]?.children?.[0]?.field, 'name');
  assert.equal(restored.columns.value[0]?.children?.[1]?.visible, true);
});

test('损坏的列偏好和写入失败不影响当前页面', async t => {
  const scope = effectScope();
  t.after(() => scope.stop());
  const table = scope.run(() =>
    useProColumns(() => [{ field: 'name', title: '姓名' }], {
      read: () => [{ key: 'name', checked: false, fixed: 'invalid' }],
      write: () => {
        throw new Error('quota');
      }
    })
  )!;
  assert.equal(table.columns.value[0]?.visible, true);
  table.columnChecks.value[0]!.checked = false;
  await nextTick();
  assert.equal(table.columns.value[0]?.visible, false);
});

test('同一轮分页、搜索与刷新只按最终条件加载一次，等待刷新会等待响应', async t => {
  const scope = effectScope();
  t.after(() => scope.stop());
  const calls: number[][] = [];
  const table = scope.run(() =>
    useProPagination(async ({ current, size }) => {
      calls.push([current, size]);
      return { data: { current, size, total: 100, records: [size] } };
    })
  )!;
  await nextTick();
  table.page.value = 3;
  await nextTick();
  table.pageSize.value = 20;
  const search = table.getDataByPage();
  await Promise.all([search, table.getData()]);
  assert.deepEqual(calls, [
    [1, 10],
    [3, 10],
    [1, 20]
  ]);
  assert.deepEqual(table.data.value, [20]);
  assert.equal(table.loading.value, false);
});

test('请求失败时清除过期总数，重试成功后恢复', async t => {
  const scope = effectScope();
  t.after(() => scope.stop());
  let failed = false;
  const table = scope.run(() =>
    useProPagination(async params => ({
      data: failed ? null : { ...params, total: 45, records: [1] }
    }))
  )!;
  await nextTick();
  failed = true;
  await table.getDataByPage();
  assert.equal(table.total.value, 0);
  assert.deepEqual(table.data.value, []);
  failed = false;
  await table.getData();
  assert.equal(table.total.value, 45);
});

test('离开页面后，迟到的响应不再写入列表', async () => {
  const scope = effectScope();
  let release!: () => void;
  const slow = new Promise<void>(resolve => {
    release = resolve;
  });
  const table = scope.run(() =>
    useProPagination(async params => {
      await slow;
      return { data: { ...params, total: 50, records: [1] } };
    })
  )!;
  scope.stop();
  release();
  await slow;
  await nextTick();
  assert.deepEqual(table.data.value, []);
  assert.equal(table.total.value, 0);
});

test('末页删空后只回退一次，回退期间保持加载状态', async t => {
  const scope = effectScope();
  t.after(() => scope.stop());
  const requests: number[] = [];
  let total = 21;
  let release!: () => void;
  const slow = new Promise<void>(resolve => {
    release = resolve;
  });
  const table = scope.run(() =>
    useProPagination(async params => {
      requests.push(params.current);
      if (params.current === 2) await slow;
      return { data: { ...params, total, records: [params.current] } };
    })
  )!;
  await nextTick();
  table.page.value = 3;
  await nextTick();
  total = 20;
  const refresh = table.getData();
  await nextTick();
  await nextTick();
  assert.equal(table.page.value, 2);
  assert.equal(table.loading.value, true);
  release();
  await refresh;
  await nextTick();
  assert.deepEqual(requests, [1, 3, 3, 2]);
  assert.deepEqual(table.data.value, [2]);
  assert.equal(table.loading.value, false);
});

test('后端分页直接读取 rows 和 total，异常总数不会触发错误翻页', async t => {
  const scope = effectScope();
  t.after(() => scope.stop());
  const row = { id: '1761400000000000001' };
  let total = 21;
  const table = scope.run(() => useProPagination(async () => ({ data: { rows: [row], total } })))!;
  await nextTick();
  assert.equal(table.data.value[0].id, row.id);
  assert.equal(table.total.value, 21);
  for (total of [-1, Number.NaN, Infinity, 1.5]) {
    await table.getData();
    assert.deepEqual(table.data.value, []);
    assert.equal(table.total.value, 0);
    assert.equal(table.loading.value, false);
  }
});

test('不分页的树表直接保留节点层级，按根节点计算总数', async t => {
  const scope = effectScope();
  t.after(() => scope.stop());
  const nodes = [{ id: '1', children: [{ id: '2' }] }];
  const table = scope.run(() => useProPagination(async () => ({ data: nodes })))!;
  await nextTick();
  assert.equal(table.data.value[0].children[0].id, '2');
  assert.equal(table.total.value, 1);
});

test('任务和流程区分运行、等待、完成、异常和未知状态', () => {
  assert.equal(taskTone('RUNNING'), 'info');
  assert.equal(taskTone('WAITING'), 'warning');
  assert.equal(taskTone('RETRY'), 'warning');
  assert.equal(taskTone('FAILED'), 'error');
  assert.equal(taskTone('DEAD'), 'error');
  assert.equal(taskTone('SUCCESS'), 'success');
  assert.equal(taskTone('CANCELLED'), 'muted');
  assert.equal(flowTone('waiting'), 'info');
  assert.equal(flowTone('finish'), 'success');
  assert.equal(flowTone('reject'), 'error');
  assert.equal(flowTone('other'), 'muted');
});
