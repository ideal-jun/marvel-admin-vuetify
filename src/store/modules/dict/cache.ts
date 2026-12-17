import { shallowReactive } from 'vue';

export interface DictRow {
  dictValue: string | number;
  dictLabel: string;
  listClass?: string;
}

export function dictOptions(rows: DictRow[]) {
  return rows.map(row => ({
    value: String(row.dictValue),
    title: row.dictLabel,
    color: row.listClass === 'danger' ? 'error' : row.listClass === 'default' ? undefined : row.listClass
  }));
}

export function createDictCache(fetchRows: (type: string) => Promise<DictRow[] | null>) {
  const entries = shallowReactive(new Map<string, ReturnType<typeof dictOptions>>());
  const pending = new Map<string, Promise<void>>();

  function load(type: string) {
    if (!type || entries.has(type)) return Promise.resolve();
    const current = pending.get(type);
    if (current) return current;
    const task = fetchRows(type)
      .then(rows => {
        // 刷新或退出后旧请求不得写回。
        if (pending.get(type) === task && rows) entries.set(type, dictOptions(rows));
      })
      .finally(() => {
        if (pending.get(type) === task) pending.delete(type);
      });
    pending.set(type, task);
    return task;
  }

  function clear() {
    pending.clear();
    entries.clear();
  }

  function refresh(type?: string) {
    const keys = new Set([...entries.keys(), ...pending.keys()]);
    for (const key of keys) {
      if (type && type !== key) continue;
      pending.delete(key);
      entries.delete(key);
      void load(key);
    }
  }

  return { entries, load, clear, refresh };
}
