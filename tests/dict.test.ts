import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDictCache, type DictRow } from '../src/store/modules/dict/cache';

test('字典合并并发读取，保留后端顺序、零值和标签颜色', async () => {
  let calls = 0;
  const store = createDictCache(async () => {
    calls++;
    return [
      { dictValue: '2', dictLabel: '其他' },
      { dictValue: 0, dictLabel: '停用', listClass: 'danger' }
    ];
  });
  await Promise.all([store.load('status'), store.load('status')]);
  await store.load('status');
  assert.equal(calls, 1);
  assert.deepEqual(
    store.entries.get('status')?.map(x => x.value),
    ['2', '0']
  );
  assert.equal(store.entries.get('status')?.[1]?.color, 'error');
});

test('刷新和注销以后，过期请求不能覆盖新数据或恢复已清空的字典', async () => {
  const resolvers: ((rows: DictRow[]) => void)[] = [];
  const store = createDictCache(() => new Promise(resolve => resolvers.push(resolve)));
  const first = store.load('status');
  store.refresh('status');
  const second = store.load('status');
  resolvers[1]!([{ dictLabel: '新', dictValue: '0' }]);
  await second;
  resolvers[0]!([{ dictLabel: '旧', dictValue: '0' }]);
  await first;
  assert.equal(store.entries.get('status')?.[0]?.title, '新');
  const third = store.load('gender');
  store.clear();
  resolvers[2]!([{ dictLabel: '旧', dictValue: '0' }]);
  await third;
  assert.equal(store.entries.size, 0);
});

test('字典加载失败后允许重试，空字典能被缓存', async () => {
  let tries = 0;
  const store = createDictCache(async () => (++tries === 1 ? null : []));
  await store.load('empty');
  await store.load('empty');
  await store.load('empty');
  assert.equal(tries, 2);
});
