import { computed, ref, shallowRef, watch } from 'vue';
import type { TableColumnCheck } from '@sa/hooks';
import type { VxeGridPropTypes, VxeTablePropTypes } from 'vxe-table';

export type ProColumn<T> = Omit<VxeGridPropTypes.Column<T>, 'children'> & {
  field: string;
  title: string;
  children?: ProColumn<T>[];
};

export interface ProColumnCheck extends TableColumnCheck {
  children?: ProColumnCheck[];
  locked?: boolean;
}

export function leafChecks(checks: ProColumnCheck[]): ProColumnCheck[] {
  return checks.flatMap(check => (check.children?.length ? leafChecks(check.children) : [check]));
}

function reconcile<T>(columns: ProColumn<T>[], previous: ProColumnCheck[], hidden = false): ProColumnCheck[] {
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
  definitions: ProColumn<T>[],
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
export function useProColumns<T>(factory: () => ProColumn<T>[]) {
  const definitions = computed(factory);
  const columnChecks = ref<ProColumnCheck[]>([]);
  watch(
    definitions,
    defs => {
      columnChecks.value = reconcile(defs, columnChecks.value);
    },
    { immediate: true, flush: 'sync' }
  );
  const columns = computed(() => resolveColumns(definitions.value, columnChecks.value));
  return { columns, columnChecks };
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

/** 服务端分页。搜索和每页条数变更回到第一页，刷新保留当前页。 */
export function useProPagination<T>(
  fetchPage: (params: Api.Common.CommonSearchParams) => Promise<{ data: Api.Common.PaginatingQueryRecord<T> | null }>,
  initialSize = 10
) {
  const page = ref(1);
  const pageSize = ref(initialSize);
  const total = ref(0);
  const data = shallowRef<T[]>([]);
  const loading = ref(false);
  let requestId = 0;

  async function getData() {
    const id = ++requestId;
    loading.value = true;
    try {
      const result = await fetchPage({ current: page.value, size: pageSize.value });
      if (id !== requestId) return;
      if (!result.data) {
        data.value = [];
        return;
      }
      const { records, total: count } = result.data;
      total.value = count;
      const lastPage = Math.max(1, Math.ceil(count / pageSize.value));
      if (page.value > lastPage) {
        page.value = lastPage;
        return;
      }
      data.value = records;
    } finally {
      if (id === requestId) loading.value = false;
    }
  }

  function getDataByPage() {
    if (page.value === 1) return getData();
    page.value = 1;
  }

  watch(
    pageSize,
    () => {
      page.value = 1;
    },
    { flush: 'sync' }
  );
  watch([page, pageSize], getData, { immediate: true });
  return { data, loading, page, pageSize, total, getData, getDataByPage };
}
