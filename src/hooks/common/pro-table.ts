import { computed, nextTick, ref, shallowRef, watch } from 'vue';
import type { TableColumnCheck } from '@marvel/hooks';
import type { VxeGridPropTypes, VxeTablePropTypes } from 'vxe-table';

export const tableDensities = ['large', 'default', 'small'] as const satisfies readonly VxeTablePropTypes.Size[];
export type TableDensity = (typeof tableDensities)[number];

export function normalizeDensity(value: unknown): TableDensity {
  return tableDensities.find(size => size === value) ?? 'default';
}

export type ProColumn<T, Extra extends string = never> = Omit<VxeGridPropTypes.Column<T>, 'children' | 'field'> & {
  title: string;
} & ({ field: (keyof T & string) | Extra; children?: never } | { field: string; children: ProColumn<T, Extra>[] });

type ColumnPreference = Pick<ProColumnCheck, 'key' | 'checked' | 'fixed'> & { children?: ColumnPreference[] };

export interface ColumnStorage {
  read: () => unknown;
  write: (value: ColumnPreference[] | null) => void;
}

function preferences(checks: ProColumnCheck[]): ColumnPreference[] {
  return checks.map(({ key, checked, fixed, children }) => ({
    key,
    checked,
    fixed,
    children: children && preferences(children)
  }));
}

function validPreferences(value: unknown): value is ColumnPreference[] {
  return (
    Array.isArray(value) &&
    value.every(
      item =>
        typeof item?.key === 'string' &&
        typeof item.checked === 'boolean' &&
        ['left', 'right', 'unFixed'].includes(item.fixed) &&
        (item.children === undefined || validPreferences(item.children))
    )
  );
}

export interface ProColumnCheck extends TableColumnCheck {
  children?: ProColumnCheck[];
  locked?: boolean;
}

export function leafChecks(checks: ProColumnCheck[]): ProColumnCheck[] {
  return checks.flatMap(check => (check.children?.length ? leafChecks(check.children) : [check]));
}

function reconcile<T>(columns: ProColumn<T, string>[], previous: ColumnPreference[], hidden = false): ProColumnCheck[] {
  const definitions = new Map(columns.map(col => [col.field, col]));
  const existing = new Map(previous.map(check => [check.key, check]));
  const checks: ProColumnCheck[] = [];
  for (const key of new Set([...existing.keys(), ...definitions.keys()])) {
    const col = definitions.get(key);
    if (!col) continue;
    const old = existing.get(key);
    const children = col.children?.length
      ? reconcile(col.children, old?.children ?? [], hidden || col.visible === false)
      : undefined;
    checks.push({
      key,
      title: col.title,
      children,
      locked: col.treeNode,
      checked: Boolean(col.treeNode || (old?.checked ?? (!hidden && col.visible !== false))),
      visible: true,
      fixed: old?.fixed ?? (col.fixed || 'unFixed')
    });
  }
  return checks;
}

function resolveColumns<T>(
  definitions: ProColumn<T, string>[],
  checks: ProColumnCheck[],
  nested = false
): VxeGridPropTypes.Columns<T> {
  const byField = new Map(definitions.map(col => [col.field, col]));
  return checks.map(check => {
    const col = byField.get(check.key)!;
    const children = col.children?.length ? resolveColumns(col.children, check.children ?? [], true) : undefined;
    return {
      ...col,
      children,
      headerAlign: col.headerAlign ?? (children ? 'center' : undefined),
      visible: children ? children.some(child => child.visible) : Boolean(col.treeNode || check.checked),
      fixed: nested || check.fixed === 'unFixed' ? undefined : check.fixed
    };
  });
}

/** 在每层独立保留拖动顺序、显隐和固定位置。 */
export function useProColumns<T = Record<string, unknown>, Extra extends string = never>(
  factory: () => ProColumn<T, Extra>[],
  storage?: ColumnStorage
) {
  const definitions = computed(factory);
  let saved: ColumnPreference[] = [];
  try {
    const value = storage?.read();
    if (validPreferences(value)) saved = value;
  } catch {
    // 浏览器禁止访问存储时仍可在当前页调整列。
  }
  const columnChecks = ref<ProColumnCheck[]>(reconcile<T>(definitions.value, saved));
  watch(
    definitions,
    defs => {
      columnChecks.value = reconcile<T>(defs, columnChecks.value);
    },
    { flush: 'sync' }
  );

  if (storage) {
    watch(
      columnChecks,
      checks => {
        const current = preferences(checks);
        const defaults = preferences(reconcile<T>(definitions.value, []));
        try {
          storage.write(JSON.stringify(current) === JSON.stringify(defaults) ? null : current);
        } catch {
          // 存储不可用或已满，保留内存设置。
        }
      },
      { deep: true }
    );
  }
  function resetColumns() {
    columnChecks.value = reconcile<T>(definitions.value, []);
  }
  const columns = computed(() => resolveColumns<T>(definitions.value, columnChecks.value));
  return { columns, columnChecks, resetColumns };
}

/** 按实际显示顺序合并连续相同值，空值保持独立。 */
export function equalValueSpan<T extends object>(
  fields: readonly (keyof T & string)[]
): VxeTablePropTypes.SpanMethod<T> {
  const keys = new Set<string>(fields);
  return ({ column, visibleData, _rowIndex: index, row }) => {
    if (!keys.has(column.field)) return;
    const field = column.field as keyof T;
    const value = row[field];
    if (value == null || value === '' || visibleData[index] !== row) return;
    if (index > 0 && visibleData[index - 1]?.[field] === value) return { rowspan: 0, colspan: 0 };
    let end = index + 1;
    while (end < visibleData.length && visibleData[end]?.[field] === value) end++;
    if (end > index + 1) return { rowspan: end - index, colspan: 1 };
  };
}

type PageData<T> = Api.Common.TableDataInfo<T> | Api.Common.PaginatingQueryRecord<T> | T[];

function readPage<T>(result: PageData<T> | null) {
  if (Array.isArray(result)) return { records: result, count: result.length };
  if (!result) return null;
  const records = 'rows' in result ? result.rows : result.records;
  const count = Number(result.total);
  if (!Array.isArray(records) || !Number.isSafeInteger(count) || count < 0) return null;
  return { records, count };
}

/** 服务端分页。搜索和每页条数变更回到第一页，刷新保留当前页。 */
export function useProPagination<T>(
  fetchPage: (params: Api.Common.CommonSearchParams) => Promise<{ data: PageData<T> | null }>,
  initialSize = 10
) {
  const page = ref(1);
  const pageSize = ref(initialSize);
  const total = ref(0);
  const data = shallowRef<T[]>([]);
  const loading = ref(false);
  const refresh = ref(0);
  let pending: Promise<void>;

  // 页码、每页条数和手动刷新共享同一个侦听器，同一轮更新只请求最终条件。
  watch(
    pageSize,
    () => {
      page.value = 1;
    },
    { flush: 'sync' }
  );
  watch(
    [page, pageSize, refresh],
    ([current, size, version], _, onCleanup) => {
      let active = true;
      onCleanup(() => {
        active = false;
      });
      const isCurrent = () => active && current === page.value && size === pageSize.value && version === refresh.value;
      loading.value = true;
      async function load() {
        try {
          const result = await fetchPage({ current, size });
          if (!isCurrent()) return;
          const response = readPage(result.data);
          if (!response) {
            data.value = [];
            total.value = 0;
            return;
          }
          const { records, count } = response;
          total.value = count;
          const lastPage = Math.max(1, Math.ceil(count / size));
          if (current > lastPage) {
            page.value = lastPage;
            return;
          }
          data.value = records;
        } finally {
          if (isCurrent()) loading.value = false;
        }
      }
      pending = load();
      return pending;
    },
    { immediate: true }
  );

  async function getData() {
    refresh.value++;
    await nextTick();
    return pending;
  }

  function getDataByPage() {
    page.value = 1;
    return getData();
  }

  return { data, loading, page, pageSize, total, getData, getDataByPage };
}
